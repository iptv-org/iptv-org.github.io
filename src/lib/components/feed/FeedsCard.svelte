<script lang="ts">
  import { Card, FeedListItem, IconButton, Modal } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'
  import type { Feed } from '$lib/types'
  import * as Icon from '$lib/icons'

  interface Props {
    variant?: string
    feeds: Feed.Type[]
    title?: string
    addFeedUrl: string
    onClose?: () => void
  }

  const { variant = 'default', title, addFeedUrl, feeds, onClose = () => {} }: Props = $props()

  const sortedFeeds = $derived(
    [...feeds].sort((a, b) => {
      if (a.isMain !== b.isMain) return a.isMain ? -1 : 1
      const nameA = i18n.feedName(a.channelId, a.id, a.name)
      const nameB = i18n.feedName(b.channelId, b.id, b.name)
      return nameA.localeCompare(nameB, i18n.code)
    })
  )
</script>

<Card border={variant === 'channelPage'}>
  {#snippet headerLeft()}
    <div class="text-l font-medium text-gray-800 dark:text-white inline-flex items-center">
      <span
        class="inline-flex items-center pr-2 text-sm font-semibold text-gray-500 dark:text-gray-100 rounded-full"
      >
        <Icon.Feed size={21} />
      </span>{title ?? i18n.t('feeds')}
    </div>
  {/snippet}
  {#snippet headerRight()}
    <div class="inline-flex">
      <IconButton
        onClick={() => {
          window.open(addFeedUrl, '_blank')
        }}
        title={i18n.t('add_feed')}
        iconName="AddCircle"
        iconSize={20}
      />
      {#if variant === 'default'}
        <IconButton onClick={onClose} iconName="Close" iconSize={20} title={i18n.t('close')} />
      {/if}
    </div>
  {/snippet}
  {#snippet body()}
    <div class="flex flex-col gap-2 p-2 sm:p-5">
      <Modal classWindow="pt-14">
        {#each sortedFeeds as feed (feed.streamId ?? `${feed.channelId}@${feed.id}`)}
          <FeedListItem {feed} {onClose} />
        {/each}
      </Modal>
    </div>
  {/snippet}
</Card>
