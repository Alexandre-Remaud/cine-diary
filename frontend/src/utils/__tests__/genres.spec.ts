import { expect, it } from 'vitest'
import { GENRES, getGenreName } from '../genres'

it('names the genres of the titles like those of the menu', () => {
  expect(getGenreName('War & Politics')).toBe('Guerre et politique')
  expect(getGenreName('Drame')).toBe('Drame')
  for (const { name } of GENRES.tv) expect(getGenreName(name)).toBe(name)
})

it.each(['movie', 'tv'] as const)('lists the genres in order (%s)', (type) => {
  const names = GENRES[type].map(({ name }) => name)
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'fr')))
})
