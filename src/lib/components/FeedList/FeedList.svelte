<script lang="ts">
  import { i18n } from '$lib/i18n.svelte'
  import type { Feed } from '$lib/types'
  import * as FeedList from './'

  interface Props {
    feeds: Feed.Type[]
    onClose?: () => void
  }

  const { feeds, onClose = () => {} }: Props = $props()

  const sortedFeeds = $derived(
    [...feeds].sort((a, b) => {
      if (a.isMain !== b.isMain) {
        return a.isMain ? -1 : 1
      }
      const nameA = i18n.feedName(a.channelId, a.id, a.name)
      const nameB = i18n.feedName(b.channelId, b.id, b.name)
      return nameA.localeCompare(nameB, i18n.code)
    })
  )
</script>

{#each sortedFeeds as feed (feed.streamId ?? `${feed.channelId}@${feed.id}`)}
  <FeedList.Item {feed} {onClose} />
{/each}
