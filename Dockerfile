# syntax=docker/dockerfile:1
# Editor and sketch compiler for local use. Start it with `docker compose up`,
# which adds the limits the compiler relies on. See docs/guides/docker.md.
ARG NODE_IMAGE=node:24.15.0-bookworm-slim@sha256:4e6b70dd6cbfc88c8157ba19aa3d9f9cce6ba4703576d55459e45efcbc9c5f5d

# Pinned Arduino CLI and AVR core. Changes only with the setup script.
FROM ${NODE_IMAGE} AS toolchain
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*
COPY scripts/setup-toolchain.sh scripts/
RUN sh scripts/setup-toolchain.sh \
  && rm -rf .tools/downloads .tools/*.tar.gz \
  && chmod -R a+rX .tools

FROM ${NODE_IMAGE} AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/core/package.json packages/core/
COPY packages/simulator/package.json packages/simulator/
COPY packages/workspace/package.json packages/workspace/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund

# Example firmware. Separate from the editor so UI changes do not rebuild it.
FROM dependencies AS firmware
COPY --from=toolchain /app/.tools .tools
COPY packages/core packages/core
COPY apps/server/src/paths.ts apps/server/src/
COPY scripts/build-firmware.ts scripts/
COPY examples examples
RUN npm run build:firmware

FROM dependencies AS web
COPY packages packages
COPY apps/web apps/web
COPY scripts/build-web.ts scripts/
RUN npm run build:web

FROM ${NODE_IMAGE} AS runtime
LABEL org.opencontainers.image.title="Protoforge" \
  org.opencontainers.image.source="https://github.com/DushanSenadheera/protoforge" \
  org.opencontainers.image.licenses="Apache-2.0"
WORKDIR /app
# The server needs no package manager. Its one dependency is a workspace package.
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx \
    /usr/local/bin/corepack /usr/local/bin/yarn* /opt/yarn* \
  && mkdir -p node_modules/@protoforge \
  && ln -s ../../packages/core node_modules/@protoforge/core
COPY LICENSE NOTICE package.json ./
COPY --from=toolchain /app/.tools .tools
COPY packages/core packages/core
COPY apps/server apps/server
COPY --from=web /app/dist/web dist/web
COPY --from=firmware /app/dist/web/firmware.json dist/web/
# Files stay owned by root, so the server cannot change its own code.
USER node
# The compiler stays off unless PROTOFORGE_LOCAL_BUILD=1, which compose.yaml sets.
ENV NODE_ENV=production PROTOFORGE_CONTAINER=1 PORT=4174
EXPOSE 4174
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --start-interval=1s \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/server/src/index.ts"]
