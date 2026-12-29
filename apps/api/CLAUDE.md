# apps/api

NestJS 11, Prisma + Postgres, BullMQ on Redis, AWS SDK v3 for S3 (Cloudflare R2 in prod). Three entrypoints from one
codebase and one Dockerfile: `src/main.ts` (HTTP, port 3000),
`src/worker/worker-main.ts` (background worker) and `src/worker/email-worker-main.ts` (sends email). `README.md` here is `nest new` boilerplate — ignore it.

## Layout

One directory per domain under `src/`, each with `*.module.ts`, `*.controller.ts`,
`*.service.ts` and `dto/request` + `dto/response`, and in most cases a
`*.service.spec.ts` (`external-ratings` predates that and has none;
`external-ratings` has no `dto/request` either):

`artist` `comment` `episode` `external-ratings` `genre` `season` `title` `title-cast`
`user` `watchlist`

Infrastructure: `auth`, `prisma`, `redis`, `s3`, `image`, `video`,
`video-transcoder`, `reaction-recount`, `metrics`, `feature-flag` (OpenFeature; routes gate with
`@RequireFeature`), `logging`, `worker` (the worker process's root module, which belongs to no domain because it
composes all of them),
`config` (typed `registerAs` factories and the local-development defaults in `dev-defaults.const.ts`), `common`
(`pagination/`, `i18n/`, `utils/`).

