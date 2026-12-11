# ADR-0019 — The vote is a row, written in the request; only the recount is deferred

**Status:** accepted. Supersedes ADR-0016 except its first decision: a reaction stays absolute, never a toggle, on the
same route pair. ADR-0017 stands — the per-subject `recount-subject` job is the part of the deferred design this keeps.

## Context

ADR-0016 made Redis the truth about which vote a viewer holds: one key per (subject, viewer) pair, written in the
request, mirrored onto the `reactions` row by a `flush-vote` job two seconds later. `CachedReactionService` did that
write and fell back to the synchronous `ReactionService` when Redis was unreachable. Every read asked the cache for
the viewer's vote on the whole page and let a present key win over the row.

Reviewing it found that the shape cost more than it bought:

- **The cache was the only thing the cache on reads was for.** Title and comment reads already loaded the viewer's
  `reactions` row through the relation. The `MGET` saved no query; it existed to show votes the flush had not written
  yet.
- **The fallback could leave the key and the row disagreeing.** It wrote the row and could not touch the key, because
  Redis was down. A vote changed during an outage reverted once Redis returned: reads preferred the stale key for up
  to its seven-day TTL, and a flush still queued from before the outage wrote the stale vote back over the row.
- **A vote the row never received disappeared silently.** A `flush-vote` that exhausted its retries, or a process that
  died between the `SET` and the `add`, left a key with no row behind it. The viewer saw the vote for seven days, the
  counters never had it, and the TTL then dropped it. The nightly reconciliation compares rows with counters, so it
  could see none of this.
- **"Removable in one line" was not true.** Pointing `REACTIONS` at `ReactionService` stopped writing keys but not
  reading them, so a viewer's next vote would be shadowed by the old key until it expired.

The expensive half of the original synchronous path was never the row: it is one statement behind a unique index. It
was the `COUNT(*) … GROUP BY type` over every reaction on the subject, and ADR-0017 had already moved that into a job
deduplicated per subject.

## Decision

`ReactionService` is the only write path. It checks the subject exists, reads the vote the row held and writes the new
one, then asks `ReactionFlushScheduler.scheduleRecount` for the subject's `recount-subject` job. There is no
transaction around those steps: the write is one statement, atomic on its own, and the two reads before it would take
no lock under `READ COMMITTED`, so a transaction would guarantee nothing a single statement does not. The response is the stored counters moved by the change from the previous vote to the new one.

If the job cannot be queued because Redis is unreachable, the service recounts on the spot and answers those exact
counts. The vote is already stored by then, so there is no state to reconcile afterwards.

Reads take the viewer's vote from the relation they load. `VoteStateService`, the per-viewer keys,
`CachedReactionService`, the `REACTIONS` token and the `flush-vote` job are gone, and with them `StoredTitleView`,
`StoredCommentView` and the `storedReaction` field that existed to keep a cache fallback out of a response.

## Consequences

- Postgres is the one place a vote lives. The three ways the key and the row could disagree no longer exist, because
  there is no key.
- The guarantees a client sees are unchanged: `myReaction` is exact in the response, the voter's counts include their
  own change, and other viewers see the counts after the recount window.
- A vote costs three statements in the request again — a subject read, a row read and a write — instead of a Redis
  round trip. At the scale ADR-0016 was written for that is not measurable.
- The `reaction-flush` queue, its processor and its scheduler keep their names although nothing flushes any more.
  Renaming the queue would orphan jobs already in Redis under the old name, which is a migration for a cosmetic gain.
- Deploying this drops the `flush-vote` jobs still queued and every key holding a vote its row never got. A queued job
  is at most a couple of seconds of votes; the processor refuses it by name rather than misreading it as a recount.
  The `vote:*` keys are no longer read and expire within seven days.
- Caching a response for many viewers is a separate decision. If it is made, it should cache what every viewer shares
  and invalidate it where the counters are written, not cache what one viewer holds.
