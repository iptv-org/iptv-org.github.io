import { fetchChannelDetail } from '$lib/utils/channelCache'
import { toast } from '@zerodevx/svelte-toast'
import type { Channel } from '$lib/types'

class ChannelModalManager {
  originUrl = $state<URL | null>(null)
  currentChannel = $state<Channel.Detail | null>(null)
  #requestVersion = 0

  setOriginUrl(url: URL) {
    if (url.pathname === '/') this.originUrl = url
  }

  async updateChannel(channelId?: string) {
    const requestId = ++this.#requestVersion

    if (!channelId) {
      this.currentChannel = null
      return
    }

    try {
      const detail = await fetchChannelDetail(`/data/channels/${channelId}.json`)

      // Ignore stale responses if the user navigated to a different channel before this resolved
      if (requestId !== this.#requestVersion) return

      this.currentChannel = detail
    } catch (error) {
      if (requestId === this.#requestVersion) {
        toast.push(error instanceof Error ? error.message : String(error))
      }
    }
  }
}

export const channelModal = new ChannelModalManager()
