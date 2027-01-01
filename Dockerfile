# The full image has the compiler that better-sqlite3 needs
FROM node:24-trixie AS base
ENV CYPRESS_INSTALL_BINARY=0
RUN npm install -g pnpm@10
WORKDIR /app

FROM base AS frontend
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/
RUN cd frontend && pnpm install --frozen-lockfile
COPY shared shared
COPY frontend frontend
RUN cd frontend && pnpm build

FROM base AS backend
COPY backend/package.json backend/pnpm-lock.yaml backend/pnpm-workspace.yaml backend/
RUN cd backend && pnpm install --frozen-lockfile
COPY shared shared
COPY backend backend
RUN cd backend && pnpm build && pnpm prune --prod

FROM node:24-trixie-slim
ENV NODE_ENV=production PORT=5001 DATABASE_FILE=/data/cinediary.db BACKUP_DIR=/backups TZ=Europe/Paris
WORKDIR /app/backend
COPY --from=backend /app/backend/package.json ./
COPY --from=backend /app/backend/node_modules node_modules
COPY --from=backend /app/backend/dist dist
COPY --from=backend /app/backend/drizzle drizzle
COPY --from=frontend /app/frontend/dist ../frontend/dist
RUN mkdir /data /backups && chown node:node /data /backups
# Given by /api/health, to know which version is live
ARG VERSION=dev
ENV APP_VERSION=$VERSION
USER node
EXPOSE 5001
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=1s \
  CMD ["node", "-e", "fetch('http://localhost:5001/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/index.js"]
