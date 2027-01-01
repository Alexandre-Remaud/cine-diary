// Answers to the API in place of TMDB, with a movie and a show, during the browser tests
import { createServer } from 'node:http'

const common = {
  overview: 'Un résumé.',
  poster_path: null,
  backdrop_path: null,
  vote_average: 8,
  vote_count: 1000,
  popularity: 100,
  genre_ids: [18],
}
const movie = {
  ...common,
  id: 1,
  title: 'Le Film',
  original_title: 'Le Film',
  release_date: '2020-01-01',
  adult: false,
}
// Only found by an import
const importedMovie = { ...movie, id: 3, title: 'Un Autre Film', original_title: 'Another Movie' }
const show = {
  ...common,
  id: 2,
  name: 'La Série',
  original_name: 'La Série',
  first_air_date: '2020-01-01',
}
const season = {
  id: 20,
  season_number: 1,
  name: 'Saison 1',
  overview: '',
  air_date: '2020-01-01',
  episode_count: 3,
  poster_path: null,
}
const episodes = [1, 2, 3].map((number) => ({
  id: 200 + number,
  name: `Titre ${number}`,
  episode_number: number,
  air_date: '2020-01-01',
  overview: '',
  still_path: null,
}))

const page = (...results) => ({ results, page: 1, total_pages: 1 })

const getAnswer = (path) => {
  if (path === '/search/multi')
    return page({ ...movie, media_type: 'movie' }, { ...show, media_type: 'tv' })
  if (path === '/movie/1') return { ...movie, runtime: 120, genres: [{ id: 18, name: 'Drame' }] }
  if (path === '/search/movie') return page(movie, importedMovie)
  if (path === '/movie/3') return importedMovie
  if (path === '/tv/2')
    return { ...show, number_of_seasons: 1, number_of_episodes: 3, seasons: [season] }
  if (path === '/tv/2/season/1') return { ...season, episodes }
  // The lists of the home page, and the recommendations
  if (path.startsWith('/tv/') || path.includes('/tv')) return page(show)
  return page(movie)
}

createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(getAnswer(pathname)))
}).listen(process.env.PORT)
