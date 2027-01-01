# cine-diary

A small side project to track movies and tv show I watched

## Account

Guests only see a welcome page and the recaps shared with them: everything else asks them to log in, then opens the page they wanted. The API refuses them too. A shared recap may ask TMDB about its titles, a few times a year.

The `/profile` page sums up the diary, and changes the account: a nickname, shown in the menu instead of the email, and the password. Deleting the account asks for the password, and erases everything it holds for good.

## Search

The `/recherche` page searches every movie and TV show of TMDB, by French or original title. The search is kept in the URL (`?q=` and `?type=movie` or `tv`).

## Genres

The movies and shows pages can list every title of a genre, the most popular or the best rated first (with 200 votes or more). The genres of a detail page lead there. The choice is kept in the URL (`?genre=` and `?tri=notes`). The genres are written in the frontend, so that listing them costs no TMDB request. TMDB has no romance genre for shows: its keyword « romance » is used instead.

## Origin

These two pages can also be limited to the titles of some parts of the world, or of any country, with or without a genre. The choice is kept on the device, not in the URL. Choosing a country replaces the parts it belongs to, and the other way round. The countries of each part are in `frontend/src/utils/origins.ts`, and their names come from the browser. The page follows when the menu closes, so that several changes only cost one load. A title made by several countries is kept if one of them fits. The ready-made lists of TMDB cannot be filtered, so the API replaces them with the equivalent search, still in a single request.

## Trailer and platforms

