import type { LocationQuery } from 'vue-router'

export const getLoginRoute = (redirect: string) => ({ name: 'Login', query: { redirect } })

// The page asked for before the login. Anyone can write the query, so only a path of the app is kept.
export const getRedirect = ({ redirect }: LocationQuery) =>
  typeof redirect === 'string' && /^\/(?![/\\])/.test(redirect) ? redirect : null
