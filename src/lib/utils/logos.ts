interface SortableLogo {
  in_use: boolean
  feed?: string | null
  format: string | null
  width: number
  height: number
}

const FORMAT_RANK: Record<string, number> = { SVG: 2, PNG: 1, APNG: 1, WebP: 1, AVIF: 1 }

const distanceFromIdealSize = (logo: SortableLogo) =>
  Math.abs(512 - logo.width) + Math.abs(512 - logo.height)

export function sortLogos<T extends SortableLogo>(logos: T[]): T[] {
  return [...logos].sort(
    (a, b) =>
      Number(b.in_use) - Number(a.in_use) ||
      Number(!b.feed) - Number(!a.feed) ||
      (FORMAT_RANK[b.format ?? ''] ?? 0) - (FORMAT_RANK[a.format ?? ''] ?? 0) ||
      distanceFromIdealSize(a) - distanceFromIdealSize(b)
  )
}

// many IPTV players can't render SVG, so it's only used when there is nothing else.
// An unused logo never wins over one that is in use, even if that one is SVG
export function findStreamLogo<T extends SortableLogo>(logos: T[]): T | null {
  const sorted = sortLogos(logos)
  const supported = sorted.find(logo => logo.format !== 'SVG' && logo.in_use === sorted[0].in_use)

  return supported ?? sorted[0] ?? null
}