Anything in a domain that is not a module, controller, service, repository or DTO goes in that domain's `utils/` — the
existence pipes (`*-exists.pipe.ts`), which ask their domain service's `exists(id)` and answer 404, so no pipe touches
Prisma.
`src/common/utils/` holds the cross-domain versions. Files carry their kind as a suffix: `.util.ts`, `.query.ts`,
`.pipe.ts`, `.decorator.ts`, `.const.ts`, `.enum.ts`,
`.error.ts`,
`.types.ts`, `.model.ts`, `.scheduler.ts` (a queue's producer), `.processor.ts` (its worker).

**Imports go through path aliases** once they leave their own top-level folder or climb two levels: `@app/*`,
`@common/*`, `@config/*`, `@decorators/*`, `@guards/*`, `@models/*`, `@repositories/*`, `@services/*`, each mapping to
`src/<folder>/*`. A sibling (`./x`) or one level up inside the same folder (`../x`) stays relative. The aliases are
declared twice and must stay in step: `paths` in `tsconfig.json` (which Nest's SWC builder reads, rewriting them to
relative `require`s in `dist`, so the runtime needs no resolver) and `jest.moduleNameMapper` in `package.json`.

**Prisma query shapes (`*.query.ts`) live in `src/repositories/queries/`**, their specs in
`src/repositories/__tests__/`, because only a repository may build a Prisma argument. A row type that a model, a mapper
or a service reads (`TitleWithEngagement`, `EngagementRelations`, `EpisodeWithPath`) belongs in its domain's
`*.types.ts`, and a rule the API exposes (`TITLE_FILTERABLE`, `services/title/utils/title-filter.const.ts`) in a
`.const.ts` — never in the query file, so nothing outside `src/repositories/` has a reason to import a `*.query`.

A `.model.ts` is a class over a **database table**, and every one lives in `src/models/` with its spec beside it:
`Title`, `Season`, `Episode`, `Genre`, `Artist`, `CastCredit`, `User`, `Comment`, `ExternalRating`,
`VideoTranscodingProgress`, `EngagementCounters`, `TitleEngagement`. It replaces the `toXView` mapper the domain had:
the constructor takes the row the read already loaded (with its relations, and the locale where the entity is
translated), names the columns it lets out, and is the place for behaviour that table's rows need in more than one
caller. The allow-list is the point — `User` is built from the full row and still never carries `password`, and a column
added to a table reaches no response until its model names it.

- `Title<V>` is built from its row with the engagement relations every read loads alongside it, plus the `viewerId`:
  `new Title(row, viewerId, locale)` builds the block from that row as a `TitleEngagement`
  (`models/title-engagement.model.ts`): the score and title-only counts from `TitleEngagement`, likes, dislikes and
  comments through `EngagementCounters`, and the viewer's own rating, vote and watchlist row. It rounds the average to
  one decimal and answers `viewer: null` when nobody was in scope. `TitleEngagement.withoutVote` is static rather than a
  method: the block sits inside `PublicTitle`, and `Fields` strips methods only at the top level, so a method on it
  would reach the DTO's type. A row read without them — the answer to `create` or `delete` — counts nothing and has
  `viewer: null`, since a write names no viewer. `V` is what the viewer sees: `ViewerTitleEngagementView` on a title
  page, the vote-less `CardViewerTitleEngagementView` on a card, which only `title.asCard()` produces.
  `title.withoutPoster()` is the delete answer once the file is gone.
- `Comment` takes its row and its already-built replies. Its author is a `CommentAuthor`, not a `User`: a public
  projection of the narrow `AUTHOR_SELECT` slice (`id`, a name from `displayName` or the email before the `@`, the
  avatar, the author's own score for the title). `User` would put every author's email and role on a public thread.
- A model named like its Prisma type needs the row imported as `Season as PrismaSeason` in every file that holds both
  (the `*WithTranslations` types, `user.service.ts`). `prettier-plugin-organize-imports` drops one of two same-named
  imports without a word, so a missing alias shows up as a type used as a value.
- A model that holds an image key `implements PresentsPublicUrls<PublicX>`: its `withPublicUrls(toUrl)` takes the
  `ToPublicUrl` the endpoint service passes in and answers the response without the key. `PublicX` is a type, not a
  class — `WithPublicUrl<X, "poster">` drops `posterKey` and the methods and adds `posterUrl`, and the method body is
  `withPublicUrl<X, "poster">(this, "poster", toUrl)`; all three live in `common/utils/with-public-url.util.ts`.
  `PublicUser`, `PublicArtist`, `PublicSeason`, `PublicTitle<V>` (keeping the viewer shape, so a watchlist card stays
  vote-less), `PublicFilmographyCredit` (an artist's credit with its title's poster) and `PublicCommentAuthor` are built
  that way. `PublicComment` spells its own type over `Fields<Comment>`, because it converts the author and the replies
  rather than a key of its own. The answer is a plain object; the DTO `implements` the type, so a response that still
  carries the key, or a DTO missing a field the model has, does not compile. Don't write a response class by hand.
- Getters and methods never reach a JSON response; only own fields do.

A class that is not a table lives beside the code that owns its format. `RawKey` (`s3/raw-key.ts`) parses and prints the
raw-bucket key — `RawKey.ofVideo(id, type)` is a video's, picking the kind from the `VideoType` — and answers
`belongsTo(kind, ownerId)`, over the kinds in `s3/enums/raw-object-kind.enum.ts`;
`VideoLocation` (`s3/video-location.ts`) is built only through `movie` / `episode` / `ofEpisode` and answers its
`prefix`, `manifestKey` and the `fileKey(file)` of every file the transcoder uploads. Nothing else assembles a storage
key: the image processor takes the upload's version from `RawKey.parse(rawKey).name`, never by splitting the string
itself.

A route whose only domain-specific work is "does this id exist" takes an existence pipe on the param — one per domain in
its `utils/`, for titles, episodes, seasons, artists, genres, users and comments — instead of a service method that
wraps the check. A route that then does nothing but forward belongs with the service that owns the mechanics:
that is why all four image route pairs live on `app/endpoints/images/images.controller.ts`, each injecting only
`ImageService`. A service beside a controller (`app/endpoints/<group>/<group>.service.ts`) is for composing what only
that group of routes needs — the vote a title page or a comment thread shows, an episode's playback URL built from where
`EpisodeService.locate` says the episode lives — and never for logic another reader would have to repeat. Where one
exists, its controller injects it and nothing else: `TitlesController`, `SeasonsController`, `EpisodesController`,
`ArtistsController`, `UsersController`, `TitleCastController`, `CommentsController`, `WatchlistsController` and
`AuthController` (beside `ConfigService`) take only their group's service, which forwards everything it does not compose
itself to the services under `src/services/` — including fixing the `VideoType` of the media routes (`MOVIE` for a
title, `EPISODE` for an episode), so no controller names one. Where two names would collide, the endpoint service is
`<Group>EndpointService`, beside the existing `<Group>EndpointModule`: `TitleCastEndpointService`,
`AuthEndpointService`.

**Every domain service splits database access from its rules** (ADR-0021, superseding ADR-0020). Each has an
`XRepository` and an `XService`: `title`, `title-engagement`, `season`, `episode`, `artist`, `genre`, `title-cast`,
`user`, `comment`, `reaction`, `report`, `watchlist`, `external-ratings`, `image`, `video`, plus
`engagement-counters`. The repositories live together in `src/repositories/`, their specs in
`src/repositories/__tests__/`; the service stays in its domain directory under `src/services/`:

- The repository is everything that talks to Prisma — reads, writes, transactions, translations. It answers rows, models
  or `null`, plus `exists(id)` / `findMissing(ids)` for a caller that needs to know whether rows are there. The only
  status it throws is the one only the query knows: `P2002` as 400. No repository answers 404 — a missing row comes back
  as `null`, and the service decides. `TitleEngagementRepository` hands back the raw engagement rows its transaction
  read, and `TitleEngagementService` builds the block as a
  `TitleEngagement` and answers 404. A file owner's repository reads what its row points at in storage (`findAssets` on
  titles and seasons, `findOneDetailed` on episodes) and deletes the row with a plain `delete` that answers the deleted
  model; it neither checks that the row is there nor knows which files follow it. Nor does it fill in a default the
  domain decides: an episode's transcoding status reaching its title is `VideoService.updateStatus`'s rule, a credit's
  order defaulting to its position is `TitleCastService`'s, and a new user's role is the column's
  `@default(USER)`, so `UserRepository.create` passes none.
- The service is the rule: which status a `null` answers, hashing a password, the one-level thread, the vote delta and
  the inline recount when Redis is down, S3 and the scheduler. A file owner's `delete` reads what the row owns, answers
  404 when there is no row, deletes it, and only then removes the files through `ImageService` / `VideoService`; plain
  reads and writes forward.
- **The domain module provides the repository and exports only the service.** The file sits in `src/repositories/`, but
  the provider belongs to `TitleModule`, and there is no repositories module to import. No endpoint service can inject
  `TitleRepository`
  and call its `delete` past the file cleanup: Nest refuses the graph with `UnknownDependenciesException` at boot.
  Forwarding methods on the service are the price of that, and they are paid on purpose.
- **Repository methods follow one naming convention, not a shared interface.** There is no `Repository<T>` base:
  only six of the sixteen are CRUD-shaped, their `findOne` takes `id`, `id, locale` or `id, locale, viewerId`, and
  nothing consumes a repository generically — a common type would only loosen the signatures that make the compiler find
  a forgotten `locale`. The names:
  - `findOne(id, …)` answers the model or `null`, never throws for a missing row.
  - `findAll(…)` answers a page `{ items, totalCount }` where the route paginates, a plain list where it does not
    (seasons, episodes). `findManyByIds(ids, …)` (the comment thread's) answers whatever of those ids still exists, in
    no particular order — the caller restores its own.
  - `create` / `update` / `delete` answer the model they wrote. `CommentRepository.delete` answers nothing, because
    nothing answers a deleted comment.
  - A narrower read is `find<What>` and says what it reads: `findAssets`, `findEpisodeOwner`, `findVote`,
    `findWithPasswordHash`. A yes/no is `exists` or `<thing>Exists` and answers a `boolean`.
  - The comment thread reads (`findManyByIds`, `findReplyPreviews`, `findReplies`) answer rows rather than models:
    `CommentService` builds a root's `Comment` only once its replies are built.

`EngagementCountersRepository` is the exception to "export only the service": `EngagementModule` exports it, because it
has no rule to wrap and `CommentRepository`, `ReactionService` and the recount processors all write through it. Its
methods take a transaction client that defaults to the base one — pass `tx` only from inside a transaction. The
processors stay outside the split, and the existence pipes sit above it: each asks `XService.exists(id)`, which forwards
to `XRepository.exists`, so an endpoint module needs the domain module the pipe asks rather than
`PrismaModule`. `ReactionReconciler` keeps the comparison and the repair but reads through
`EngagementCountersRepository` (`subjectIdsAfter`,
`countReactionsBySubject`, `findStoredReactionCounts`), so it holds no `PrismaService`; the video processor asks
`VideoService.locate` where an episode's files live rather than reading Prisma. A spec for a service composes the real
repository over the Prisma mock, so it pins the query and the rule together.

Models carry the **stored key** (`posterKey`, `photoKey`, `avatarKey`), never a URL. The endpoint service turns it into
a public URL before it leaves the api, by calling the model's `with…Url` method with `ImageService.toPublicUrl`: the
domain services never depend on `ImageService` for it, because a URL is how a response presents a file, not a rule of
the entity. The response class has no key field, and the DTO `implements` it, so the compiler refuses a response that
still carries the key.

**Whether another domain's rows exist is asked of that domain's service**, never answered by a second repository reading
its table. A new season's title is checked by `SeasonService` through `TitleService.exists`, a title's genres by
`TitleService` through `GenreService.findMissing`, a new episode's season through `SeasonService.findMissing`, a cast's
artists through `ArtistService.findMissing`. The module imports the owner's module (`SeasonModule` → `TitleModule`,
`TitleModule` → `GenreModule`, `EpisodeModule` → `SeasonModule`, `TitleCastModule` → `ArtistModule`); none of these
import back. An id from the URL is the existence pipe's instead: reporting a comment takes `CommentExistsPipe`,
commenting on a title takes `TitleExistsPipe`, and neither `ReportService` nor `CommentService` checks it again. A
controller without an endpoint service still injects the domain service directly.

Because a pipe does not run on a direct handler call, the 404 it owns is pinned by a request-level
`*.controller.existence.spec.ts` beside the unit spec, not by it. The episode's playback URL takes no pipe: it needs the
episode's season and title anyway, so `EpisodeService.locate` reads the row and answers 404 itself.

The engagement writes and the watchlist toggles carry it too, and dropped their own
`assertTitleExists(tx, …)` when they did: a missing title cannot slip past: every one of those routes takes
`TitleExistsPipe`, and a title deleted between the pipe and the write is refused by the FK on `titleId` (or, on a
withdrawal, on
`TitleEngagement.titleId` in the recount) before the summary read is reached — a 500, the same window every pipe
accepts. The leading check only bought failing _before_ the write instead of after it — one query per write on the hot
path. `TitleService.update` still checks the title itself (`TitleRepository.exists`), and both it and `create`
check `genreIds` through `GenreService.findMissing` before writing. Each status then has one source — the title check
answers 404, the genre check 400 and names the missing ids — instead of decoding the ambiguous `P2025` that `connect`/
`set`
raise for a missing title and a missing genre alike. A genre deleted between the check and the write ends as a 500, the
same unclosed window as the pipes.

Nothing closes the window between the pipe and the write — a `findUnique` takes no lock, so the in-transaction check
never did either. A title deleted mid-request ends as a rollback, not a bad row.

Media conversion is split by **kind**, not by feature: `video-transcoder` is parameterised by `VideoType`,
`image-transcoder` by `ImageKind`. Everything that differs per kind of image lives in `services/image/` and everything
about a video in `services/video/`: `ImageService` and `VideoService` presign the upload, know the raw and processed
keys, write the row a processor reports to and remove the stored files. The image processor calls `ImageService` for the
processed key and the row to point at it; the video processor calls `VideoService` for the status, the progress and
whether the owner still exists. Both are shared modules the worker loads, not features, so a processor depending on them
is the same as depending on `s3/`; it never imports a feature module.

Neither domain service touches a queue for an upload. The endpoint service that confirms one raises the job —
`ImagesService.completeUpload` after `ImageService.assertUploaded`, `TitlesService` and `EpisodesService` after
`VideoService.completeUpload` hands back the raw key it completed. `VideoService` holds `VideoTranscodeScheduler` for
one thing only: cancelling a transcode that has not started when the video is removed, because that job would otherwise
spend worker minutes on a file that is gone. Removing an owner's files is its domain service's job: `TitleService`,
`SeasonService`, `EpisodeService` and `ArtistService` call `VideoService.remove*Videos` / `removeEpisodeVideo` and
`ImageService.deleteStoredImage` with what they read before deleting the row, after the row is gone.

**Stored files are deleted through the `s3-cleanup` queue** (ADR-0022), not inside the request. `VideoService` and
`ImageService` decide what goes — a key, or a prefix for a whole HLS folder — and hand each to
`S3CleanupScheduler.schedule`; `S3CleanupProcessor` in the worker deletes it. A job carries the bucket and the key or
prefix, never an owner id: the row is gone by the time it runs, so there is nothing left to read. Jobs are
`delete-object` or `delete-prefix`, with `s3-cleanup-<bucket>-<key>` (`…-prefix-<prefix>`) as the `jobId`, so a repeated
request is one job. Deleting a missing key is not an error, so a retry is always safe. When Redis is unreachable the
scheduler deletes on the spot instead (`RedisUnavailableError`, the same fallback as the inline recount), so a request
never leaves files behind for want of a queue; any other failure to queue surfaces.

**Emails go through an outbox** (ADR-0023). A feature that sends one writes the row with
`EmailOutboxRepository.create(input, tx)` inside the transaction of the change behind it, and calls
`EmailScheduler.schedule(email)` after the commit. `EmailModule` exports that repository for the same reason
`EngagementModule` exports its own: another repository writes through it on its transaction.

- A new kind of email is an `EmailType`, an `EMAIL_POLICIES` entry (priority, deadline, link) and its copy in both locales.
- `EmailProcessor`, `EmailRelay`, `EmailComposer` and `SmtpModule` are wired in `EmailWorkerModule` only; the api never
  opens an SMTP connection.
- Retries are `nextAttemptAt` on the row. The queue keeps `attempts: 1` and removes failed jobs, because a job left
  behind under the email's id would stop the relay from queueing it again.
- `EmailComposer.compose` carries no `@Logged()`: its result holds a working token.
- Templates are `.tsx`, rendered with `react-dom/server`. `render` from `@react-email/render` imports it dynamically,
  which jest cannot run. `.swcrc` turns the TSX parser on for every file, so a generic arrow function in a `.ts` file
  has to be written `<T,>() =>`.

**Each side is split the same four ways**, and the names line up on purpose:

|                   | image                      | video                      |
| ----------------- | -------------------------- | -------------------------- |
| producer          | `ImageTranscodeScheduler`  | `VideoTranscodeScheduler`  |
| conversion        | `ImageTranscoderService`   | `HlsTranscoder`            |
| orchestration     | `ImageTranscoderProcessor` | `VideoTranscoderProcessor` |
| the row it writes | `ImageService`             | `VideoService`             |

**Orchestration belongs to the processor**, not to a service beside it: the processor owns the order of the stages and
each stage's mechanics belong to someone else. That is what keeps the conversion classes free of Prisma —
`HlsTranscoder` takes `onProgress`
and `shouldAbort` as callbacks rather than injecting `VideoService`, which makes it the one piece of the video pipeline
testable with no database mock at all.

**The api must not be able to reach ffmpeg.** `apk add ffmpeg` is in the `worker-base`
and `worker-runner` Docker targets only, so a module graph that pulls `fluent-ffmpeg`
into the api is importing a library whose binary is absent — it fails on use, not on load, which is the worst way to
find out. The api injects `VideoTranscodeScheduler`
(a `Queue`) and `VideoService` (S3, over `VideoRepository`); neither imports ffmpeg. `VideoService` lives in its own
`VideoModule`
rather than in `VideoTranscoderModule`, which carries nothing but the queue and its producer.

**The production images carry only what runs.** `pnpm deploy --prod` brings the Prisma CLI along, because
`@prisma/client` declares it as a peer, and the CLI pulls Studio, React, pglite and TypeScript with it. So the
`runtime-tree` stage does not copy `/prod/node_modules`: `scripts/copy-package-closure.cjs` copies the store entries
reachable from the api's `dependencies` (peers included) without `prisma` and `typescript`, the `@prisma/client`
query compilers for other databases are deleted, and `check:graph` runs against the result inside the build, so a
package the closure missed fails the image rather than the pod. The migrator gets the closure of `prisma` and
`dotenv` alone. A package that is `require`d only after boot is the one thing that check cannot see.

`fluent-ffmpeg` is imported in exactly one file, `services/ffmpeg/ffmpeg.runner.ts`, and none of its types leave it:
`HlsTranscoder` and `ImageTranscoderService` describe a command as an `FfmpegJob` and read files through `probe`'s own
`MediaInfo`. The package is deprecated upstream, so replacing it means rewriting `FfmpegRunner`
(for example on `child_process.spawn`) and nothing else. It is an adapter beside
`redis`, `s3` and `prisma`, not a queue, so it lives in `services/ffmpeg/`; only
`WorkerModule` imports `FfmpegModule` — never import it from a module the api imports.

**A queue is registered by the transcoder that owns it, never by a feature.**
`VideoTranscodeScheduler.schedule`, `ImageTranscodeScheduler.schedule`,
`ReactionRecountScheduler.scheduleRecount` and `S3CleanupScheduler.schedule` are the only producers — the last two are
not transcoders, but they follow the rule for the same reason. A feature injects the scheduler and sees neither a `Queue` nor a job name. Handing out an
upload URL needs no queue at all — `ImageService` only presigns and checks what was uploaded, and the job is raised by
`ImagesService` (`app/endpoints/images/`) when the client confirms the upload — so `UserModule`, and `AuthModule`
behind it, pull in no Redis queue; only the images endpoint module does. The dedup convention lives with the producer
too, rather than once per feature — `image-<rawKey>` as a `jobId`, and
`counts-<arc>-<subjectId>` as a
`deduplication.id` for a recount. **A recount must not set a `jobId`**: an explicit one is checked for existence before
BullMQ's deduplication runs, so it silently drops a request that arrives while the recount is being processed, and the
vote behind it stays uncounted until the nightly reconciliation. `keepLastIfActive` is what makes that request raise a
follow-up job instead.

The transcoding processors run in one worker process, beside
`ReactionRecountProcessor` and `S3CleanupProcessor` — `worker-main.ts` loads `WorkerModule`
(`src/worker/worker.module.ts`), which registers both queues because converting an image needs the ffmpeg the API image
does not install. That module is the whole of the process — anything the worker is to do has to be wired there — which
is why it is named after the process rather than after the video transcoder it started as. They keep **separate queues**
on purpose: concurrency is per-queue, and one setting cannot serve a twenty-minute video transcode and an interactive
256px avatar. One queue for every image is right for the opposite reason — an avatar and a poster cost about the same.
What both share lives in `common/utils/`: `DEFAULT_JOB_OPTIONS`, `withWorkDir`, `streamToFile`.

Every uploaded image goes through it — avatars, title and season posters, artist photos — and all four share one
contract and one service in `services/image/`. `IMAGE_TARGETS`, keyed by `ImageKind`, is the one table of what differs
per kind: the conversion profile, which raw prefix the upload lands on, which column holds the key and how the processed
key is laid out. Which column holds the key is read and written by `repositories/queries/image.query.ts`, so the table
holds no Prisma. `ImageService` presigns, attaches, removes and builds public URLs from it, and the image processor
calls the same service. A new kind is one `ImageKind`, one `RawObjectKind`, one `IMAGE_TARGETS` entry and its pair of
routes. The processed key is versioned (`posters/<titles|seasons|artists>/<id>/<version>.webp`,
`avatars/<id>/<version>.webp`): a stable key would leave the superseded image in front of any viewer that cached it.
`S3Service.uploadStream` sets no `Cache-Control` at all today — the versioned key is what would make an `immutable` one
safe to add, not evidence that one is set.

Over HTTP every kind has the same three routes: `POST …/upload-url` with `{ contentType }`,
`POST …/upload-url/complete` with `{ rawKey }` and `DELETE …`, on `/titles/:id/poster`, `/seasons/:id/poster`,
`/artists/:id/photo` and `/users/me/avatar`. The PUT URL is signed for that content type, so S3 refuses any other; the
worker still runs ffprobe, because a header proves nothing about the bytes.

An upload is **confirmed by the client, then processed asynchronously** (ADR-0018). There is no bucket notification and
no SQS: the storage is Cloudflare R2, which has neither. After its PUT the client posts the `rawKey` to
`upload-url/complete`; `ImageService.assertUploaded` refuses a key that is not this owner's and this kind's, or that
nothing was uploaded to, and only then is the conversion queued — `image-<rawKey>` makes a repeated confirmation queue
one job. A video confirms itself the same way through `completeUpload`, and `POST …/transcode` re-queues one by hand
from the scheme's raw key. An upload whose client never confirms stays an unprocessed raw object:
nothing sweeps the raw bucket yet. Creating or updating the owner never mentions its image. `posterUploaded` /
`photoUploaded` are gone, and `forbidNonWhitelisted` answers 400 to anything still sending them. Removing an image
clears the column before deleting the object, so a row never points at nothing. Cleanup goes **by the stored key**
(`deleteStoredImage`), never one derived from the id, because the version exists only on the row: a caller that deletes
the row hands the key over.

The client refetches right after the PUT, so an admin can see the previous image for a moment. Showing an upload as
still processing is client work that has not been done.

## Rules

- Every request body and query needs a class-validator DTO. The global `ValidationPipe`
  runs with `whitelist` and `forbidNonWhitelisted`, so an undecorated field is rejected. Don't read raw `@Body()`
  objects.
- Read config through `ConfigService` with the tokens in `src/config/`, not
  `process.env`. `main.ts` is the one exception and it goes through
  `requireInProduction()`.
- Controllers carry Swagger decorators — `@ApiOperation`, the response type, **and the error responses the route can
  actually emit**. A route documenting only 200 is wrong.
- **Services log calls through `@Logged()` on each method, and only events through a `Logger`** (never `console.log`).
  Every
  `async` method of a service carries it, private ones included; sync helpers and mappers do not, unless their call is
  worth a line (`FfmpegRunner.start`, `HlsTranscoder.spawned`). It is a method decorator only — there is no class form,
  so what a class logs is visible method by method. Each line carries the class as `context` and
  `<Class.method>` as `action`. It writes `<Class.method> completed` with its duration at info, the arguments and the
  result at debug, and a failure with its arguments and stack — at `warn` for a 4xx `HttpException`, `error` otherwise.
  Each error is reported once, by the innermost decorated method; the frames above it log theirs at debug.
  - There is deliberately no way to take a method out: a noisy one goes to `completedLevel: "debug"`
    (`S3Service.getUploadPartPresignedUrl`, once per part), so its failures still reach the log.
  - A failure that is caught and swallowed is invisible to the aspect, so the operation that can fail goes in a
    decorated method of its own that throws, and the caller catches it (`QueueMetricsService.countJobs`,
    `ReactionDriftService.read`, `S3Service.headBucket`). The caller swallows it with a `try` around an `await` and a
    catch that holds only
    `// @Logged has already logged this failure` — never `.catch(() => undefined)`. The `try` must sit outside the
    wrapper, around a call to a `@Logged` method: wrapped around a raw client inside a method's own body, the aspect
    sees a success and the failure is gone. Where there is no `await` to put a `try` around (a callback, a
    fire-and-forget), the call goes in a small async method that does (`reportProgress`, `abortIfGone`), started with
    `void`.
  - A `Logger` of the service's own is for the one thing the aspect cannot see: an event that is neither an input, a
    result nor a failure of a method — repaired counter drift, OMDb having no match, OMDb being unconfigured. A race
    that ends as expected is not one: a watchlist id whose title was deleted between the two reads is dropped from the
    page without a line. Never use it to restate a call, its result or its error, and never throw just to get a
    warning written: a rejected Promise swallowed at once reads as a failure and logs a stack trace for something that
    went as expected.
  - `completedLevel: "debug"` for anything per-scrape, per-poll or per-row on a hot path;
    `failedLevel` (a level or a function of the error) where a failure is expected — an abort is `abortIsWarning`, an
    unreachable Redis on a vote is a warning.
  - Arguments are redacted by key (`password`, `token`, `hash`, `secret`, …) and presigned URLs lose their query, but
    **a positional secret has no key** — give the method a `data` option that picks what to log
    (`UserService.validateUser`, `AuthService.refreshTokens`).
  - A processor's `process` carries `@JobContext()` above `@Logged()` — in that order, so the log lines sit inside the
    job. That binds `queue`, `jobId` and `jobName` to every line written while the job runs. It reads the root logger
    `LogRootService` registers, because `PinoLogger.root` is only set by the HTTP middleware and stays `undefined` in
    the worker.
- **Reactions, comments, reports and engagement counters hang off their subject by a nullable foreign key per kind** —
  an exclusive arc, with a `CHECK` that exactly one is set (ADR-0015). In TypeScript the subject is a union:
  `{ titleId }` or `{ commentId }`
  for reactions and counters — one type, `ReactionTarget`, since both hang off the same arcs — `{ titleId }` or
  `{ parentId }` for comments. Build one with the helpers (`titleTarget`,
  `commentTarget`, `titleSubject`, `replySubject`), never by hand.
- **The database cascades them.** Deleting a title or a comment takes the rows under it, replies included — there is no
  cleanup to call and none to forget. The one thing that does not follow is a _count_: `CommentService.remove`
  recomputes the parent's
  `commentCount`, because that is a number rather than a row.
- Adding a reactable or commentable kind is a **migration** — a nullable column, a widened CHECK, a backfill — not an
  enum value. The CHECKs are hand-written SQL that
  `prisma migrate diff` does not manage; they are listed in `docs/DOMAIN.md` beside the trigram index.
- **Reacting is one route pair for everything**:
  `PUT|DELETE /reactions/:entityType/:entityId` (`titles`, `comments`). Don't add a per-feature reaction route — casting
  a vote belongs to
  `ReactionService.setVote`/`clearVote`, which own it end to end.
- **A reaction is absolute, never a toggle** (ADR-0016). The request names the vote the viewer wants to hold; sending
  the same one twice changes nothing the second time, and
  `DELETE` withdraws whether or not there was anything to withdraw. The reason is not REST tidiness: a toggle makes the
  _server_ decide, which means it has to read what the viewer holds before it can know what they want — and then every
  stale or missing read turns into a wrong write. Don't reintroduce a route that infers intent.
- **The vote is a row, written in the request; the counters follow it** (ADR-0019). `ReactionService` checks the subject
  exists, reads the vote the row held before, writes the viewer's row, and only then asks
  `ReactionRecountScheduler.scheduleRecount` for a `recount-subject` job. No transaction wraps the three: the write is
  one statement, and under `READ COMMITTED` the reads before it take no lock, so a transaction would add nothing.
  Postgres is the only place a vote lives: there is no per-viewer key in Redis and nothing for a read to reconcile. The
  response is the stored counters moved by `EngagementCounters.withVote(previous, vote)`, so the voter sees their own
  change at once while other viewers see it after the recount. Asking for the recount only after the write is what
  guarantees the job sees the row.
- **Likes, dislikes and comment counts are read as a relation, never aggregated.**
  `EngagementCountersRepository` is the only writer. For reactions it runs in that `recount-subject` job, deduplicated
  per subject with `keepLastIfActive`, so the reaction counters trail the rows by a delay window instead of committing
  with them, and fifty voters in one window cost one recount (ADR-0017). When the job cannot be queued because Redis is
  unreachable (`RedisUnavailableError`), `ReactionService` recounts on the spot instead and answers those exact counts;
  any other failure to queue is a bug and surfaces. The nightly reconciliation walks subjects in pages of
  `RECONCILE_BATCH_SIZE` and catches a recount that exhausted its retries; the one change that would need an exception
  to "only writer" is moving it into a single
  `UPDATE … FROM (SELECT … GROUP BY …)`. Write the exception down if that day comes; don't let a second writer appear
  quietly. A title's score, rating count and watchlist count stay on
  `TitleEngagement` — only a title has those.
- **A read takes the viewer's vote from the relation it already loads.** `titleQuery.engagement` and
  `commentQuery.withViewer` include the viewer's own `reactions` row, and the models (`TitleEngagement`, `Comment`) turn
  it into `reaction` /
  `myReaction` directly. Reading a vote costs no query of its own and has no second source to disagree with.
- `RedisService` extends `ioredis` the way `PrismaService` extends `PrismaClient`, and runs with
  `enableOfflineQueue: false`: a command issued while the socket is down rejects instead of waiting for a reconnect,
  which is what lets a caller choose between failing and falling back rather than hanging. **The api's BullMQ connection
  needs the same** (`queueProducerConnectionOptions`, with `maxRetriesPerRequest: 1`): on ioredis's defaults
  `queue.add` sits in the offline queue for minutes while Redis is down, so the inline recount is never reached and the
  request hangs instead. The worker keeps the defaults — a `Worker` must wait for Redis, not give up on it.
- A reply is a comment whose parent is a comment. Threads are one level deep because
  `CommentService` refuses the second, not because the schema does.
- `title/` holds two services in one `TitleModule` (ADR-0011). `TitleService` is the catalogue — CRUD and the read
  assembly. `TitleEngagementService` owns the score and the title-only counters and is the only thing that writes them.
  Every write a viewer makes to a title is one of its methods — `rate`/`removeRating` and
  `addToWatchlist`/`removeFromWatchlist` — and each has the same shape: write the viewer's row, recount, and read the
  block back on the same `tx`. That transaction lives in `TitleEngagementRepository`, whose recount and read are
  private, so no caller can hand it a transaction or recount on its own. `WatchlistService` depends on its repository
  alone and answers one page of the viewer's watchlist as cards with the total: `WatchlistRepository.findTitles` reads
  the page of `watchlistItem` rows with each title and its engagement in the same query, so the page keeps the
  watchlist's order and cannot hold a title that is gone.
  `WatchlistsService` (`app/endpoints/watchlists/`) only turns the cards' poster keys into URLs and forwards the two
  toggles to `TitleEngagementService`. Don't bring `title-engagement/` back as a module of its own — the two import each
  other's shapes, which is what made the directory split a cycle.
- **A card shows no vote.** `TitleService` answers `Title`, whose viewer carries the `reaction` the relation holds, and
  `TitlesService` forwards that vote unchanged. `WatchlistService.findTitles` — the only card read — answers
  `CardTitleView` (`Title<CardViewerTitleEngagementView>`): the repository reads the titles whole and the service turns
  each into a card with `Title.asCard()`, which drops the vote through `TitleEngagement.withoutVote`: `GET /watchlist`
  has its own `WatchlistTitleResponseDto`
  without `reaction`, and the client's `CardTitle` matches it. Comments take `myReaction` from the relation the same
  way, in `CommentService`. `create` settles to no vote — a comment nobody has seen yet cannot hold one.

### Metrics

- **Metrics are module-level constants on `prom-client`'s default registry**, declared at the top of the file that
  measures the thing — beside `OMDB_SOURCE_MAP`, not inside a class. Nothing injects a registry. A metric built per
  instance throws on the second construction, because a registry refuses a duplicate name and every `beforeEach` that
  rebuilds a service would hit it.
  - The cost is shared state: observations carry over from one test to the next, so a spec asserting an exact value
    calls `register.resetMetrics()` in `beforeEach` (it clears values and keeps registrations). Four specs do.
  - Metrics with a `collect` callback are the awkward case, since `collect` runs on the metric and has no instance to
    read from. `QueueMetricsService` and `CounterDriftMetricsService`
    each set a module-level holder from their constructor, replacing rather than appending so a second construction
    leaves one sampler.
- **`GET /metrics` on the application port**, served by `MetricsController`, excluded from Swagger and `@SkipThrottle()`
  d because `ThrottlerGuard` is global and a scrape is not user traffic. Two things follow from sharing the port the
  Ingress publishes:
  - **The route refuses any request carrying `x-forwarded-for`, with a 404.** That header is what keeps route names,
    library versions and queue depths off the internet: Prometheus scrapes a pod by its IP and never crosses the
    proxy, while the ingress (Traefik) always sets it. The alternative was an nginx `server-snippet` denying the path,
    which ingress-nginx ≥ 1.9 ignores unless `allow-snippet-annotations` is re-enabled — a protection that can
    silently not apply is worse than none.
  - Collection is not free (it reads Redis), and on this port it competes with user traffic. Keep `collect`
    callbacks cheap, and never put metrics behind
    `/health`: the probes read that one, so a Redis blip would make kubelet restart the pod.
- **The worker exposes nothing.** `worker-main.ts` builds an application context with no HTTP server, and it was left
  that way deliberately. Its processors still record
  `video_transcode_duration_seconds`, `image_transcode_duration_seconds` and
  `image_size_ratio` — the metrics register themselves on import — but those numbers have no reader until the worker
  gets a listener of its own.
  - So anything the worker learns that the api should publish goes **through Redis**, like queue depth does.
    `ReactionReconciler` publishes its repair count through `ReactionDriftService` and `CounterDriftMetricsService`
    reads it back through the same service at scrape time; the key (`reactions:drift:<arc>`) and its parsing live
    there and nowhere else. That number is the only evidence that "drift is rare and self-healing" — the assumption
    the deferred recount rests on — is actually true.
  - `bullmq_queue_jobs` samples `completed` for the same reason: the recount processor runs in the worker, so the
    queue's own counts in Redis are how the api can see that counters are being kept up at all.
- **No identifier is ever a label.** No `userId`, `titleId`, `rawKey`, `jobId`. Each distinct label combination is a
  series Prometheus keeps for its own lifetime, so an id in that position is unbounded growth. Ids belong in the logs,
  which already carry them: a metric says how many and how bad, a log says which one.
- HTTP timing is `httpMetricsMiddleware`, registered with `app.use` and recording on
  `res.on("finish")`. Both reasons are load-bearing. `finish` is the first point where the exception filter has written
  the real status and Express has assigned the matched route — an interceptor reading `statusCode` in `finalize()`
  labels every thrown error with a status the handler never set. And the label is `req.route.path`, the route _pattern_:
  `/titles/:id`, never the URL.
- An outbound call with no timeout records no duration when it hangs — the timer never stops. Pair the histogram with an
  in-flight gauge where that can happen, as
  `ExternalRatingsService` does for OMDb, or a stalled request looks like an idle one.
- **A histogram carries one bucket set for every series it holds**, so a scale that differs by orders of magnitude is a
  separate metric, not another label value. That is why `video_transcode_duration_seconds` (10s…1h) and
  `image_transcode_duration_seconds`
  (0.25s…30s) are two names rather than one with a `queue` label.
- **Queue depth is read by the api**, since that is the process with a scrape endpoint. Depth is a property of Redis
  rather than of a process, so the numbers are the same either way. `QueueMetricsService` samples it at scrape time and
  takes its queues through the `METRICS_QUEUES` token, so it never imports a transcoder's queue name;
  `VideoTranscoderModule` and
  `ImageTranscoderModule` export `BullModule` to make the tokens resolvable, while registration stays with the
  transcoder that owns the queue. In prod the api runs two replicas and both publish these series, so **aggregate with
  `max by (queue, state)`**, never `sum`.
- **A collector that throws fails the whole scrape.** `registry.metrics()` rejects as a unit, so an unreachable Redis or
  a failed read would blank out every other metric in the process, including the ones that say it is alive. Anything
  sampling an external system in `collect` swallows and logs its own failure — `QueueMetricsService.sample`
  and `CounterDriftMetricsService.sample` both do.
- **"Unknown" must not serialise as a zero**, for the same reason `viewer` is nullable. An unlabelled gauge reports `0`
  from the moment it is registered, so `reaction_counter_drift_subjects` carries an `arc` label and the series does not
  exist until a count has actually been read. Reporting a confident `0` for a drift nobody has measured would mean an
  alert on `> 0` never fires.
- An abort is not a failure. `video_transcode_duration_seconds` separates
  `outcome="aborted"` — the entity was deleted mid-transcode, and the job returns rather than throwing, so BullMQ does
  not retry — from `outcome="failed"`. Collapsing them makes routine admin deletions fire the failure-ratio alert.

### Viewer identity

- Behind `@Auth()` / `@AdminOnly()`, take the viewer with `@CurrentUserId(): string`, or with `@CurrentActor(): Actor`
  when the route decides something by role — never `@Req() { role }` beside the id. Behind `@OptionalAuth()`, use
  `@OptionalUserId(): string | undefined`. Never `userId!`. `auth/viewer-pairing.spec.ts` counts `@CurrentActor()` as
  needing a viewer, exactly like `@CurrentUserId()`.
- The reason is not style: **Prisma reads `undefined` in a `where` as "no filter"**, so
  `deleteMany({ where: { titleId, userId: undefined } })` deletes every user's row and answers 200. The decorator is
  what keeps `undefined` out of that position.
- `@CurrentUserId()` on an `@OptionalAuth()` route compiles and 500s every anonymous caller. **
  `auth/viewer-pairing.spec.ts` checks this on every route there is** — it walks the route metadata of every
  `*.controller.ts`, so a route added tomorrow is covered the moment its file lands. Nothing to remember when adding
  one.
- That spec checks the pairing, not the value. That the viewer actually _arrives_ is pinned by supertest in
  `title.controller.viewer`, `watchlists.controller` and
  `title-watchlist.controller` — including the case that matters most, a withdrawal refusing to run without a viewer
  filter rather than deleting everyone's row.

### Responses that depend on who is asking

- A field that is "unknown" must not serialise the same as "no". `TitleEngagementDto`
  carries `viewer: { myReaction, inWatchlist } | null`, where `null` means _nobody was in scope_ (anonymous caller, or a
  server-side render). A viewer who simply has not voted is a non-null object. Collapsing those two makes the client
  render a confident falsehood — and, on a toggle endpoint, undo the thing the user meant to keep. `viewer` is decided
  by whether there was a viewer at all, and an anonymous read loads none of the viewer's rows.
- Aggregate helpers (`summarizeMany` on ratings and engagement) return **one entry per requested id**. `groupBy` only
  answers for rows that exist, so densify before returning. Callers treat a map miss as a broken invariant and throw.
- Pass `viewerId` explicitly, including when it is `null`. Don't let it default.

### Responses that depend on the language asked for

- **English is the base content language.** `Title`, `Season`, `Episode` and `Genre` keep English in their own columns,
  and every other language lives in their `*Translation` table, one row per entity and locale.
  `CastCredit.characterTranslations` is the exception — JSON on the row, because `replaceForTitle` deletes and recreates
  every credit and would orphan a separate table. Locales are `common/i18n/locale.const.ts`, beside everything else
  about languages (`negotiateLocale`,
  `localize`, the translation types, `TranslationLocalePipe`, `VaryAcceptLanguageInterceptor`); adding one is an entry
  in `TRANSLATION_LOCALES`.
- **The locale is an argument, like `viewerId`.** Controllers take it with `@RequestLocale()`, which runs
  `negotiateLocale` on `Accept-Language` (q-weights, `uk-UA` → `uk`, English when nothing supported is named), and pass
  it to services. A service never reads the header, and read methods take `locale` as a required parameter so the
  compiler finds a call site that forgot it.
- **`localize()` is the one rule for served text**: the requested locale's translation when there is one, English
  otherwise, with `content: { locale, fallback }` on every localized view. A translation is complete, so an entity is
  served wholly in one language. Build the Prisma include with `translationsInclude` / `translationsQuery`
  (`repositories/queries/translations.query.ts`): an English read adds nothing, so it costs what it did before
  translations existed.
- **Writes answer in English**, whatever the request locale. An admin form refreshes from the write's response; a
  translation there would be saved back as the English value.
- **Search, sort and the OMDb lookup read the English columns.** Translated search and sorting are Elasticsearch's job.
- Translation routes are `GET|PUT|DELETE /<entity>/:id/translations[/:locale]`, admin-only, each with the domain's
  existence pipe on `:id` and `TranslationLocalePipe` on `:locale` (400 for `en`, which is edited on the entity itself).
  Their bodies are `app/dto/request/translation.dto.ts`, which mirror the English field limits.
- Controllers whose reads are localized carry `@UseInterceptors(VaryAcceptLanguageInterceptor)`. It is per controller on
  purpose: auth, metrics and uploads do not vary by language.

### Errors

- A missing title is `NotFoundException` on every route, including writes. The request was well-formed; the resource is
  gone.
- `@OptionalAuth()` never answers 401 — not for a rejected token, not for a strategy failure. These routes serve public
  pages and the client turns a 401 into refresh-then-redirect-to-login, so a 401 here ejects a viewer off a page they
  were entitled to see. The rejection is logged instead.
- **A Prisma error code is decoded only where it is the one race-free answer**, and always through `isPrismaError`
  (`common/utils/prisma-error.util.ts`), never `instanceof` by hand.
  - `P2002` stays in a `catch`: a uniqueness check made before the write races with a concurrent write, and the
    constraint is the only thing that cannot. Don't add a `findFirst` pre-check beside it — `EpisodeService.update`
    had one and it bought nothing the `catch` did not already cover.
  - The exception is a conflict the request makes with itself: `TitleCastService.replaceForTitle` deletes the whole
    cast before it writes, so a `P2002` there can only mean one artist twice in the body. That is checked before the
    transaction (400, naming the artist), because no concurrent write is involved and decoding it later would be the
    only way to answer.
  - An id **from the body** is checked before the write instead of read back out of `P2003` or `P2025`:
    the owning service's `findMissing` reads which are gone (`repositories/queries/find-missing-ids.query.ts` under
    the repository), and `assertReferenced` (`common/utils/assert-referenced.util.ts`, a pure function over that list)
    answers 400 naming every one — the genres of a title, the season of a new episode, the artists of a cast. A parent
    that answers 404 today keeps that status (`TitleService.exists` for a new season). One code can mean different
    rows — `connect`/`set` raise the same `P2025` for a missing title and a missing genre — so decoding it is
    guessing.
  - An id **from the URL** is the existence pipe's alone. The service checks it neither before the write nor by
    decoding `P2003`/`P2025` after it: the translation upserts, like every `update`, trust their route's pipe, and an
    owner deleted between the pipe and the write ends as a 500 — the same unclosed window the pipes accept.

