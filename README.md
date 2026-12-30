# cine-diary

A small side project to track movies and tv show I watched

## Structure

- `backend/`: Express 5 + Mongoose API (auth, TMDB proxy)
- `frontend/`: Vue 3 + Pinia + Tailwind 4 app, built with Vite
- `shared/types/`: types used by both

Each of `backend/` and `frontend/` is its own pnpm project, there is no root workspace.

## Setup

Requires Node 22.12+, pnpm, a MongoDB instance and a [TMDB API key](https://www.themoviedb.org/settings/api).

```sh
cd backend
pnpm install
cp .env.example .env   # then fill in JWT_SECRET and TMDB_API_KEY
pnpm dev
```

```sh
cd frontend
pnpm install
cp .env.example .env
pnpm dev
```

The app runs on http://localhost:5173 and the API on http://localhost:5001.
Port 5000, the API's fallback when `PORT` is not set, is taken by AirPlay Receiver on recent macOS.

`CORS_ORIGINS` is a comma-separated list. When it is empty, the API rejects every browser request.

## Commands

| | `backend/` | `frontend/` |
| --- | --- | --- |
| Dev server | `pnpm dev` | `pnpm dev` |
| Production build | `pnpm build`, then `pnpm start` | `pnpm build` |
| Type-check | `pnpm exec tsc --noEmit` | `pnpm type-check` |
| Lint | `pnpm lint` | `pnpm lint` (applies fixes) |
| Format | `pnpm format` | `pnpm format` |
| Unit tests | `pnpm test` | `pnpm test:unit` |
| E2E tests | | `pnpm build && pnpm test:e2e` |
