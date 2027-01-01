<script lang="ts">
  import type { Channel } from '$lib/types'
  import { HistoryBlockItem } from '$lib/components'

  interface Props {
    channel: Channel.Type
  }

  const { channel }: Props = $props()
</script>

<div
  class="overflow-x-auto flex border-t border-gray-200 dark:border-primary-700 py-4 space-x-[2px]"
>
  {#each channel.history ?? [] as historyItem (historyItem.key)}
    {#if historyItem.type === 'group'}
      <div class="pr-1 h-[168px]">
        <div class="h-full rounded-md border border-gray-200 dark:border-primary-700 flex">
          {#each (historyItem as Channel.HistoryGroup).items as item (item.key)}
            <HistoryBlockItem {item} />
          {/each}
        </div>
      </div>
    {:else if historyItem.type === 'channel'}
      <HistoryBlockItem
        item={historyItem as Channel.HistoryItem}
        isSelected={(historyItem as Channel.HistoryItem).channel.id === channel.id}
      />
    {/if}
  {/each}
</div>
