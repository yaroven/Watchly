# ADR-0021 — Every domain service keeps a private repository

**Status:** accepted. Supersedes ADR-0020.

## Context

ADR-0020 split only the four entities that own files — titles, seasons, episodes and artists — into a repository and
a service, and left the other domain services reading the database themselves until one of them gained an operation
that reached past Postgres. That left two shapes side by side. A reader looking for a query had to know first whether
the entity owned a file, and the rules ADR-0020 named as the reason not to split (`CommentService` keeps threads one
level deep, `UserService` hashes passwords, `ReactionService` recounts inline when Redis is down) sat in the same
methods as the Prisma calls they guard, so a spec of the rule had to mock the query shape too.

## Decision

Every domain service under `src/services/` is split the way ADR-0020 split the four:

- `XRepository` in `src/repositories/` holds everything that talks to Prisma: reads, writes,
  transactions, the `P2002` it decodes. It answers rows, models, `null`, or what a caller asks to check (`exists`,
  `findMissing`). The only status code it throws is the one only the query can know: a `P2002` as 400. A missing row
  comes back as `null` and the service answers 404. Whether another domain's rows exist is asked
  of that domain's service, not checked by a second repository reading its table. A file owner's `delete` is plain: the
  service reads what the row owns first, answers 404 when there is no row, and removes the files after the
  repository's `delete`.
- `XService` holds the rule — which status a missing row answers, what a password is hashed with, how a delta is
  computed, what happens when the queue is unreachable — and forwards plain reads and writes.
- The domain module provides the repository and exports only the service, as before. Nest refuses an endpoint service
  that asks for a repository with `UnknownDependenciesException` at boot.

`EngagementCountersRepository` is the one repository that is exported: it has no rule to put a service around, and the
comment repository, the reaction service and the recount processor all need it. It is still the only writer of
`EngagementCounters`; the transaction client it takes defaults to the base client, so only a caller already inside a
transaction passes one.

The processors stay outside it, and the existence pipes ask `XService.exists(id)` rather than Prisma; `ReactionReconciler` keeps its
comparison but reads through `EngagementCountersRepository`. They stay outside because they are mechanics shared
across domains or across the worker, not one domain's data access.

## Consequences

- A query has one place to be, whatever the entity owns. A spec composes the real repository over a Prisma mock, so
  it still pins the query shape and the rule together without a second set of mocks.
- Every service carries forwarding methods. That is the price ADR-0020 already paid for four of them, now paid for all.
- A rule that is about the database — a uniqueness constraint, a transaction boundary — stays in the repository; a rule
  about the request stays in the service. The usual shape: the repository answers the model (`CommentRepository.findOne`),
  and the service asks it (`comment.canBeDeletedBy(actor)`, `parent.acceptsReplies()`).
