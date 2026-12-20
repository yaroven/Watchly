# apps/client

Next.js 16 App Router, React 19, MUI + Emotion, TanStack Query, zustand, zod,
react-hook-form, Video.js 10. Dev server on port 4000. `README.md` here is
`create-next-app` boilerplate — ignore it.

Tests are **vitest, unit only** (`pnpm --filter client test`, run in CI by Build Client).
Coverage is thin and deliberate: the auth plumbing in `shared/` and the JWT helpers,
because they are module-level state that no type can hold, and what a mutation does to
the cache — `catalogue-copies` (which cached reads hold a copy of a title or genre, so
which keys a write refreshes, checked with TanStack's own `partialMatchKey`),
`localized-reads` and `content-translations` (every localized read keys and fetches in
the same language, and every write reaches it in both), `comment-reaction.cache` (how a
comment vote is written into the lists and replies) and `viewer-control` (what an
engagement control does for each viewer state). Keep that logic in pure functions beside
the hook, not inside `onSuccess`, so it stays testable without a DOM. There is no DOM environment
and no component test yet, so behaviour in a component is still verified in the browser —
say so when you do.

## Layout

- `app/` — routing only, every route under `[locale]/` (`en`, `uk`): `(auth)/`,
  `(main)/discover`, `(main)/title`, `(main)/watchlist`, `(admin)/admin`. Pages compose
  features and stay thin. An ESLint rule rejects any file here that is not a recognised
  App Router filename.
- `shared/i18n/`, with `messages/{en,uk}.json` inside — next-intl. User-facing text goes through
  `useTranslations` / `getTranslations`, never a literal; add the key to both files.
  Navigate with `Link` / `usePathname` / `useRouter` from `@shared/i18n/navigation`, which
  strip and add the locale prefix.
- `features/<domain>/` — the real code: `api/` (service + query keys + hooks),
  `components/`, `schemas/` (zod), `index.ts` as the public surface. Slices: `admin`
  `artist` `auth` `comment` `episodes` `feature-flags` `genre` `player` `season` `title`
  `title-engagement` `transcoding` `user` `watch-progress` `watchlist`.
- `shared/` — `api/` (`client/`: the axios client, its interceptors and `createOperation`;
  `upload/`: files sent straight to storage; query and error helpers beside them), `lib/`, `mui/` (theme tokens), `ui/`, `assets/`.

Layer rules are ESLint-enforced: `shared/**` may not import `features/*` or `app/*`, and
`features/**` may not import `app/*`. Nothing enforces the feature-to-feature direction.
Every slice has an `index.ts`; import another feature through it. The deep imports left
are deliberate and point at leaf modules only — `title/api/catalogue-copies` and the key
files it reads, the engagement schema `title/schemas` is built on, and the files `title` and
`watchlist` take from each other (hooks one way, `TitleCard` and `title/schemas` the other) —
because `title` imports `title-engagement` and `watchlist` and they import it back, so a
barrel there would make a load-order cycle.

## Rules

- Server state is TanStack Query; client-only state is zustand. Fetched data does not go
  in zustand.
- Every screen has to fit a 320px phone with no sideways scroll. Below `md` (900px) both
  sidebars become a drawer opened by `MenuButton` (`SidebarFrame` owns both forms), so never
  reserve room for them there. Size with `xs`/`sm`/`md` in `sx`, not `useMediaQuery`, so the
  server renders the right layout. A grid column that holds text is `minmax(0, 1fr)`, since a
  bare `1fr` grows with its content and stretches the page.
- A server page that loads data passes a failure to `notFoundIfMissing`
  (`shared/api/not-found`): only a 404 or a malformed id becomes the 404 page, anything else
  reaches `error.tsx` and its retry button. Don't turn every error into `notFound()`.
- Fonts are files in `shared/assets/fonts`, so a build needs no network. A font that covers
  another script is a separate `localFont` with its `unicode-range`, joined in one family list.
- A slice's `index.ts` exports only what another slice or a route uses.
- MUI: use theme tokens from `shared/mui/theme` (`tokens`, `inputVariants`) rather than
  raw hex. There is a sass dependency but it is not the styling path.
- Images come from our own storage, so `next.config.ts` allows only the `NEXT_PUBLIC_S3_*`
  hosts. Read an env var the deployed app cannot work without through `requireInProduction`
  (`shared/lib/env`), which fails `next build` when it is missing. Pass it as a literal
  `process.env.NEXT_PUBLIC_X`: Next inlines it by name.
- **Feature flags come from the api, never from env.** `GET /feature-flags` is the only
  source; there is no `NEXT_PUBLIC_FF_*` and must not be one, since that is baked at
  build time and would be a second source of truth against the api's own gate. Read a
  flag through `useFeatureFlag("reactions")` from `features/feature-flags`, or wrap the
  control in `<FeatureGate flag="...">`. The hook is `false` until the api has answered
  `true`: while the snapshot loads, on a failed fetch, and for a key the api did not
  send. Off until proven on, the same default the api evaluates with, so a gated
  control never renders before the answer. The snapshot is viewer-keyed like every
  other viewer-dependent read, because the api resolves flags per caller.

### Anything that depends on who is viewing

This is where the bugs have been. The rules exist because each was broken:

- **Viewer identity belongs in the cache key.** A title response carries that viewer's
  own `engagement`, so `titleKeys.listFor(params, viewerKey)` /
  `detailFor(id, viewerKey)` are the query keys; the bare `listPrefix` / `detailPrefix`
  rungs are for invalidation only — the `*Prefix` naming is what marks them, since a
  prefix is structurally still a valid query key. The `ViewerKey` brand does enforce that
  a complete key cannot be built from a bare string. Without this, the request that goes out during the boot exchange is anonymous,
  answers **200** (not 401, these routes are `@OptionalAuth()`), and caches "not on your
  watchlist" for everyone for a full staleTime.
- `useViewer()` returns a union: `pending` | `anonymous` | `signed-in`. They are not
  interchangeable. A control disabled on "not signed in" during `pending` is disabled
  for someone who _is_ signed in; one dimmed on `pending` alone is bright and dead for
  someone who is not. Don't derive this per component: `viewerControl` in
  `shared/lib/viewer-control` turns the viewer, whether their own value is known, a
  failed refresh and an in-flight write into `disabled` / `dimmed` / `intent`
  (`write` | `sign-in` | `ignore`), and `nextVote` turns a click into the absolute vote.
  Read identity through `useViewer()`, not `useAuthStore` — `Boolean(userId)` reads
  `pending` as signed out.
- **`engagement.viewer === null` means unknown, not "no".** Server-rendered payloads
  carry no bearer token, so they can never know. Don't coerce it with `?? false` — show
  an indeterminate control and disable the toggle. Reacting is **absolute** now
  (`PUT|DELETE /reactions/:entityType/:entityId`, ADR-0016): the request names the vote
  the viewer should end up holding, so the client has to know what they hold before it
  can know what a click means. It no longer risks withdrawing a like by accident, as it
  did while the server inferred the toggle — it simply cannot tell `DELETE` from `PUT`
  without that state.
- **A watchlist item is a `CardTitle`, not a `Title`.** `GET /watchlist` sends no
  `engagement.viewer.reaction`, because the api skips the vote cache for cards. `TitleCard`
  and `Catalog` take `CardTitle`, which every title read also fits; don't widen a watchlist
  item back to `Title` or read a vote from it.
- A failed refetch still sets `isError`: query-core moves the query to `status: "error"`
  whether or not it already holds data (that is what `isRefetchError` is derived from).
  Don't reach for `failureCount` — it is also non-zero mid-retry on a fetch that will
  succeed, which disables controls for no reason.
- A failed mutation is invisible in the control itself — every control renders from server
  values, so a rejected click looks identical to no click. The QueryClient's mutation cache
  logs every failure and shows the unhandled ones in `WriteErrorToast`
  (`shared/api/write-errors`). A mutation counts as handled when it passes `onError` or
  `meta: INLINE_ERROR`, and then the toast stays silent: do either only where the screen
  shows the error itself.

### Anything that depends on the language asked for

Catalogue content (title, season, episode and genre names and descriptions, cast
characters) comes back in the language of `Accept-Language`, with English as the base and
the fallback. Every localized entity carries `content: { locale, fallback }`.

- **The content locale belongs in the cache key**, beside the viewer key. A localized read
  is a `LocalizedRead`, exported beside the hook that runs it (`titleRead` in
  `title/api/use-title.ts`): one `key({ locale, viewerKey })`
  and one `fetch(locale)`, run by `useLocalizedQuery` (`shared/api/localized-query`),
  which resolves the locale once and hands the same value to both. Don't build a full key
  or call a localized service from a hook by hand — that is how a key and a request end
  up in different languages. Otherwise a language switch serves the cached answer in the
  old language. The `*Prefix` rungs writes invalidate carry no locale, so one write
  refreshes every language; in every slice a bare rung is named `*Prefix`.
- **Admin edit screens pin English.** They edit the base content, and a form filled from a
  translation would save it back as English. The admin title, create-title and genre
  routes wrap their screen in `<BaseContentScope>`, and every localized read under it
  resolves to English; the admin title page fetches with `BASE_CONTENT_LOCALE` on the
  server. A read that needs another language there names it with `{ contentLocale }`.
  Admin lists (titles, dashboard) are not scoped and follow the page language. The api
  answers every write in English for the same reason. The axios interceptor keeps a
  caller's own `Accept-Language`, which is what makes the pin work on `/uk/admin`.
- **Translations are one module.** Each translated entity has a `TranslatableContent`
  descriptor (`<slice>/api/<slice>.translations.ts`: fields with limits, message
  namespace, service calls, and the `copies` a write refreshes), and
  `ContentTranslationEditor` runs the load / save / remove / feedback cycle for any of
  them. A new translated entity is a new descriptor, not a new editor.
- **A cast save replaces every credit**, so the cast manager resends each credit's
  `characterTranslations` on every save; dropping them wipes the translations.

### Auth plumbing (`shared/api/client/`)

The access token is attached as it is and refreshed only after a **401**: there is no
pre-emptive refresh for now. That leaves a known bug open. `@OptionalAuth()` routes
answer a dead token with 200-anonymous, not 401, so once the token expires (1h) a
viewer who keeps the tab open gets anonymous engagement ("not liked", "not on your
watchlist") cached under their own viewer key, until some request answers 401 and the
retry refreshes the session. Fixing it means refreshing an expired token before sending
it, with expiry measured against the server's `Date` header and a bounded backoff after
a failed refresh.

Only a **401 from `/auth/refresh`** (or a refresh response with no usable identity)
clears the session. A timeout, a 5xx or a 429 must not — clearing on any failure signs a
viewer out over a dropped packet. Concurrent refreshes share one request
(`refreshOnce`), the boot exchange in `Providers` included.

Signing out is `endSession`. It asks the api to drop the cookie first and keeps the session
when that fails, since a reload would sign the viewer back in. Then it clears the store and
tells the other tabs through `session-channel`, which reload. `UserMenu` follows it with a
full page load, so nothing of the viewer stays in the query cache.

Services call the api through `createOperation` from `shared/api/client`. Every
operation has three modes, and each goes through the same interceptors, so errors come
back as `ApiError` and `Accept-Language` is set whichever is used:

- the default sends the viewer's token from `authStore`, refreshed pre-emptively and
  retried once on a 401;
- `.jwt(token, ...)` sends the token it is given;
- `.unauthenticated(...)` sends none.

Services validate what comes back: `parseResponse(schema, await client.get(...))`, with the
zod schema in `<slice>/schemas` and the shared pieces (dates, pages, translations) in
`shared/api/response-schemas`. The entity type is `z.infer` of that schema, and dates
arrive as `Date`. A body of another shape is logged with the paths that differ and thrown
as `InvalidResponseError`, so a field the api starts omitting or nulling fails the whole
read: change the schema in the same change as the api's DTO (`types/api-contract.ts` catches a
mismatch, see the root `CLAUDE.md`). Fields a schema does not name
are dropped. `/auth/refresh` stays outside this, since `identityFrom` decides what is usable.

Only the default refreshes or retries. A request whose `Authorization` was set by the
caller is never retried with the viewer's token, so an anonymous or foreign-token call
cannot come back as the viewer. `createBaseAxiosClient` registers the response
interceptors in a fixed order (auth, then error mapping): the retry has to see
the raw `AxiosError` with its status, so error mapping goes last.

## Video player

`shared/ui/VideoPlayer` wraps the packaged Video.js 10 skin around `HlsJsVideo`. The player
package is `@videojs/react`; `@videojs/hlsjs-video` must stay on exactly the same version. The
skin owns the controls, shortcuts, error dialog and their translations, and is styled only
through its documented `--media-*` properties: its class names are private. Volume, mute and
speed persist in `localStorage` (`player-preferences`). `StreamPlayer` in `features/player`
adds the `?t=` position for the watch pages; the admin preview uses `VideoPlayer` directly, so
it leaves the url alone.

`StreamPlayer` also saves where the viewer stopped (`features/watch-progress`), and "Continue
watching" on the home page, the hero and the title page's play button resume from it. It lives
in `localStorage` only, so it does not follow the viewer to another device, and it is kept per
viewer key. An entry holds ids and numbers, never a name or a poster: those are read from the
api in the page's language. A title is kept from 5% (or 30 seconds) to 95%; past that a movie
leaves the list and a series moves to the next episode of the same season.

A new `src` restarts the player, and the api signs a different stream url on every request
(valid for an hour). So both stream url hooks spread `streamUrlQueryOptions`
(`shared/api/stream-url-query`): the url is reused for 50 minutes and never refetched on
focus or reconnect while something is playing.

## Placeholder data

No screen renders fixture data. A control or section whose backend does not exist yet stays
out of the interface instead of showing a mock or a disabled button; add it together with
the api it needs.
