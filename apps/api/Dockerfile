FROM node:22-alpine AS base
WORKDIR /app
RUN npm install -g pnpm@10.30.0

# ─────────────────────────────────────────────────────────────────────────────
# Dev target for the transcoder worker: same live-source/pnpm-install workflow
# as the api service's `base` target, plus ffmpeg (which the worker actually
# needs to transcode). `worker-runner` below is a *production* image (baked
# deploy of dist/ + prod-only node_modules, no pnpm/nest-cli) and can't run
# `nest start --watch` — this stage exists so docker-compose's dev command has
# somewhere with both pnpm and ffmpeg to run against.
# ─────────────────────────────────────────────────────────────────────────────
FROM base AS worker-base
RUN apk add --no-cache ffmpeg

# ─────────────────────────────────────────────────────────────────────────────
# Dependencies. Manifests only, so this layer survives every change that does
# not touch a dependency.
# ─────────────────────────────────────────────────────────────────────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
RUN pnpm install --frozen-lockfile


# ─────────────────────────────────────────────────────────────────────────────
# Compile, then collect the api and its production dependencies into /prod.
# Copying /app/node_modules instead would drag every workspace package —
# Next.js, React, sharp — into an image that never runs them.
# ─────────────────────────────────────────────────────────────────────────────
FROM deps AS builder
COPY apps/api ./apps/api
RUN pnpm --filter api build

RUN pnpm deploy --filter api --prod --legacy /prod
RUN cd /prod && /app/apps/api/node_modules/.bin/prisma generate


FROM builder AS runtime-tree
RUN node apps/api/scripts/copy-package-closure.cjs /prod/node_modules /runtime/node_modules \
      $(node -p "Object.keys(require('/prod/package.json').dependencies).filter((name) => name !== 'prisma').join(' ')") \
      --without prisma --without typescript \
 && rm -f /runtime/node_modules/.pnpm/@prisma+client@*/node_modules/@prisma/client/runtime/query_compiler_* \
 && find /runtime/node_modules -name "*.map" -delete \
 && cp -r /prod/dist /runtime/ \
 && mkdir /runtime/scripts \
 && cp apps/api/scripts/check-module-graph.cjs /runtime/scripts/ \
 && cd /runtime \
 && node scripts/check-module-graph.cjs \
 && rm -rf /runtime/scripts

FROM builder AS migrate-tree
RUN node apps/api/scripts/copy-package-closure.cjs /prod/node_modules /migrate/node_modules prisma dotenv \
      --without typescript --without react --without react-dom \
 && cp -r /prod/prisma /prod/prisma.config.ts /migrate/

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=runtime-tree --chown=node:node /runtime ./
USER node

EXPOSE 3000

CMD ["node", "dist/src/main"]


FROM runner AS worker-runner
USER root
RUN apk add --no-cache ffmpeg
USER node

CMD ["node", "dist/src/worker/worker-main"]


# Applied as its own step before the app rolls out — see k8s/migration/job.yaml.
# prisma.config.ts resolves its schema relatively, so /app must be the working
# directory.
FROM node:22-alpine AS migrator
WORKDIR /app
ENV NODE_ENV=production
COPY --from=migrate-tree --chown=node:node /migrate ./
USER node

CMD ["node", "node_modules/prisma/build/index.js", "migrate", "deploy"]
