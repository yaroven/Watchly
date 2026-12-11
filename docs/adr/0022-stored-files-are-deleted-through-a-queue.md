# ADR-0022 — Stored files are deleted through a queue

**Status:** accepted.

## Context

Deleting a title, a season or an episode removes its HLS output from the processed bucket. That output is a folder of
playlists and segments — thousands of objects for a series — and `S3Service.deleteFolder` lists it page by page and
deletes it in batches. Until now that ran inside the `DELETE` request, after the row was gone: the admin waited for the
storage, and a request that timed out mid-folder had already deleted the row it could no longer report on. Raw uploads
and processed images were deleted the same way, one call each.

The row has to go first (ADR-0020, ADR-0021): files that outlive their row are only wasted storage, while a row whose
files are gone is a broken page. So the deletion cannot be made part of the row's transaction, and it does not need to
finish before the response.

## Decision

Stored files are deleted by the `s3-cleanup` queue.

- `VideoService` and `ImageService` still decide what goes: they know the key scheme, and they receive what the domain
  service read before deleting the row. They hand each key, or each prefix for an HLS folder, to
  `S3CleanupScheduler.schedule`; `S3CleanupProcessor` in the worker deletes it.
- **A job carries the bucket and the key or prefix, never an owner id.** By the time it runs the row is gone, so a job
  that had to look its files up would find nothing. Jobs are named `delete-object` and `delete-prefix`.
- **The `jobId` is `s3-cleanup-<bucket>-<key>`** (`s3-cleanup-<bucket>-prefix-<prefix>` for a folder), so asking twice
  for the same deletion queues it once. Unlike a recount (ADR-0017), dropping the second request is right here: it is the
  same work, not newer information.
- **A retry is always safe.** Deleting a key that is not there, or a prefix with nothing under it, is not an error in S3
  or R2, so the default retries apply without guarding against a half-done first attempt.
- **When Redis is unreachable the scheduler deletes on the spot** (`RedisUnavailableError`), as `ReactionService`
  recounts on the spot. The api's queue connection fails fast (`enableOfflineQueue: false`), so the request falls back
  instead of hanging; any other failure to queue is a bug and surfaces.
- Cancelling a transcode that has not started stays inline in `VideoService`. It is one Redis call, and it must happen
  before the worker can pick the job up.

## Consequences

- A `DELETE` answers once the row is gone and the jobs are queued, however much video the owner had.
- Files outlive their row by the queue's delay. Nothing serves them in the meantime, because every URL is built from a
  row.
- A deletion that exhausts its retries leaves an orphaned object. It stays visible as a failed job
  (`removeOnFail` keeps the last thousand, and `bullmq_queue_jobs{queue="s3-cleanup",state="failed"}` counts them), but
  nothing sweeps the buckets for orphans yet.
- The worker needs `S3_CLEANUP_CONCURRENCY`, which defaults to 2.
