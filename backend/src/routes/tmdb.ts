import express from 'express'
import authMiddleware from '@middlewares/authMiddleware'
import { tmdbRateLimiter } from '@middlewares/rateLimiters'
import {
  getTrendingMoviesController,
  getTrendingTvController,
  getTopRatedMoviesController,
  getUpcomingMoviesController,
  getNowPlayingMoviesController,
  getPopularTvController,
  getTopRatedTvController,
  getAiringTodayTvController,
  getOnTheAirTvController,
  getDetailsController,
  getRecommendationsController,
  getSeasonDetailsController,
  searchController,
  getPersonController,
  discoverController,
} from '@controllers/tmdbController'

const router = express.Router()

router.use(tmdbRateLimiter, authMiddleware)

// movies
router.get('/movie/trending', getTrendingMoviesController)
router.get('/movie/now-playing', getNowPlayingMoviesController)
router.get('/movie/top-rated', getTopRatedMoviesController)
router.get('/movie/upcoming', getUpcomingMoviesController)

// tv shows
router.get('/tv/trending', getTrendingTvController)
router.get('/tv/popular', getPopularTvController)
router.get('/tv/top-rated', getTopRatedTvController)
router.get('/tv/airing-today', getAiringTodayTvController)
router.get('/tv/on-the-air', getOnTheAirTvController)
router.get('/tv/:id/season/:seasonNumber', getSeasonDetailsController)

// shared
router.get('/search', searchController)
router.get('/person/:id', getPersonController)
// Before '/:type/:id', which would take it for a title
router.get('/discover/:type', discoverController)
router.get('/:type/:id', getDetailsController)
router.get('/:type/:id/recommendations', getRecommendationsController)

export default router
