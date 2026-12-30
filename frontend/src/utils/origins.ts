export interface OriginGroup {
  value: string
  name: string
  hint: string
  countries: string[]
}

// Turkey and Russia are left out of Europe on purpose
export const ORIGIN_GROUPS: OriginGroup[] = [
  {
    value: 'anglophone',
    name: 'Anglophone',
    hint: 'États-Unis, Royaume-Uni, Canada…',
    countries: ['US', 'GB', 'IE', 'CA', 'AU', 'NZ'],
  },
  {
    value: 'europe',
    name: 'Europe',
    hint: 'France, Royaume-Uni, Espagne, Allemagne…',
    countries: (
      'FR BE CH LU DE AT NL ES PT IT GB IE DK SE NO FI IS PL CZ SK HU RO BG GR CY MT ' +
      'HR SI RS BA ME MK AL EE LV LT UA'
    ).split(' '),
  },
  {
    value: 'asia',
    name: 'Asie',
    hint: 'Japon, Corée du Sud, Chine, Inde…',
    countries: 'JP KR CN HK TW IN TH ID PH VN MY SG'.split(' '),
  },
]

export interface Country {
  code: string
  name: string
}

// Offered before any search
const COMMON_CODES = ['FR', 'US', 'GB', 'KR', 'JP', 'ES', 'IT', 'DE']

const CODES = (
  'AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT ' +
  'BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ' +
  'EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GH GI GL GM GN GP GQ GR GT GU GW GY HK HN ' +
  'HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI ' +
  'LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
  'NA NC NE NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PR PS PT PW PY QA RE RO RS ' +
  'RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SY SZ TC TD TG TH TJ TK TL TM ' +
  'TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW SU XC XG YU'
).split(' ')

// Where the name given by the browser is too formal, or missing for a former country
const SPECIAL_NAMES: Record<string, string> = {
  HK: 'Hong Kong',
  MM: 'Birmanie',
  MO: 'Macao',
  SU: 'Union soviétique',
  VA: 'Vatican',
  VN: 'Vietnam',
  XC: 'Tchécoslovaquie',
  XG: 'Allemagne de l’Est',
  YU: 'Yougoslavie',
}

// Other words that find a country
const ALIASES: Record<string, string> = {
  CZ: 'République tchèque',
  GB: 'UK Angleterre Écosse Grande-Bretagne',
  NL: 'Hollande',
  SU: 'URSS',
  US: 'USA Amérique',
  XG: 'RDA',
}

const frenchNames = new Intl.DisplayNames('fr', { type: 'region' })

export const COUNTRIES: Country[] = CODES.map((code) => ({
  code,
  name: SPECIAL_NAMES[code] ?? frenchNames.of(code) ?? code,
})).sort((a, b) => a.name.localeCompare(b.name, 'fr'))

const findCountry = (code: string) => COUNTRIES.find((country) => country.code === code)

export const COMMON_COUNTRIES = COMMON_CODES.map((code) => findCountry(code)!)

const findGroup = (value: string) => ORIGIN_GROUPS.find((group) => group.value === value)

export const isOrigin = (value: string): boolean => !!(findGroup(value) ?? findCountry(value))

export const getOriginName = (value: string): string =>
  (findGroup(value) ?? findCountry(value))?.name ?? value

// The countries of a choice of groups and countries, sorted, each of them once
export const getCountryCodes = (origins: string[]): string[] =>
  [...new Set(origins.flatMap((origin) => findGroup(origin)?.countries ?? origin))].sort()

// The last choice wins: a country narrows the groups it is in, a group takes its countries in
export function toggleOrigin(origins: string[], origin: string): string[] {
  if (origins.includes(origin)) return origins.filter((other) => other !== origin)
  const overlaps =
    findGroup(origin)?.countries ??
    ORIGIN_GROUPS.filter(({ countries }) => countries.includes(origin)).map(({ value }) => value)
  return [...origins.filter((other) => !overlaps.includes(other)), origin]
}

// Without accents nor punctuation: "etats unis" finds « États-Unis »
const simplify = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim()

const SEARCHED_WORDS = new Map(
  COUNTRIES.map(({ code, name }) => [code, ` ${simplify(name)} ${simplify(ALIASES[code] ?? '')}`]),
)

// The countries with a word that starts like the text, those that start with it first
export function searchCountries(text: string): Country[] {
  const wanted = ` ${simplify(text)}`
  const found = COUNTRIES.filter(({ code }) => SEARCHED_WORDS.get(code)!.includes(wanted))
  const isFirst = ({ code }: Country) => SEARCHED_WORDS.get(code)!.startsWith(wanted)
  return [...found.filter(isFirst), ...found.filter((country) => !isFirst(country))]
}
