export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', { dateStyle: 'long' })
}

// Without a time, the date of TMDB would be read as UTC and could show the day before
export function formatAirDate(date: string): string {
  return formatDate(`${date}T00:00`)
}

// The day of a recent visit reads « aujourd’hui », « hier » or « il y a 5 jours »
export function formatDaysAgo(isoDate: string): string {
  const midnight = (date: Date) => new Date(date).setHours(0, 0, 0, 0)
  // Rounded, as a day may last 23 or 25 hours
  const days = Math.round((midnight(new Date()) - midnight(new Date(isoDate))) / 86_400_000)
  if (days > 30) return `le ${formatDate(isoDate)}`
  return new Intl.RelativeTimeFormat('fr', { numeric: 'auto' }).format(-days, 'day')
}

export function formatMonth(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

// 148 minutes read « 2 h 28 »
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}\u00a0min`
  const rest = minutes % 60
  const hours = `${Math.floor(minutes / 60)}\u00a0h`
  return rest ? `${hours}\u00a0${String(rest).padStart(2, '0')}` : hours
}

// The local day, in the YYYY-MM-DD format of a date field
export function toDay(isoDate: string): string {
  const date = new Date(isoDate)
  const pad = (n: number, length = 2) => String(n).padStart(length, '0')
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Noon stays on the same day in the neighbouring time zones, but may still be ahead today
export function fromDay(day: string): string {
  const now = new Date().toISOString()
  return day === toDay(now) ? now : new Date(`${day}T12:00`).toISOString()
}
