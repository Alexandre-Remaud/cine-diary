import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import type { AxiosError } from 'axios'
import type { TmdbEpisode, TmdbTvSeason, TmdbMedia, TmdbMediaDetail } from '@shared/types/tmdb.d.ts'
import type { TmdbRails, RailConfig } from '@/types/Tmdb.ts'
import { useOriginStore } from '@/stores/originStore'
import {
  TrendingUp,
  Star,
  Clock,
  Calendar,
  CalendarDays,
  Popcorn,
  Flame,
  Sparkles,
} from '@lucide/vue'

type RailName = Exclude<keyof TmdbRails, 'recommendations'>

const RAIL_PATHS: Record<RailName, string> = {
  trendingMovies: '/tmdb/movie/trending',
  topRatedMovies: '/tmdb/movie/top-rated',
  upcomingMovies: '/tmdb/movie/upcoming',
  nowPlayingMovies: '/tmdb/movie/now-playing',
  trendingTv: '/tmdb/tv/trending',
  airingTodayTv: '/tmdb/tv/airing-today',
  onTheAirTv: '/tmdb/tv/on-the-air',
  popularTv: '/tmdb/tv/popular',
  topRatedTv: '/tmdb/tv/top-rated',
}

// The home page shows some of the same rails, without the origin: an older answer must not mix in
let latestRailsRequest = 0

// Only the latest detail page counts: a slower, older answer must not replace it
let latestDetailRequest = 0

// The titles already seen, so that the back button finds the page whole, at the same scroll
const DETAIL_TTL_MS = 60 * 60 * 1000
const seenDetails = new Map<
  string,
  { media: TmdbMediaDetail; recommendations: TmdbMedia[]; expiresAt: number }
>()

export const useTmdbStore = defineStore('tmdb', {
  state: () => ({
    rails: {
      trendingMovies: [],
      topRatedMovies: [],
      upcomingMovies: [],
      nowPlayingMovies: [],
      trendingTv: [],
      airingTodayTv: [],
      onTheAirTv: [],
      popularTv: [],
      topRatedTv: [],
      recommendations: [],
    } as TmdbRails,
    // The origin of the titles in the rails, empty for everywhere
    railsOrigin: '',
    loading: false,
    error: null as string | null,
    currentMedia: null as TmdbMediaDetail | null,
    loadingDetail: false,
  }),

  actions: {
    async _loadRails(names: RailName[], origin: string, failure: string) {
      const request = ++latestRailsRequest
      if (origin !== this.railsOrigin) {
        for (const name of Object.keys(RAIL_PATHS) as RailName[]) this.rails[name] = []
        this.railsOrigin = origin
      }
      this.loading = true
      this.error = null
      try {
        await Promise.all(
          names.map(async (name) => {
            const path = RAIL_PATHS[name]
            const { data } = await api.get(origin ? `${path}?origin=${origin}` : path)
            if (request === latestRailsRequest) this.rails[name] = data
          }),
        )
      } catch (err) {
        if (request !== latestRailsRequest) return
        const error = err as AxiosError<{ message?: string }>
        this.error = error.response?.data?.message || failure
      } finally {
        if (request === latestRailsRequest) this.loading = false
      }
    },

    loadHomeRails() {
      return this._loadRails(
        ['trendingMovies', 'trendingTv', 'topRatedMovies', 'upcomingMovies'],
        '',
        'Erreur lors du chargement de l’accueil',
      )
    },

    loadMovieRails() {
      return this._loadRails(
        ['trendingMovies', 'topRatedMovies', 'upcomingMovies', 'nowPlayingMovies'],
        useOriginStore().param,
        'Erreur lors du chargement des films',
      )
    },

    loadTvShowRails() {
      const origin = useOriginStore().param
      return this._loadRails(
        [
          // With an origin, they would be the same as the popular ones
          ...(origin ? [] : (['trendingTv'] as const)),
          'topRatedTv',
          'airingTodayTv',
          'onTheAirTv',
          'popularTv',
        ],
        origin,
        'Erreur lors du chargement des séries',
      )
    },

    async loadMediaDetail(id: number, type: 'movie' | 'tv') {
      const request = ++latestDetailRequest
      const key = `${type}-${id}`
      const known = seenDetails.get(key)
      const seen = known && known.expiresAt > Date.now() ? known : null
      this.currentMedia = seen?.media ?? null
      this.rails.recommendations = seen?.recommendations ?? []
      this.loadingDetail = !seen
      this.error = null
      if (seen) return
      try {
        const [detailRes, recommendationsRes] = await Promise.all([
          api.get<TmdbMediaDetail>(`/tmdb/${type}/${id}`),
          // The page is worth showing without them
          api.get<TmdbMedia[]>(`/tmdb/${type}/${id}/recommendations`).catch(() => null),
        ])
        const media = detailRes.data
        if (recommendationsRes) {
          const recommendations = recommendationsRes.data
          seenDetails.set(key, { media, recommendations, expiresAt: Date.now() + DETAIL_TTL_MS })
        }
        if (request !== latestDetailRequest) return
        this.currentMedia = media
        this.rails.recommendations = recommendationsRes?.data ?? []
      } catch (err) {
        if (request !== latestDetailRequest) return
        const error = err as AxiosError<{ message?: string }>
        this.error = error.response?.data?.message || 'Erreur lors du chargement de la fiche'
      } finally {
        if (request === latestDetailRequest) this.loadingDetail = false
      }
    },

    async fetchEpisodes(showId: number, seasonNumber: number): Promise<TmdbEpisode[]> {
      const res = await api.get<TmdbTvSeason>(`/tmdb/tv/${showId}/season/${seasonNumber}`)
      return res.data.episodes ?? []
    },
  },

  getters: {
    homeRails(): RailConfig[] {
      return [
        { title: 'Films tendances', items: this.rails.trendingMovies, icon: TrendingUp },
        { title: 'Séries tendances', items: this.rails.trendingTv, icon: TrendingUp },
        { title: 'Films les mieux notés', items: this.rails.topRatedMovies, icon: Star },
        { title: 'Films à venir', items: this.rails.upcomingMovies, icon: Calendar },
      ]
    },

    movieRails(): RailConfig[] {
      return [
        {
          // The trends of TMDB cannot be filtered by origin
          title: this.railsOrigin ? 'Films populaires' : 'Films tendances',
          items: this.rails.trendingMovies,
          icon: this.railsOrigin ? Flame : TrendingUp,
        },
        { title: 'Films les mieux notés', items: this.rails.topRatedMovies, icon: Star },
        { title: 'Films à venir', items: this.rails.upcomingMovies, icon: Clock },
        { title: 'Films au cinéma', items: this.rails.nowPlayingMovies, icon: Popcorn },
      ]
    },

    tvShowRails(): RailConfig[] {
      return [
        ...(this.railsOrigin
          ? []
          : [{ title: 'Séries tendances', items: this.rails.trendingTv, icon: TrendingUp }]),
        { title: 'Séries les mieux notées', items: this.rails.topRatedTv, icon: Star },
        { title: 'Diffusées aujourd’hui', items: this.rails.airingTodayTv, icon: Calendar },
        { title: 'Diffusées cette semaine', items: this.rails.onTheAirTv, icon: CalendarDays },
        { title: 'Séries populaires', items: this.rails.popularTv, icon: Flame },
      ]
    },

    recommendationsRail(): RailConfig[] {
      return this.rails.recommendations.length > 0
        ? [{ title: 'Recommandations', items: this.rails.recommendations, icon: Sparkles }]
        : []
    },
  },
})
