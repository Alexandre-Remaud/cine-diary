import { deflateRawSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseCsv } from '../csv'
import { toEntries } from '../entries'
import { getLetterboxdFile, parseLetterboxd } from '../letterboxd'
import { createTitle } from '../titles'
import { parseTrakt } from '../trakt'
import { isZip, readZip } from '../zip'

const noon = (day: string) => new Date(`${day}T12:00`).toISOString()

// An archive as the sites make them: the content, then the table of contents
const createZip = (files: Record<string, string>) => {
  const contents: Buffer[] = []
  const table: Buffer[] = []
  let offset = 0
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(text)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(name.length, 26)
    local.writeUInt16LE(4, 28)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(8, 10)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt32LE(offset, 42)
    table.push(central, Buffer.from(name))
    contents.push(local, Buffer.from(name), Buffer.alloc(4), data)
    offset += 34 + name.length + data.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(Object.keys(files).length, 10)
  end.writeUInt32LE(offset, 16)
  return new Uint8Array(Buffer.concat([...contents, ...table, end])).buffer
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-15T12:00:00.000Z') })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('readZip', () => {
  it('reads the files of an archive', async () => {
    const zip = createZip({ 'watched.csv': 'Name\nAmélie', 'lists/a.csv': 'b' })
    expect(isZip(zip)).toBe(true)
    const entries = readZip(zip)
    expect(entries.map(({ path }) => path)).toEqual(['watched.csv', 'lists/a.csv'])
    expect(await entries[0]!.text()).toBe('Name\nAmélie')
  })

  it('refuses an archive cut short', () => {
    const zip = createZip({ 'watched.csv': 'Name' })
    expect(() => readZip(zip.slice(0, -10))).toThrow()
  })
})

describe('parseCsv', () => {
  it('reads quotes, commas and line breaks', () => {
    const text = '\uFEFFName,Review\r\n"Me, Myself","Un ""bon""\r\nfilm"\r\n\r\nUp,\r\n'
    expect(parseCsv(text)).toEqual([
      { Name: 'Me, Myself', Review: 'Un "bon"\nfilm' },
      { Name: 'Up', Review: '' },
    ])
  })
})

describe('parseLetterboxd', () => {
  const WATCHED = 'Date,Name,Year,Letterboxd URI\n'
  const DIARY = 'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n'

  it('only takes the files at the root', () => {
    expect(getLetterboxdFile('diary.csv')).toBe('diary')
    expect(getLetterboxdFile('letterboxd-alex-2026/diary.csv')).toBe('diary')
    expect(getLetterboxdFile('deleted/diary.csv')).toBeUndefined()
    expect(getLetterboxdFile('likes/films.csv')).toBeUndefined()
    expect(getLetterboxdFile('profile.csv')).toBeUndefined()
  })

  it('gathers what each file says about a movie', () => {
    const titles = parseLetterboxd({
      watched: `${WATCHED}2024-01-09,Alien,1979,https://boxd.it/a\n2024-01-10,Heat,1995,u\n`,
      ratings: 'Date,Name,Year,Letterboxd URI,Rating\n2025-01-01,Alien,1979,u,4.5\n',
      diary: `${DIARY}2025-02-01,Alien,1979,u,3,,,2025-01-31\n2024-01-09,Alien,1979,u,5,,,2024-01-08\n`,
      reviews:
        'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Review,Tags,Watched Date\n' +
        '2025-02-01,Alien,1979,u,3,,"Un <i>grand</i> film &amp; plus",,2025-01-31\n',
      watchlist: `${WATCHED}2026-01-01,Up,2009,u\n`,
    })
    expect(titles).toMatchObject([
      {
        title: 'Alien',
        year: 1979,
        // The one of ratings.csv, not of the last viewing
        rating: 9,
        comment: 'Un grand film & plus',
        viewings: [noon('2024-01-08'), noon('2025-01-31')],
      },
      // Marked as watched only: the date is the one of the click
      { title: 'Heat', viewings: [null], rating: null },
      { title: 'Up', viewings: [], listedAt: noon('2026-01-01') },
    ])
  })

  it('knows that a first viewing is missing', () => {
    const [title] = parseLetterboxd({
      diary: `${DIARY}2024-01-09,Alien,1979,u,,Yes,,2024-01-08\n`,
    })
    expect(title!.viewings).toEqual([noon('2024-01-08'), null])
  })
})

const show = { title: 'Lost', year: 2004, ids: { trakt: 1, tmdb: 4607 } }
const movie = { title: 'Alien', year: 1979, ids: { trakt: 1, tmdb: 348 } }
const watch = (season: number, number: number, watched_at = '2026-05-01T20:00:00.000Z') => ({
  type: 'episode',
  watched_at,
  action: 'watch',
  episode: { season, number },
  show,
})
const trakt = (items: object[], path = 'watched-history-1.json') =>
  parseTrakt([{ path, text: JSON.stringify(items) }])

