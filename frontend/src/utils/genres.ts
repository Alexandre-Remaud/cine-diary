// The genres of TMDB, written here as they hardly ever change: no request needed to list them
export interface Genre {
  id: number
  name: string
}

// The French answers of TMDB keep some genres of shows in English, or with English capitals
const FRENCH_NAMES: Record<string, string> = {
  'Action & Adventure': 'Action et aventure',
  Kids: 'Jeunesse',
  News: 'Actualités',
  Reality: 'Télé-réalité',
  'Science-Fiction': 'Science-fiction',
  'Science-Fiction & Fantastique': 'Science-fiction et fantastique',
  Soap: 'Feuilleton',
  Talk: 'Talk-show',
  'War & Politics': 'Guerre et politique',
}
export const getGenreName = (name: string) => FRENCH_NAMES[name] ?? name

export const GENRES: Record<'movie' | 'tv', Genre[]> = {
  movie: [
    { id: 28, name: 'Action' },
    { id: 16, name: 'Animation' },
    { id: 12, name: 'Aventure' },
    { id: 35, name: 'Comédie' },
    { id: 80, name: 'Crime' },
    { id: 99, name: 'Documentaire' },
    { id: 18, name: 'Drame' },
    { id: 10751, name: 'Familial' },
    { id: 14, name: 'Fantastique' },
    { id: 10752, name: 'Guerre' },
    { id: 36, name: 'Histoire' },
    { id: 27, name: 'Horreur' },
    { id: 10402, name: 'Musique' },
    { id: 9648, name: 'Mystère' },
    { id: 10749, name: 'Romance' },
    { id: 878, name: 'Science-fiction' },
    { id: 10770, name: 'Téléfilm' },
    { id: 53, name: 'Thriller' },
    { id: 37, name: 'Western' },
  ],
  tv: [
    { id: 10759, name: 'Action et aventure' },
    { id: 10763, name: 'Actualités' },
    { id: 16, name: 'Animation' },
    { id: 35, name: 'Comédie' },
    { id: 80, name: 'Crime' },
    { id: 99, name: 'Documentaire' },
    { id: 18, name: 'Drame' },
    { id: 10751, name: 'Familial' },
    { id: 10766, name: 'Feuilleton' },
    { id: 10768, name: 'Guerre et politique' },
    { id: 10762, name: 'Jeunesse' },
    { id: 9648, name: 'Mystère' },
    // Not a genre of TMDB for shows: the API looks for the keyword instead
    { id: 10749, name: 'Romance' },
    { id: 10765, name: 'Science-fiction et fantastique' },
    { id: 10767, name: 'Talk-show' },
    { id: 10764, name: 'Télé-réalité' },
    { id: 37, name: 'Western' },
  ],
}
