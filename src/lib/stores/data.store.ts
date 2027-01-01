import { i18n } from '$lib/i18n.svelte'

export interface ChannelStub {
  id: string
  name: string
  alt_names: string[]
  country: string
  is_nsfw: boolean
  is_closed: boolean
  is_blocked: boolean
  logo: string | null
  languages: string[]
  feedsCount: number
  streamsCount: number
  guidesCount: number
}

let allChannels = $state<ChannelStub[]>([])
let channelMap = new Map<string, ChannelStub>()
let matchedIds = $state<string[] | null>(null)
let isReady = $state(false)
let searchQuery = $state('is_closed:false')

let worker: Worker | null = null
const detailCache = new Map<string, Promise<any>>()

// Resolves matched IDs in O(N) Map lookups with zero search computation on main thread
let filteredChannels = $derived.by(() => {
  if (!isReady) return []
  if (matchedIds === null) return allChannels

  const list: ChannelStub[] = []
  for (let i = 0; i < matchedIds.length; i++) {
    const ch = channelMap.get(matchedIds[i])
    if (ch) list.push(ch)
  }
  return list
})

export const dataStore = {
  get ready() {
    return isReady
  },
  get query() {
    return searchQuery
  },
  set query(value: string) {
    searchQuery = value
    worker?.postMessage({ type: 'SEARCH', payload: { query: value } })
  },
  get channels() {
    return filteredChannels
  },

  async init(initialQuery = 'is_closed:false') {
    if (worker) return
    searchQuery = initialQuery

    // 1. Start background worker immediately (fetches searchable.json & indexes off-thread)
    worker = new Worker(new URL('../workers/search.worker.ts', import.meta.url), { type: 'module' })

    const workerReady = new Promise<void>(resolve => {
      worker!.onmessage = (event: MessageEvent) => {
        const { type, ids } = event.data
        if (type === 'READY') {
          matchedIds = ids
          resolve()
        } else if (type === 'RESULTS') {
          matchedIds = ids
        }
      }
    })

    worker.postMessage({ type: 'INIT', payload: { initialQuery } })

    // 2. Simultaneously fetch display stubs & active locale on main thread
    const [indexRes] = await Promise.all([fetch('/data/index.json'), i18n.init()])

    const stubs: ChannelStub[] = await indexRes.json()
    allChannels = stubs
    channelMap = new Map(stubs.map(ch => [ch.id, ch]))

    // Wait for initial "is_closed:false" filter from worker before marking ready
    await workerReady
    isReady = true
  },

  getChannelDetail(id: string) {
    if (!detailCache.has(id)) {
      detailCache.set(
        id,
        fetch(`/data/channels/${id}.json`).then(r => r.json())
      )
    }
    return detailCache.get(id)!
  }
}
