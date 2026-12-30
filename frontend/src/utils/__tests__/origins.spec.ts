import { describe, expect, it } from 'vitest'
import {
  COUNTRIES,
  getCountryCodes,
  ORIGIN_GROUPS,
  searchCountries,
  toggleOrigin,
} from '../origins'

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

  it('combines groups and countries', () => {
    const origins = ['anglophone', 'KR', 'FR'].reduce(toggleOrigin, [] as string[])
    expect(getCountryCodes(origins).join()).toBe('AU,CA,FR,GB,IE,KR,NZ,US')
    expect(toggleOrigin(origins, 'KR')).toEqual(['anglophone', 'FR'])
  })

  it('lets the last choice win between a group and one of its countries', () => {
    expect(toggleOrigin(['europe', 'asia'], 'FR')).toEqual(['asia', 'FR'])
    expect(toggleOrigin(['asia', 'FR'], 'europe')).toEqual(['asia', 'europe'])
  })

  it('knows every country of the groups, once', () => {
    const codes = COUNTRIES.map(({ code }) => code)
    expect(new Set(codes).size).toBe(codes.length)
    for (const { countries } of ORIGIN_GROUPS) {
      expect(codes).toEqual(expect.arrayContaining(countries))
    }
  })
})
