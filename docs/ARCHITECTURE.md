# Architecture

## Services

Defined in `config/dev/docker-compose.yml`, started with `pnpm dev:up`.

| Service             | What it is                                         | Dev port (host→container) |
| ------------------- | -------------------------------------------------- | ------------------------- |
| `nginx`             | Dev edge; this is the origin the browser uses      | 4000                      |
| `client`            | Next.js 16 App Router                              | behind nginx              |
| `api`               | NestJS HTTP API — `src/main.ts`                    | 3000                      |
| `transcoder-worker` | Same image, `src/worker/worker-main.ts` entrypoint | —                         |
| `email-worker`      | Same image, `src/worker/email-worker-main.ts`      | —                         |
| `mailpit`           | Catches every email sent in development            | 8025                      |
| `db`                | Postgres                                           | 5433→5432                 |
| `redis`             | BullMQ backend                                     | 6379                      |
| `localstack`        | S3 stand-in                                        | 4566                      |
| `grafana`           | Log UI                                             | 3001→3000                 |
| `loki`              | Log store                                          | 3100                      |

The api and the workers are the same build with different entrypoints and different
Dockerfile targets (`runner`, `worker-runner`, plus `migrator` for schema jobs).
`deploy-kubernetes` pushes them, with the client, to GitHub Container Registry as
`ghcr.io/yaroven/watchly-{api,transcoder-worker,migrator,client}`. The packages are private:
the pods pull them through the `ghcr-pull` Secret, which External Secrets Operator builds from
`GHCR_PULL_TOKEN` (a classic personal access token with `read:packages` only) in the same
vault secret as the app's.

## Media pipeline

An upload is written to the raw bucket through a presigned URL, and then the client
confirms it: `completeUpload` for a multipart video, `POST …/upload-url/complete` with the
`rawKey` for an image. The api checks the key and the object and enqueues a BullMQ job. The
**worker process** — not a thread in the API — picks it up, runs ffmpeg and writes its
output to the processed bucket. Nothing listens to the bucket itself (ADR-0018).

Every raw object carries a kind prefix. `RawKey` (`src/services/s3/raw-key.ts`) owns the scheme, and the kinds are
`RawObjectKind` (`src/services/s3/enums/raw-object-kind.enum.ts`):

| Prefix                                | Queue             | Output                                                                                |
| ------------------------------------- | ----------------- | ------------------------------------------------------------------------------------- |
| `title-video/<titleId>`               | `video-transcode` | HLS, plus `transcodingStatus` and the `VideoTranscodingProgress` row the client polls |
| `episode-video/<episodeId>`           | `video-transcode` | as above, on the episode                                                              |
| `user-avatar/<userId>/<uploadId>`     | `image-transcode` | a 256×256 webp, plus `User.avatarKey`                                                 |
| `title-poster/<titleId>/<uploadId>`   | `image-transcode` | a 600×900 webp, plus `Title.posterKey`                                                |
| `season-poster/<seasonId>/<uploadId>` | `image-transcode` | a 600×900 webp, plus `Season.posterKey`                                               |
| `artist-photo/<artistId>/<uploadId>`  | `image-transcode` | a 400×600 webp, plus `Artist.photoKey`                                                |

Playback is Video.js (on hls.js) against a public URL. An HLS manifest names its playlists and
segments by relative path, so a signature on the manifest would not reach them. Images are served the
same way, which also keeps them cacheable.

Ingest is confirmed by the client rather than by a bucket event, and the worker is a
separate process, so a long transcode cannot occupy an API request thread. See ADR-0004 and
ADR-0018.

## Email

An email is a row in `EmailOutbox`, written in the transaction that causes it, and sent over SMTP by the
**email worker**. A job queued after the commit sends it at once; a relay that reads due rows every five
seconds covers whatever Redis missed. A circuit breaker and a daily limit, shared through Redis, pause every
replica together. Nothing is sent outside in development: Mailpit shows the emails on port 8025. See ADR-0023.

## Auth

JWT access token in memory on the client, refresh token in an httpOnly cookie. This is
why CORS runs with `credentials: true` — without it the browser discards the refresh
response entirely.

Public read routes use `@OptionalAuth()`: they answer anonymously when there is no
viewer, and still answer anonymously (not 401) when a credential is present but
rejected. Keeping the access token fresh is therefore the client's job. The client
(`apps/client/shared/api/client/attachAuth.ts`) currently refreshes only after a 401, so an
expired token on these routes reads as anonymous until one arrives; see the auth section
of `apps/client/CLAUDE.md`. See ADR-0006.

## Deploy

Kustomize overlays in `k8s/`: `base`, plus `prod`, plus a `migration` Job. The `prod`
overlay runs its own postgres and redis in-cluster. `k8s/cluster/` holds the
cluster-scoped pieces an admin applies once: the cert-manager ClusterIssuer, the OCI
Vault ClusterSecretStore, and the `github-deployer` ServiceAccount CI deploys as. `scripts/bootstrap-cluster.sh` installs
External Secrets Operator, cert-manager and Traefik, and applies them. Traefik is the
ingress controller, behind the one OCI Network Load Balancer the free tier includes;
ingress-nginx was retired upstream in March 2026.

The cluster is OCI OKE, declared in `terraform/`. Its nodes are Ampere A1, so every
image is built for `linux/arm64`.

App secrets live in OCI Vault, one JSON secret per environment, also declared in
`terraform/`. External Secrets Operator turns that secret into the `watchly-secrets`
Secret. Values are uploaded with `scripts/push-secrets.sh <env>` from a gitignored
`k8s/<env>/.env.secrets`, so they pass through neither GitHub nor Terraform state.

The `deploy-kubernetes` workflow (manual dispatch) does the whole release at the
dispatched commit: builds and pushes the four images, points the manifests at them with
`scripts/set-images.sh`, applies the config, the ExternalSecret and the databases, runs
the migration Job, then applies the app and waits for the rollout. Migrations go out before the code
that needs them. See ADR-0007 and ADR-0008.

## CI

`.github/workflows/`: `api-test`, `build-api`, `build-client`, `pr-title-lint`,
`deploy-kubernetes`, `backport`.

Read the "What the gates actually check" section of the root `CLAUDE.md` before trusting
a green run — in particular, the `lint` check is the PR _title_ linter, ESLint never runs
in CI, and the paths-filter wrappers let a job report success having built nothing.

`deploy-kubernetes` is `workflow_dispatch` only, deliberately: it holds cluster
credentials and the repo is public, so a `pull_request` trigger would hand them to a
fork's code.

## Local gates

husky: `commit-msg` → commitlint, `pre-commit` → `pnpm lint`, `pre-push` → `pnpm test`.
