import { describe, expect, it } from 'vitest'
import { formatDuration } from '../date'

describe('formatDuration', () => {
  it.each([
    [45, '45 min'],
    [60, '1 h'],
    [125, '2 h 05'],
    [148, '2 h 28'],
  ])('writes %i minutes as %s', (minutes, expected) => {
    expect(formatDuration(minutes).replace(/\u00a0/g, ' ')).toBe(expected)
  })
})