## Tests

Jest, `rootDir: src`. A spec sits beside the unit under test, except in the folders that hold many units of one
kind — `models/`, `repositories/`, `decorators/`, `guards/`, `services/`, `common/utils/` and the `utils/` folders —
where specs go in a `__tests__/` next to them (always `__tests__`, never `__tests`). The jest setup and type
references live in `src/testing/`, beside the spec helpers (`exists-from.ts`). No coverage floor is enforced and specs are excluded from
ESLint and from `tsconfig.build.json` — which is why `tsconfig.spec.json` exists: it is the project that covers them, so
an editor resolving a spec against the build config does not report it as orphaned. `src/testing/jest.d.ts`
references the jest types explicitly rather than relying on `@types/*` auto-discovery.

Routes that read the viewer need a **request-level** spec (supertest +
`overrideGuard`), not a handler call — see the four named above. A direct call never runs the param decorator, so it
cannot tell
`@CurrentUserId()` from a hardcoded value.

**A file that imports `@nestjs/schedule` cannot be unit-tested.** It ships ESM, jest runs CJS, and the suite fails to
parse before a single test runs — which is why nothing carrying a `@Cron` has ever had a spec here. Keep the decorator
in a class with no logic of its own (`ReactionReconcileSchedule`) and the work it triggers somewhere a spec can reach
(`ReactionReconciler`).

**Write the test so it can fail.** Before trusting a new test, break the behaviour it names and confirm _that_ test goes
red. The ones that have slipped through here:

- Mocking `$transaction` as `(fn) => fn(prismaMock)` makes the transaction client and the base client the same object,
  so "it runs in a transaction" asserts nothing. Give the transaction its own mock and assert the writes landed on it.
- Hard-coding a `deleteMany` row count makes the `where` clause irrelevant — the test passes whatever you filter on.
  Model the row instead.
- `toHaveBeenCalledWith(id, undefined)` is right for an anonymous caller on an
  `@OptionalAuth()` route and wrong as the _only_ case — assert the signed-in one beside it, or nothing notices the
  controller dropping the viewer on the floor.
- Param decorators don't execute on a direct method call. Viewer propagation needs a request-level test (supertest +
  `overrideGuard`), not a handler call.
- Comparing two of something and asserting the agreeing case only. A reconciler test where both counters matched passed
  with the dislike comparison deleted; it took a case where the likes agreed and the dislikes did not to pin it.
