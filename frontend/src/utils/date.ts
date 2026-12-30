export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', { dateStyle: 'long' })
}

// Without a time, the date of TMDB would be read as UTC and could show the day before
export function formatAirDate(date: string): string {
  return formatDate(`${date}T00:00`)
}

export function formatMonth(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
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
