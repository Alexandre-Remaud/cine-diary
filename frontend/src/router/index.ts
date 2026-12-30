import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { getLoginRoute } from '@/utils/loginRedirect'
import type { MediaDetailRoute } from '@shared/types/router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { guest: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/RegisterView.vue'),
    meta: { guest: true },
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/ProfileView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/journal',
    name: 'Diary',
    component: () => import('@/views/DiaryView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/journal/bilan',
    name: 'DiaryStats',
    component: () => import('@/views/DiaryStatsView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/a-voir',
    name: 'Watchlist',
    component: () => import('@/views/WatchlistView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/:catchAll(.*)',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/ForbiddenView.vue'),
  },
  {
    path: '/:type(movie|tv)/:id(\\d+)',
    name: 'MediaDetail',
    component: () => import('@/views/MediaView.vue'),
    meta: { requiresAuth: true },
    props: (route: MediaDetailRoute) => ({
      id: Number(route.params.id),
      type: route.params.type,
    }),
  },
  {
    path: '/personne/:id(\\d+)',
    name: 'Person',
    component: () => import('@/views/PersonView.vue'),
    meta: { requiresAuth: true },
    props: (route: RouteLocationNormalized) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/movies',
    name: 'Movies',
    component: () => import('@/views/MoviesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/tvshow',
    name: 'TvShow',
    component: () => import('@/views/TvShowView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/recherche',
    name: 'Search',
    component: () => import('@/views/SearchView.vue'),
    meta: { requiresAuth: true },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: (to, from, savedPosition) => savedPosition ?? { left: 0, top: 0 },
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  await authStore.initAuth()
  const isAuthenticated = authStore.isAuthenticated
  if (to.meta.guest && isAuthenticated) return next({ name: 'Home' })
  if (to.meta.requiresAuth && !isAuthenticated) return next(getLoginRoute(to.fullPath))
  return next()
})

export default router
