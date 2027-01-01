<script lang="ts">
  import { scrollToSelected } from '$lib/actions'
  import { i18n } from '$lib/stores/i18n.svelte'
  import type { Channel } from '$lib/types'
  import * as Icon from '$lib/icons'
  import { page } from '$app/state'
  import { pushState } from '$app/navigation'

  interface Props {
    item: Channel.HistoryItem
    isSelected?: boolean
  }

  const { item, isSelected = false }: Props = $props()

  const channel = $derived(item.channel)
  const displayUniqueName = $derived.by(() => {
    const country = channel.country || channel.id.split('.')[1]?.toUpperCase() || ''
    return `${i18n.channelName(channel.id, channel.name)} (${country})`
  })

  function onClick(event: MouseEvent) {
    if (page.route.id !== '/') return

    event.preventDefault()

    if (!isSelected) {
      openChannel()
    }
  }

  function openChannel() {
    const [channelSlug, countryCode] = channel.id.split('.')

    pushState(`/channels/${countryCode}/${channelSlug}`, {
      channelId: channel.id
    })
  }
</script>

<a
  class={['p-2.5 rounded-md cursor-pointer', isSelected && 'selected']}
  onclick={onClick}
  href={channel.pagePath}
  data-sveltekit-reload={page.url.pathname !== '/'}
  tabindex="0"
  title={displayUniqueName}
  id={channel.id}
  {@attach scrollToSelected(isSelected)}
>
  <div class="flex-col space-y-2 justify-start h-full">
    <div
      class="flex w-25 h-25 rounded-md justify-center items-center bg-gray-100 text-sm text-gray-400 dark:text-gray-600 overflow-hidden"
    >
      {#if channel.mainLogoUrl}
        <img
          class="max-w-20 max-h-20 mx-auto text-sm text-gray-400 dark:text-gray-600 rounded-xs"
          src={channel.mainLogoUrl}
          alt={displayUniqueName}
          loading="lazy"
          referrerpolicy="no-referrer"
        />
      {:else}
        <Icon.NoImage size={30} class="text-gray-400" />
      {/if}
    </div>
    <div class="text-sm overflow-hidden w-25 text-left">
      <div class="truncate text-gray-900 dark:text-gray-100">
        {displayUniqueName}
      </div>
      {#if channel.launchedYear || channel.closedYear}
        <div class="flex space-x-[2px] truncate text-gray-400">
          {#if channel.launchedYear}
            <div>{channel.launchedYear}</div>
          {:else}
            <div>?</div>
          {/if}
          {#if channel.closedYear}
            <div>-</div>
            <div>{channel.closedYear}</div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</a>

<style lang="postcss">
  @reference "../../../app.css";

  .selected {
    @apply bg-gray-100 dark:bg-primary-750 cursor-default;
  }
</style>
