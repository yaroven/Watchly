# ADR-0023 — Emails go through an outbox

**Status:** accepted.

## Context

Watchly needs to send account emails: confirming an address and resetting a password. The provider has to be free to
start with, and free tiers are small (a few hundred emails a day). What has to hold is that growth is a bigger plan
rather than a rewrite, and that an outage — the provider's or Redis's — delays an email instead of losing it. The target
is 100 000 emails a day with bursts of 10 000 a minute.

BullMQ alone does not give that. A job lives in Redis, so an email requested while Redis is unreachable, or queued
before Redis loses its data, is gone; and `DEFAULT_JOB_OPTIONS` gives up after three attempts within seconds.

## Decision

**An email is a row in `EmailOutbox`, written in the same transaction as the change that causes it.** Postgres is the
truth about what has to be sent; BullMQ only decides when.

- `EmailOutboxRepository.create(input, tx)` writes the row. After the commit the caller asks `EmailScheduler.schedule`
  for a job, which swallows an unreachable Redis.
- `EmailRelay` in the email worker reads due rows every five seconds and queues them, which is what picks up everything
  the direct path missed. Queueing leases a row for five minutes, so a job Redis lost is queued again. The job id is the
  email's, so queueing twice is one job.
- **Retries live on the row, not in BullMQ.** A failed attempt sets `nextAttemptAt` with a backoff from 30 seconds to 15
  minutes, and the job itself completes. There is no attempt limit: `expiresAt` is the limit, one hour for a password
  reset and three days for a confirmation, because an older email would only confuse.
- **Delivery is at least once.** A worker that dies between the provider's answer and the write sends the email again.
  Both carry the same `Message-ID`.
- **The row holds no content.** It names a type, a user and a locale; the token is issued when the email is sent, and
  only its hash is stored. A repeated send issues another token and leaves the earlier one valid until it expires.
- **One gate for every replica.** `EmailGate` keeps the day's count and the circuit breaker in Redis. Five provider
  failures in a row pause the whole queue for 30 seconds, doubling up to 15 minutes; a spent daily limit pauses it until
  the next UTC day. A pause costs no email an attempt. The queue looks at the gate again every minute, so a raised limit
  takes effect the same day.
- **Only an answer about the mailbox fails an email for good** (`5.1.x`, `5.2.1`, or a bare 550/551/553 to `RCPT TO`).
  A refused login, a spent quota or a policy block is the provider's failure and trips the breaker, so a suspended
  account cannot mark every waiting email as `FAILED`.
- **SMTP is the provider interface.** Every provider considered offers it, so changing one is a change of environment.
  `EmailSender` is the seam for one that has to be called over its own API.
- `email-worker` is its own Deployment on the api image: ffmpeg must not compete with it for CPU, and a transcoder
  rollout can take ten minutes.

Rejected: a second provider to fail over to (another account, another set of DNS records and more duplicates, for
emails that can wait), and Kafka or a separate service, which only pay off beyond a million emails a day.

## Consequences

- Moving to a bigger plan is `EMAIL_DAILY_LIMIT`, `EMAIL_RATE_PER_SECOND` and more replicas.
- The first provider is Gmail over SMTP, because there is no domain to publish SPF, DKIM and DMARC for. It has no paid
  plan to grow into; the next step is a domain and another provider.
- **`SENT` means the provider accepted the email, not that it arrived.** Gmail reports most bad addresses with an email
  to the sender's own mailbox, which nothing reads. A provider with webhooks brings bounce handling and a suppression
  list with it.
- There is no limit on how often a user can ask for an email, so a script can spend the day's quota. Add one before
  paying for a plan.
- If Redis loses the day's count, sending continues past the limit until the provider refuses, and the breaker takes
  over.
