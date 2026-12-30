import { describe, expect, it } from 'vitest'
import { COUNTRIES, ORIGIN_GROUPS, searchCountries } from '../origins'

const search = (text: string) => searchCountries(text).map(({ name }) => name)

describe('origins', () => {
  it.each([
    ['etats unis', 'États-Unis'],
    ['  CORÉE du s', 'Corée du Sud'],
    ['cote d ivoire', 'Côte d’Ivoire'],
    ['usa', 'États-Unis'],
    ['angleterre', 'Royaume-Uni'],
    ['uni', 'Royaume-Uni'],
  ])('finds a country without its accents, or by another name: %s', (text, name) => {
    expect(search(text)).toContain(name)
  })

  it('lists first the countries that start with the text', () => {
    expect(search('gui')[0]).toMatch(/^Gui/)
    expect(search('zzz')).toEqual([])
  })

  it('knows every country of the groups, once', () => {
    const codes = COUNTRIES.map(({ code }) => code)
    expect(new Set(codes).size).toBe(codes.length)
    for (const { countries } of ORIGIN_GROUPS) {
      expect(codes).toEqual(expect.arrayContaining(countries))
    }
  })
})