The page of a title links to its trailer on YouTube, in French if there is one, else in English, and lists the platforms that offer it in France: with a subscription or for free, then to rent or buy. These data come from [JustWatch](https://www.justwatch.com) through TMDB, which requires them to be credited. They too are read by the same request as the rest of the page.

## Cast

The page of a movie or a show lists its main actors, read by the same TMDB request as the rest of the page. `/personne/:id` shows one of them with their filmography, movies and shows apart, most recent first. News and talk shows are left out of it.

## Diary

A movie, a whole TV show or a single season can be marked as watched from the detail page. A rating (1 to 10) and a comment can then be added, both optional. The `/journal` page lists everything watched, most recent viewing first. It can be filtered, sorted and shown as a grid of posters, and `/journal/bilan` sums it up by month and by rating.

There is one entry per movie, show or season, with the dates of the first and last viewings. Both are the current day at first, and can then be changed or left unknown: titles without any date are at the end of the diary. The rewatch button moves the last one; editing the rating or the comment moves neither. A show and its seasons are rated independently, and individual episodes are not rated.

## Import

The `/importer` page adds the history of Letterboxd or Trakt from the archive that these sites give, or from its files once unpacked. The browser reads it and only sends the titles, so the rest of the export, such as the email, never leaves the device. Nothing is added before the user has seen the figures and agreed.

Trakt gives the TMDB id of each title. Letterboxd does not: its titles are searched in English, and only taken when the title and the year fit, or when nothing else came out that year. The titles that could not be found are listed. What is already in the diary, the watchlist or the shows in progress is left as it was, so the same export can be imported again.

A show whose aired episodes were all watched is added whole. Otherwise, its complete seasons are added, and the show is in progress from the last episode watched, or abandoned after a year without any. The ratings of single episodes, and those of shows or seasons not finished, have no place here and are left out.

## Recap of the year

`/journal/bilan/:year` sums up a year: movies, shows, hours, viewings by month, genres and best rated titles (7 or more). The years follow the French calendar. A viewing counts as the first or the last one of an entry, as everywhere else.

The lengths and genres come from TMDB. They are read once for each title, whoever watched it, and again after a few months or when a show was watched since. A season counts its episodes already out, and a whole show its seasons without an entry of their own, so that none is counted twice. Shows in progress count once their season is in the diary.

A recap is private until its author makes a link, `/bilan/:token`, open to guests and kept out of the search engines. It follows the diary, and shows the nickname but never the email nor the comments. Stopping the sharing ends the link for good.

## Shows in progress

The last episode watched of a show is kept, all the previous ones being counted as watched. It is set from the list of episodes, or from the home page with the next episode to watch. Adding a season to the diary moves the show to the end of that season, and marking the whole show as watched ends it. The other way round, the last episode of a season offers to add that season to the diary, or the whole show at its very end. Without any progress, the episodes of a show in the diary count as watched, except the ones out since. An episode ticked by mistake from the home page can be undone from its confirmation, as can a title removed from the watchlist or marked as watched from its poster. A show with nothing left to watch leaves the home page, until TMDB announces a new episode.

A show can be abandoned from its card on the home page or from its own page. It then leaves the shows in progress, the banner, the watchlist and the draw, and TMDB is no longer asked about it, but its last episode is kept: resuming it, or ticking another episode, goes on from there. The type filter of the diary lists the abandoned shows. They do not count in the stats, unlike their seasons marked as watched, and suggest nothing.

The home page starts with these shows, the watchlist and the last viewings. Above them, a banner offers the next episode: with several shows to watch, it slides between up to five of them, with arrows, dots, the arrow keys or a swipe, and never on its own.

## Watchlist

A title can be kept for later from its detail page, and `/a-voir` lists them. Both can also be done straight from a poster, which shows what is watched, with the rating of the user, or listed. Marking it as watched takes it out of the list, but marking a single season keeps the show in it. A show in the middle of a season is hidden from the list, without being taken out of it: it comes back if its first episode is unticked.

## What to watch

The home page suggests titles close to the three that the user rated best (7 or more), without what they have seen or listed. The `/a-voir` page can be searched, limited to movies or shows, and sorted. It can also draw a title for the evening, by type, duration and genre. For that, it keeps the duration, genres and release date of each listed title, read from TMDB at the first draw and again after a few months.

## TMDB

The API is the only one to call TMDB, so that the key never reaches the browser. It keeps the answers in memory for an hour, as the browser does with the titles already opened, and limits each address to 200 calls per minute. The [terms of TMDB](https://www.themoviedb.org/api-terms-of-use) require the logo and the notice of the footer, forbid any commercial use, and forbid keeping their data for more than 6 months.

## Structure

- `backend/`: Express 5 + SQLite API (auth, TMDB proxy, diary)
  - the tables are in `src/db/schema.ts`, written with [Drizzle](https://orm.drizzle.team)
- `frontend/`: Vue 3 + Pinia + Tailwind 4 app, built with Vite
  - the colours, fonts and layout utilities of the design are in `src/assets/styles/tailwind.css`
- `shared/types/`: types used by both
- `server/`: installation of the server that hosts the app

Each of `backend/` and `frontend/` is its own pnpm project, there is no root workspace.

## Setup

Requires Node 22.12+, pnpm and a [TMDB API key](https://www.themoviedb.org/settings/api).

```sh
cd backend
pnpm install
cp .env.example .env   # then fill in TMDB_API_KEY
pnpm dev
```

```sh
cd frontend
pnpm install
pnpm dev
```

The app runs on http://localhost:5173 and the API on http://localhost:5001. The browser only talks to the first one: Vite forwards `/api` to the API, at the address in `API_URL` if it is not the default one. `VUE_DEVTOOLS=1 pnpm dev` adds the Vue DevTools to the page. In development, an open page reloads by itself when a `.ts` file changes, because the stores it already created would keep their old code. 
## Production image

The `Dockerfile` builds a single image, in which the API also serves the app, so that both share the same origin. `NODE_ENV=production` turns this on, and makes the cookies and the browsers insist on HTTPS: put it behind a reverse proxy that provides it and adds the address of the visitor to `X-Forwarded-For`. The database is in the `/data` volume and its copies in `/backups`. Docker follows `/api/health` to know whether the app works.

```sh
docker build -t cinediary .
docker run --rm -p 5001:5001 --env-file backend/.env -e DATABASE_FILE=/data/cinediary.db -e PORT=5001 cinediary
```

This opens on http://localhost:5001 with an empty database, erased when it stops.

The server that runs it, its backups and its updates are described in [server/README.md](server/README.md).

## Browser tests

They follow a user on the production image, behind Caddy as on the server, with an empty database and a fake TMDB. They need Docker:

```sh
docker build -t cinediary .
cd frontend
pnpm test:e2e        # add `open` to watch them
```

## Database

The database is a single file, `backend/data/cinediary.db` unless `DATABASE_FILE` says otherwise. It is created, and brought up to date, when the API starts.

After a change in `src/db/schema.ts`, run `pnpm db:generate` in `backend/` and commit the migration it writes in `drizzle/`. The API tests run on an in-memory database built from these migrations, so a missing one makes them fail.

One of these tests goes through every migration with a row in each table, and fails if anything is lost. A migration that removes data on purpose has to be excused in `src/db/migrate.test.ts`.

### Backups

Backups are off unless `BACKUP_DIR` names the folder for the copies. They are meant for a deployed app, not for test data.

With it, the API copies the whole database when it starts, before bringing it up to date, then every hour. It only makes a copy when something has changed, and keeps the last 100. A folder outside of the project also survives the loss of the project, and one on another disk or synced to a cloud survives the loss of the computer. Each database needs its own folder.

To go back to a copy, stop the API, then in `backend/`:

```sh
pnpm db:restore          # lists the copies
pnpm db:restore <name>   # puts one back
```

The replaced database is kept next to the restored one.

Do not copy the database file by hand while the API is running, as the last changes may still be in the `-wal` file next to it.

## Accounts

An account takes the link sent to its email, valid once and for 24 hours. The password is chosen after that, so nobody can prepare an account with the email of someone else. In development, the emails are written in the console of the API.

In production, registration is closed unless `REGISTRATION=open` and the emails are set up (see `backend/.env.example`). An account then takes the link of an invitation, valid once and for 7 days. `pnpm invite` in `backend/` prints one, for the address in `APP_URL`. The first account created is the administrator, who can also make these links from the profile page, and see on `/comptes` how many accounts there are and how much each one is used: figures and dates only, never the titles nor the comments.

## Forgotten password

The login page sends a link to choose a new password, valid once and for 24 hours. When the app cannot send emails, `pnpm reset-password <email>` in `backend/` prints one, to hand over to the owner of the account. A new link replaces the previous one, and using it closes every open session.

## Robots

Before it asks for an email, the browser has to find a number, which takes it about a second (`challengeService.ts`): no third party, no cookie, nothing to do for the visitor. An address gets 3 emails an hour at most, and the app sends 60 in all.

## Sessions

Logging in sets a cookie that scripts can't read. The database only keeps a hash of it, so a leaked copy opens no session. A session ends on logout, or after 30 days without a visit. Changing the password also ends the ones of the other devices.

## Commands

| | `backend/` | `frontend/` |
| --- | --- | --- |
| Dev server | `pnpm dev` | `pnpm dev` |
| Production build | `pnpm build`, then `pnpm start` | `pnpm build` |
| Type-check | `pnpm exec tsc --noEmit` | `pnpm type-check` |
| Lint | `pnpm lint` | `pnpm lint` (applies fixes) |
| Format | `pnpm format` | `pnpm format` |
| New migration | `pnpm db:generate` | |
| Invite someone | `pnpm invite` | |
| Reset a password | `pnpm reset-password <email>` | |
| Restore a backup | `pnpm db:restore` | |
| Unit tests | `pnpm test` | `pnpm test:unit` |
| E2E tests | | `pnpm test:e2e`, see [Browser tests](#browser-tests) |

## CI and automatic merge

Every pull request runs formatting, lint, tests and build on `backend/` and `frontend/`, then the browser tests on the production image. After a merge, by hand or not, `main` goes through the same checks before its image is published, then it waits until the site answers with the new version, and fails otherwise.

A pull request to `main` is squash-merged on its own once these checks pass, unless it:

- is a draft or comes from a fork
- touches stored data, authentication, secrets, API middlewares, route guards, `.github/` or the configuration of the checks
- adds a dependency, or updates one to a new major version

Those wait for a review. The exact rules are in `.github/scripts/needs-review.mjs`, and the reason is in the summary of the "Auto-merge" run.
To hold back a safe pull request, open it as a draft: marking it ready runs the checks again, then merges it.
