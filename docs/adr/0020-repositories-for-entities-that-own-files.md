# ADR-0020 — Entities that own files keep a private repository

**Status:** superseded by ADR-0021, which gives every domain service a repository, not only the four that own files.

## Context

`TitleService`, `SeasonService`, `EpisodeService` and `ArtistService` were made persistence only: they stopped
depending on `ImageService` and `VideoService`, and a domain `delete` began to return `{ view, stored }` for the
endpoint service to clean the files up after it. That kept S3 out of the domain services, but it moved an invariant
of the operation into whichever caller happened to delete the row. A second caller of `TitleService.delete` — a script,
another service, a new route — would remove the row and leave the poster, every season poster and every video behind,
and nothing would say so.

Renaming every domain service to a repository was considered and rejected. Several of them hold rules, not data access:
`TitleEngagementService` recounts in a transaction, `CommentService` keeps threads one level deep, `ReactionService`
answers a delta and recounts inline when Redis is down, `UserService` hashes passwords. Calling those repositories would
misname them, and splitting each into a repository and a service would add a forwarding layer to domains that do not
need one — the indirection ADR-0011 removed.

## Decision

The four entities that own files in storage — titles, seasons, episodes and artists — split in two. The repositories
live together in `src/repositories/`; each is still provided by its own domain module, beside the service:

- `XRepository` holds everything that talks to Prisma, including the checks a write needs and a `delete` that returns
  `{ view, stored }`.
- `XService` holds the entity's operations. Its `delete` calls the repository, then removes the files through
  `ImageService` / `VideoService` once the row is gone. Everything else forwards to the repository.

The module provides the repository and **exports only the service**. Nothing outside the module can inject the
repository, so the only `delete` anyone can reach is the one that cleans up after itself. Nest enforces it: a module
that asks for `TitleRepository` fails to resolve at boot with `UnknownDependenciesException`.

Turning a stored key into a public URL stays in the endpoint services, through the model's `with…Url` method. It is how a response presents
a file, not a rule of the entity.

## Consequences

- Deleting a title, season, episode or artist cannot leave its files behind, whoever calls it.
- The four services carry forwarding methods for every read and plain write. That is deliberate: making the repository
  reachable from outside the module would bring the leak back.
- The other domain services keep reading the database themselves. One of them gets a repository only when it gains an
  operation that reaches past Postgres, for the same reason these four did.
- The module stays one module per domain, so ADR-0011's objection to sub-modules does not apply. There is deliberately
  no `RepositoriesModule`: exporting the repositories from one place is exactly what would make them injectable
  everywhere.
