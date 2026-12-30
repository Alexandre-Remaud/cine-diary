export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', { dateStyle: 'long' })
}

export function formatMonth(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}
