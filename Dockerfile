# syntax=docker/dockerfile:1

# Self-hosted Highlights: the web app (built in sync mode) plus its server, in one image.

FROM node:22-alpine AS build
COPY --from=oven/bun:1.3.6-alpine /usr/local/bin/bun /usr/local/bin/bun
RUN npm install --global pnpm@11.17.0
WORKDIR /src
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY shared/package.json shared/
COPY server/package.json server/
RUN pnpm install --frozen-lockfile
COPY . .
RUN VITE_BACKEND=server pnpm build \
 && cd server && bun build src/index.ts --target=bun --minify --sourcemap=linked --outdir=dist

FROM oven/bun:1.3.6-alpine
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    APP_VERSION=$APP_VERSION \
    PORT=8080 \
    DATA_DIR=/data \
    WEB_DIR=/app/public
WORKDIR /app
COPY --from=build /src/server/dist/ /app/
COPY --from=build /src/dist/ /app/public/
RUN mkdir -p /data && chown bun:bun /data
USER bun
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" || exit 1
CMD ["bun", "index.js"]

LABEL org.opencontainers.image.title="Eink Highlights" \
      org.opencontainers.image.description="Eink Highlights: daily review for Kindle, Boox and KOReader highlights, self-hosted" \
      org.opencontainers.image.source="https://github.com/wjkba/boox-highlight-manager" \
      org.opencontainers.image.licenses="AGPL-3.0-only"
