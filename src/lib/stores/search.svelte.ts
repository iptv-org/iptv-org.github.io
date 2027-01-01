import SearchWorker from '$lib/workers/search.worker?worker'
import { SvelteSet } from 'svelte/reactivity'
import { toast } from '@zerodevx/svelte-toast'
import { DEFAULT_QUERY } from '$lib/constants'

class SearchState {
  query = $state('')
  isReady = $state(false)
  isSearching = $state(false)
  expandResults = $state(false)
  searchResults = new SvelteSet<string>()
  searchWorker: Worker | null = null

  init() {
    if (this.searchWorker) return

    this.searchWorker = new SearchWorker()
    this.searchWorker.onmessage = (event: MessageEvent) => {
      const { type, payload } = event.data

      switch (type) {
        case 'SEARCH_RESULTS_CHANGED':
          this.expandResults = payload.expandResults
          this.searchResults.clear()
          for (const id of payload.searchResults) {
            this.searchResults.add(id)
          }
          this.isReady = true
          this.isSearching = false
          break
        case 'ERROR':
          this.isSearching = false
          toast.push(payload.message)
          break
      }
    }

    this.isSearching = true
    this.searchWorker.postMessage({
      type: 'INIT',
      payload: { query: this.query || DEFAULT_QUERY }
    })
  }

  submit() {
    if (!this.searchWorker) return
    this.isSearching = true
    this.searchWorker.postMessage({
      type: 'SEARCH',
      payload: { query: this.query }
    })
  }
}

export const search = new SearchState()
