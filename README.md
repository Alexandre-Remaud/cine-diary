# cine-diary

A small side project to track movies and tv show I watched

## Search

The `/recherche` page searches every movie and TV show of TMDB, by French or original title. The search is kept in the URL (`?q=` and `?type=movie` or `tv`).

## Diary

Once logged in, a movie, a whole TV show or a single season can be marked as watched from the detail page. A rating (1 to 10) and a comment can then be added, both optional. The `/journal` page lists everything watched, most recent viewing first.

There is one entry per movie, show or season, with the dates of the first and last viewings, both set by the API. The rewatch button moves the last one; editing the rating or the comment moves neither. A show and its seasons are rated independently, and individual episodes are listed but not tracked.

Entries from before these two dates are converted when the API starts: their single date becomes both the first and the last viewing.

## Watchlist

A title can be kept for later from its detail page, and `/a-voir` lists them. Marking it as watched takes it out of the list, but marking a single season keeps the show in it.

## TMDB

The API is the only one to call TMDB, so that the key never reaches the browser. It keeps the answers in memory for an hour, and limits each address to 200 calls per minute. The [terms of TMDB](https://www.themoviedb.org/api-terms-of-use) require the logo and the notice of the footer, forbid any commercial use, and forbid keeping their data for more than 6 months.

## Structure

- `backend/`: Express 5 + Mongoose API (auth, TMDB proxy, diary)
- `frontend/`: Vue 3 + Pinia + Tailwind 4 app, built with Vite
  - the colours, fonts and layout utilities of the design are in `src/assets/styles/tailwind.css`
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

## CI and automatic merge

Every pull request runs formatting, lint, tests and build on `backend/` and `frontend/`, plus the Cypress tests.

A pull request to `main` is squash-merged on its own once these checks pass, unless it:

- is a draft or comes from a fork
- touches stored data, authentication, secrets, API middlewares, route guards, `.github/` or the configuration of the checks
- adds a dependency, or updates one to a new major version

Those wait for a review. The exact rules are in `.github/scripts/needs-review.mjs`, and the reason is in the summary of the "Auto-merge" run.
To hold back a safe pull request, open it as a draft: marking it ready runs the checks again, then merges it.
