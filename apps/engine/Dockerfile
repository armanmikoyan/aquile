# syntax=docker/dockerfile:1.7

FROM node:24-alpine AS base
WORKDIR /app
RUN apk add --no-cache ca-certificates

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/engine/package.json apps/engine/package.json
COPY apps/lab/package.json apps/lab/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/site-content/package.json packages/site-content/package.json
RUN --mount=type=cache,target=/root/.npm \
    npm ci --workspace @aquile/engine --ignore-scripts --no-audit --no-fund

FROM base AS prod-deps
COPY package.json package-lock.json ./
COPY apps/engine/package.json apps/engine/package.json
COPY apps/lab/package.json apps/lab/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/site-content/package.json packages/site-content/package.json
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --workspace @aquile/engine --ignore-scripts --no-audit --no-fund

FROM deps AS builder
COPY tsconfig.base.json tsconfig.base.json
COPY packages/contracts packages/contracts
COPY packages/site-content packages/site-content
COPY apps/engine apps/engine
RUN npm run build --workspace @aquile/engine

# Development: workspaces and devDependencies are installed, source is
# bind-mounted by docker-compose.yml, and tsx watch handles reloads.
FROM deps AS dev
RUN apk add --no-cache ffmpeg
ENV NODE_ENV=development
COPY tsconfig.base.json tsconfig.base.json
COPY packages/contracts packages/contracts
COPY packages/site-content packages/site-content
COPY apps/engine apps/engine
EXPOSE 4000
CMD ["npm", "run", "dev", "--workspace", "@aquile/engine"]

FROM base AS runtime
RUN apk add --no-cache ffmpeg
ENV NODE_ENV=production
ENV PORT=4000
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/packages/contracts ./packages/contracts
COPY --from=builder --chown=node:node /app/apps/engine/dist ./dist
COPY --chown=node:node apps/engine/package.json ./package.json
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
