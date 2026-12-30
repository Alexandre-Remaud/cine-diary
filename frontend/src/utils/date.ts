export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', { dateStyle: 'long' })
}
