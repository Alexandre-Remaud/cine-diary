// Each line as an object, by the names of the first one. A quoted value can hold commas, doubled
// quotes and line breaks, as the reviews do.
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[]]
  let value = ''
  let quoted = false
  const endValue = () => {
    rows[rows.length - 1]!.push(value)
    value = ''
  }

  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  for (let i = 0; i < source.length; i++) {
    const char = source[i]!
    if (quoted) {
      if (char !== '"') value += char
      else if (source[i + 1] === '"') value += source[++i]
      else quoted = false
    } else if (char === '"') quoted = true
    else if (char === ',') endValue()
    else if (char === '\n') {
      endValue()
      rows.push([])
    } else value += char
  }
  endValue()

  const [header = [], ...lines] = rows
  return lines
    .filter((line) => line.some(Boolean))
    .map((line) => Object.fromEntries(header.map((name, i) => [name.trim(), line[i] ?? ''])))
}
