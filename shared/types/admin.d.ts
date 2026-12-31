// What the administrator sees of an account: figures and dates, never its titles nor its comments
export interface AccountActivity {
  id: number
  email: string
  nickname: string | null
  createdAt: string
  // The first visit of the last day the account was used, null when unknown
  lastSeenAt: string | null
  movies: number
  // A show counts once, however many of its seasons are in the diary
  shows: number
  // Shows being followed, without the abandoned ones
  inProgress: number
  toWatch: number
  ratings: number
}
