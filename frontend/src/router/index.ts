import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { setPageTitle } from '@/composables/usePageTitle'
import { getLoginRoute } from '@/utils/loginRedirect'
import type { MediaDetailRoute } from '@shared/types/router'

declare module 'vue-router' {
  interface RouteMeta {
    // Left out when the page sets it itself, or for the home page
    title?: string
    // The API refuses the others too
    requiresAdmin?: boolean
  }
}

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
    meta: { title: 'Se connecter', guest: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/RegisterView.vue'),
    meta: { title: 'Créer un compte', guest: true },
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import('@/views/ForgotPasswordView.vue'),
    meta: { title: 'Mot de passe oublié' },
  },
  {
    path: '/donnees-personnelles',
    name: 'Privacy',
    component: () => import('@/views/PrivacyView.vue'),
    meta: { title: 'Données personnelles' },
  },
  {
    // Not only for guests: this device may still be logged in
    path: '/reset-password',
    name: 'ResetPassword',
    component: () => import('@/views/ResetPasswordView.vue'),
    meta: { title: 'Nouveau mot de passe' },
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/ProfileView.vue'),
    meta: { title: 'Profil', requiresAuth: true },
  },
  {
    path: '/comptes',
    name: 'Accounts',
    component: () => import('@/views/AccountsView.vue'),
    meta: { title: 'Comptes', requiresAuth: true, requiresAdmin: true },
  },
  {
    path: '/journal',
    name: 'Diary',
    component: () => import('@/views/DiaryView.vue'),
    meta: { title: 'Mon journal', requiresAuth: true },
  },
  {
    path: '/journal/bilan',
    name: 'DiaryStats',
    component: () => import('@/views/DiaryStatsView.vue'),
    meta: { title: 'Bilan', requiresAuth: true },
  },
  {
    path: '/importer',
    name: 'Import',
    component: () => import('@/views/ImportView.vue'),
    meta: { title: 'Importer', requiresAuth: true },
  },
  {
    path: '/journal/bilan/:year(\\d{4})',
    name: 'YearRecap',
    component: () => import('@/views/YearRecapView.vue'),
    meta: { requiresAuth: true },
    props: (route: RouteLocationNormalized) => ({ year: Number(route.params.year) }),
  },
  {
    // Open to guests: its author gave them the link
    path: '/bilan/:token',
    name: 'SharedRecap',
    component: () => import('@/views/SharedRecapView.vue'),
    props: true,
  },
  {
    path: '/a-voir',
    name: 'Watchlist',
    component: () => import('@/views/WatchlistView.vue'),
    meta: { title: 'À voir', requiresAuth: true },
  },
  {
    path: '/:catchAll(.*)',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { title: 'Page introuvable' },
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/ForbiddenView.vue'),
    meta: { title: 'Accès refusé' },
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
    meta: { title: 'Films', requiresAuth: true },
  },
  {
    path: '/tvshow',
    name: 'TvShow',
    component: () => import('@/views/TvShowView.vue'),
    meta: { title: 'Séries', requiresAuth: true },
  },
  {
    path: '/recherche',
    name: 'Search',
    component: () => import('@/views/SearchView.vue'),
    meta: { title: 'Recherche', requiresAuth: true },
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
  if (to.meta.requiresAdmin && !authStore.user?.isAdmin) return next({ name: 'Forbidden' })
  return next()
})

// Only for a new page: the filters of a list also change the URL
router.afterEach((to, from) => {
  if (to.path !== from.path || !from.name) setPageTitle(to.meta.title)
})

export default router
