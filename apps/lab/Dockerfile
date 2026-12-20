# syntax=docker/dockerfile:1.7

FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ENV HUSKY=0
RUN apk add --no-cache libc6-compat ca-certificates

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/engine/package.json apps/engine/package.json
COPY apps/lab/package.json apps/lab/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/site-content/package.json packages/site-content/package.json
# npm ci trusts the macOS-generated lockfile, which omits Linux-only optional
# native binaries (Next SWC, Tailwind Oxide). Resolve them inside the Linux image.
RUN --mount=type=cache,target=/root/.npm \
    npm install --no-package-lock --no-audit --no-fund

FROM base AS builder
COPY --from=deps /app ./
COPY tsconfig.base.json tsconfig.base.json
COPY packages/contracts packages/contracts
COPY packages/site-content packages/site-content
COPY apps/lab apps/lab
ARG SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ARG STATIC_ASSETS_HOST=
ENV SITE_URL=$SITE_URL
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV STATIC_ASSETS_HOST=$STATIC_ASSETS_HOST
RUN --mount=type=cache,target=/app/apps/lab/.next/cache,sharing=locked \
    npm run build --workspace @aquile/lab
RUN node apps/lab/scripts/check-static-home.mjs

# Development: devDependencies and the lab source are installed, source is
# bind-mounted by docker-compose.yml, and next dev handles reloads.
FROM deps AS dev
ENV NODE_ENV=development
COPY tsconfig.base.json tsconfig.base.json
COPY packages/contracts packages/contracts
COPY packages/site-content packages/site-content
COPY apps/lab apps/lab
EXPOSE 3000
CMD ["npm", "run", "dev", "--workspace", "@aquile/lab", "--", "-H", "0.0.0.0"]

FROM base AS runner
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
COPY --from=builder --chown=node:node /app/apps/lab/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/lab/.next/static ./apps/lab/.next/static
COPY --from=builder --chown=node:node /app/apps/lab/public ./apps/lab/public
USER node
EXPOSE 3000
CMD ["node", "apps/lab/server.js"]
