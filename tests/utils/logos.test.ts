import { describe, test, expect } from 'vitest'
import { findStreamLogo, sortLogos } from '../../src/lib/utils/logos'

function logo(
  name: string,
  data: { feed?: string; isMainFeed?: boolean; in_use?: boolean; format?: string; size?: number }
) {
  const { feed = null, isMainFeed = false, in_use = true, format = 'PNG', size = 512 } = data

  return { name, feed, isMainFeed, in_use, format, width: size, height: size }
}

describe('logo ranking', () => {
  test('sorts by usage, then channel before feed, format and size', () => {
    const sorted = sortLogos([
      logo('unused', { in_use: false, format: 'SVG' }),
      logo('feed', { feed: 'HD', format: 'SVG' }),
      logo('jpeg', { format: 'JPEG' }),
      logo('small', { size: 64 }),
      logo('ideal', {}),
      logo('svg', { format: 'SVG' })
    ])

    expect(sorted.map(l => l.name)).toEqual(['svg', 'ideal', 'small', 'jpeg', 'feed', 'unused'])
  })

  test('puts main feed logos between channel logos and other feeds', () => {
    const sorted = sortLogos([
      logo('other', { feed: 'SD', format: 'SVG' }),
      logo('main', { feed: 'HD', isMainFeed: true }),
      logo('unused', { in_use: false }),
      logo('channel', { format: 'JPEG' })
    ])

    expect(sorted.map(l => l.name)).toEqual(['channel', 'main', 'other', 'unused'])
  })

  test('prefers the largest SVG', () => {
    const sorted = sortLogos([
      logo('ideal', { format: 'SVG' }),
      logo('large', { format: 'SVG', size: 2000 }),
      logo('small', { format: 'SVG', size: 64 })
    ])

    expect(sorted.map(l => l.name)).toEqual(['large', 'ideal', 'small'])
  })

  test('uses the same order for streams but takes SVG only as a fallback', () => {
    const svg = logo('svg', { format: 'SVG' })
    const jpeg = logo('jpeg', { format: 'JPEG' })
    const feed = logo('feed', { feed: 'HD' })
    const unused = logo('unused', { in_use: false })

    expect(findStreamLogo([svg, unused, feed, jpeg])?.name).toBe('jpeg')
    expect(findStreamLogo([svg, unused, feed])?.name).toBe('feed')
    expect(findStreamLogo([svg, unused])?.name).toBe('svg')
    expect(findStreamLogo([svg])?.name).toBe('svg')
    expect(findStreamLogo([])).toBeNull()
  })
})
