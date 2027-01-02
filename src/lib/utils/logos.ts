interface SortableLogo {
  in_use: boolean
  feed?: string | null
  isMainFeed?: boolean
  format: string | null
  width: number
  height: number
}

const FORMAT_RANK: Record<string, number> = { SVG: 2, PNG: 1, APNG: 1, WebP: 1, AVIF: 1 }

const distanceFromIdealSize = (logo: SortableLogo) =>
  Math.abs(512 - logo.width) + Math.abs(512 - logo.height)

// SVG scales without quality loss, so the largest one wins instead of the closest to 512px
function compareSize(a: SortableLogo, b: SortableLogo): number {
  if (a.format === 'SVG' && b.format === 'SVG') return b.width * b.height - a.width * a.height

  return distanceFromIdealSize(a) - distanceFromIdealSize(b)
}

// channel logos go first, then logos of the main feed, then the rest
function feedRank(logo: SortableLogo): number {
  if (!logo.feed) return 2

  return logo.isMainFeed ? 1 : 0
}

export function sortLogos<T extends SortableLogo>(logos: T[]): T[] {
  return [...logos].sort(
    (a, b) =>
      Number(b.in_use) - Number(a.in_use) ||
      feedRank(b) - feedRank(a) ||
      (FORMAT_RANK[b.format ?? ''] ?? 0) - (FORMAT_RANK[a.format ?? ''] ?? 0) ||
      compareSize(a, b)
  )
}

// many IPTV players can't render SVG, so it's only used when there is nothing else.
// An unused logo never wins over one that is in use, even if that one is SVG
export function findStreamLogo<T extends SortableLogo>(logos: T[]): T | null {
  const sorted = sortLogos(logos)
  const supported = sorted.find(logo => logo.format !== 'SVG' && logo.in_use === sorted[0].in_use)

  return supported ?? sorted[0] ?? null
}
