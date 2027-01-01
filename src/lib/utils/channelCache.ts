import type { Channel } from '$lib/types'

const cache = new Map<string, Promise<Channel.Detail>>()

export function fetchChannelDetail(dataPath: string): Promise<Channel.Detail> {
  if (!cache.has(dataPath)) {
    const promise = fetch(dataPath).then(res => {
      if (!res.ok) throw new Error(`Failed to load channel data (${res.status})`)
      return res.json()
    })
    cache.set(dataPath, promise)
  }
  return cache.get(dataPath)!
}