describe('parseTrakt', () => {
  it('reads the history, the ratings and the watchlist', () => {
    const titles = parseTrakt(
      [
        [
          'watched-history-1.json',
          [{ type: 'movie', watched_at: '2025-01-01T20:00:00.000Z', movie }],
        ],
        [
          'watched-history-2.json',
          [{ type: 'movie', watched_at: '1970-01-01T00:00:00.000Z', movie }],
        ],
        ['ratings-movies.json', [{ type: 'movie', rated_at: '2025-01-01', rating: 7, movie }]],
        [
          'ratings-episodes.json',
          [{ ...watch(1, 1), watched_at: undefined, rated_at: 'x', rating: 9 }],
        ],
        ['lists-watchlist.json', [{ type: 'show', listed_at: '2025-01-01T20:00:00.000Z', show }]],
        [
          'lists-favorites.json',
          [{ type: 'movie', listed_at: '2025-01-01', movie: { title: 'No' } }],
        ],
        ['user-profile.json', { username: 'alex' }],
      ].map(([path, items]) => ({ path: path as string, text: JSON.stringify(items) })),
    )
    expect(titles).toMatchObject([
      { title: 'Alien', tmdbId: 348, rating: 7, viewings: ['2025-01-01T20:00:00.000Z', null] },
      { title: 'Lost', mediaType: 'tv', rating: null, listedAt: '2025-01-01T20:00:00.000Z' },
    ])
  })

  it('ignores a file that is not JSON', () => {
    expect(parseTrakt([{ path: 'a.json', text: '<html>' }])).toEqual([])
  })
})

describe('toEntries', () => {
  const season = (seasonNumber: number, episodeCount = 2, aired = true) => ({
    seasonNumber,
    episodeCount,
    aired,
    posterPath: `/s${seasonNumber}.jpg`,
  })
  const match = {
    mediaType: 'tv' as const,
    tmdbId: 4607,
    title: 'Lost : Les Disparus',
    posterPath: '/lost.jpg',
    seasons: [season(0), season(1), season(2), season(3, 2, false)],
  }
  const convert = (items: object[]) => {
    const [title] = trakt(items)
    return toEntries([{ title: title!, match }])
  }
  const rate = (rating: number, number?: number) => ({
    type: number === undefined ? 'show' : 'season',
    rated_at: '2026-01-01',
    rating,
    show,
    ...(number !== undefined && { season: { number } }),
  })

  it('adds the complete seasons, then the last episode', () => {
    const { batch, leftOut } = convert([
      watch(1, 1, '2026-01-01T20:00:00.000Z'),
      watch(1, 2, '2026-01-02T20:00:00.000Z'),
      watch(2, 1),
      rate(8, 1),
    ])
    expect(batch.diary).toMatchObject([
      {
        title: 'Lost : Les Disparus',
        seasonNumber: 1,
        posterPath: '/s1.jpg',
        rating: 8,
        firstWatchedAt: '2026-01-01T20:00:00.000Z',
        lastWatchedAt: '2026-01-02T20:00:00.000Z',
      },
    ])
    expect(batch.progress).toMatchObject([
      {
        seasonNumber: 2,
        episodeNumber: 1,
        abandoned: false,
        updatedAt: '2026-05-01T20:00:00.000Z',
      },
    ])
    expect(leftOut).toEqual([])
  })

  it('adds a show watched up to now whole, and keeps its end for the next season', () => {
    const episodes = [watch(1, 1), watch(1, 2), watch(2, 1), watch(2, 2)]
    const { batch } = convert([...episodes, rate(9), rate(6, 2)])
    expect(batch.diary).toMatchObject([
      { seasonNumber: null, rating: 9, posterPath: '/lost.jpg' },
      { seasonNumber: 2, rating: 6 },
    ])
    expect(batch.progress).toMatchObject([{ seasonNumber: 2, episodeNumber: 2, abandoned: false }])
  })

  it('does not follow a show finished long ago, and abandons one left long ago', () => {
    const old = '2020-01-01T20:00:00.000Z'
    const episodes = [watch(1, 1, old), watch(1, 2, old), watch(2, 1, old)]
    expect(convert([...episodes, watch(2, 2, old)]).batch.progress).toEqual([])
    expect(convert(episodes).batch.progress).toMatchObject([{ abandoned: true, updatedAt: old }])
  })

  it('says what it leaves out', () => {
    const { batch, leftOut } = convert([watch(1, 1), rate(9)])
    expect(batch.diary).toEqual([])
    expect(leftOut).toEqual([{ title: 'Lost', year: 2004, reason: 'rating' }])
    expect(convert([watch(0, 1)]).leftOut).toMatchObject([{ reason: 'specials' }])
    const title = createTitle({ mediaType: 'movie', tmdbId: null, title: 'X', year: null })
    expect(toEntries([{ title, match: null }]).leftOut).toMatchObject([{ reason: 'unknown' }])
  })

  it('counts a show or a season only rated as watched, without a date', () => {
    expect(convert([rate(9)]).batch).toMatchObject({
      diary: [{ seasonNumber: null, rating: 9, lastWatchedAt: null }],
      progress: [],
    })
    expect(convert([rate(9, 1)]).batch.diary).toMatchObject([{ seasonNumber: 1, rating: 9 }])
  })

  it('does not tell a first viewing that is unknown', () => {
    const title = createTitle({ mediaType: 'movie', tmdbId: 1, title: 'X', year: null })
    title.viewings = [null, noon('2024-01-08')]
    title.listedAt = noon('2024-01-01')
    const { batch } = toEntries([{ title, match: { ...match, mediaType: 'movie', seasons: [] } }])
    expect(batch.diary).toMatchObject([{ firstWatchedAt: null, lastWatchedAt: noon('2024-01-08') }])
    expect(batch.watchlist).toMatchObject([{ addedAt: noon('2024-01-01') }])
  })
})
