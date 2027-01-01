import { SearchEngine } from '@iptv-org/sdk'
import { DEFAULT_QUERY } from '$lib/constants'

interface SearchableChannel {
  id: string
  [key: string]: unknown
}

let index: ReturnType<typeof SearchEngine.createIndex<SearchableChannel>> | null = null
let latestQuery = ''

self.onmessage = async (event: MessageEvent) => {
  const { type, payload } = event.data

  try {
    if (type === 'INIT') {
      latestQuery = payload?.query ?? DEFAULT_QUERY

      const res = await fetch('/data/searchable.json')
      if (!res.ok) throw new Error(`Failed to load search index (${res.status})`)

      const items: SearchableChannel[] = await res.json()
      index = SearchEngine.createIndex(items)

      executeSearch(latestQuery)
      return
    }

    if (type === 'SEARCH') {
      latestQuery = payload?.query ?? ''
      if (!index) return
      executeSearch(latestQuery)
    }
  } catch (err) {
    self.postMessage({
      type: 'ERROR',
      payload: { message: err instanceof Error ? err.message : String(err) }
    })
  }
}

function executeSearch(query: string) {
  if (!index) return

  const trimmed = query.trim()
  const matches = trimmed ? index.search(trimmed) : index.search('')
  const searchResults = matches.map(item => item.id)
  const expandResults = trimmed !== '' && trimmed !== DEFAULT_QUERY

  self.postMessage({
    type: 'SEARCH_RESULTS_CHANGED',
    payload: {
      searchResults,
      expandResults
    }
  })
}
