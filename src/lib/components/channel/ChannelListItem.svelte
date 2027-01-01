<script lang="ts">
  import { fetchChannelDetail } from '$lib/utils/channelCache'
  import { downloadMode } from '$lib/stores/downloadMode.svelte'
  import { channelModal } from '$lib/stores/channelModal.svelte'
  import type { ModalContext } from '$lib/stores/modal.svelte'
  import { toast } from '@zerodevx/svelte-toast'
  import { sortLogos } from '$lib/utils/logos'
  import { pushState } from '$app/navigation'
  import { i18n } from '$lib/stores/i18n.svelte'
  import type { Channel, Stream } from '$lib/types'
  import { fade } from 'svelte/transition'
  import { getContext } from 'svelte'
  import * as Icon from '$lib/icons'
  import {
    BlockedBadge,
    ClosedBadge,
    CodeBlock,
    FeedsCard,
    LogosCard,
    SelectButton,
    StreamsCard
  } from '$lib/components'

  interface Props {
    channel: Channel.Stub
  }

  const { channel }: Props = $props()

  let hasStreams = $derived(channel.streams.length > 0)

  let streamButtonClass = $derived([
    'text-sm text-gray-400 space-x-1 flex items-center',
    hasStreams
      ? 'text-green-500 dark:text-green-400 hover:text-blue-500 dark:hover:text-blue-400 cursor-pointer'
      : 'text-red-400'
  ])

  const displayName = $derived(i18n.channelName(channel.id, channel.name))
  const displayAltNames = $derived(i18n.channelAltNames(channel.id, channel.altNames))

  function displayUniqueName(detail: Channel.Detail): string {
    return detail.hasDuplicateName
      ? `${displayName} (${i18n.countryName(detail.country)})`
      : displayName
  }

  async function openChannel(event: MouseEvent) {
    event.preventDefault()

    const [channelSlug, countryCode] = channel.id.split('.')

    channelModal.setOriginUrl(new URL(window.location.href))
    pushState(`/channels/${countryCode}/${channelSlug}`, { channelId: channel.id })
  }

  const modal = getContext<ModalContext>('modal')

  async function showFeedsPopup(event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()

    try {
      const detail = await fetchChannelDetail(channel.dataPath)

      modal.open(FeedsCard, {
        feeds: detail.feeds,
        title: displayUniqueName(detail),
        addFeedUrl: detail.addFeedUrl,
        onClose: () => modal.close()
      })
    } catch (error) {
      toast.push(error instanceof Error ? error.message : String(error))
    }
  }

  function extractAllStreams(detail: Channel.Detail): Stream.Type[] {
    const streams: Stream.Type[] = [...(detail.streams ?? [])]

    for (const feed of detail.feeds ?? []) {
      if (feed.streams?.length) {
        streams.push(...feed.streams)
      }
    }

    return streams
  }

  async function showStreamsPopup(event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()

    if (!hasStreams) return

    try {
      const detail = await fetchChannelDetail(channel.dataPath)
      const streams = extractAllStreams(detail)

      modal.open(StreamsCard, {
        streams,
        title: displayUniqueName(detail),
        addStreamUrl: detail.addStreamUrl,
        onClose: () => modal.close()
      })
    } catch (error) {
      toast.push(error instanceof Error ? error.message : String(error))
    }
  }

  async function showLogosPopup(event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()

    try {
      const detail = await fetchChannelDetail(channel.dataPath)
      // Combine channel-level logos and any feed-specific logos
      const logos = sortLogos([
        ...(detail.logos ?? []),
        ...(detail.feeds ?? []).flatMap(f => f.logos ?? [])
      ])

      modal.open(LogosCard, {
        logos,
        title: displayUniqueName(detail),
        addLogoUrl: detail.addLogoUrl,
        onClose: () => modal.close()
      })
    } catch (error) {
      toast.push(error instanceof Error ? error.message : String(error))
    }
  }
</script>

<div
  transition:fade={{ duration: 200 }}
  class={[
    'w-12 h-16 shrink-0 flex items-center absolute -left-14',
    downloadMode.isEnabled ? 'opacity-100' : 'opacity-0'
  ]}
>
  <SelectButton streams={channel.streams} />
</div>
<div
  class="border-b last:border-b-0 last:rounded-b-md border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-primary-750"
>
  <div class="min-h-16 sm:h-16 py-2 flex items-center relative">
    <div class="px-4 sm:pl-10 sm:pr-16 w-28 sm:w-50 flex shrink-0 items-center justify-center">
      <div class="inline-flex items-center justify-center whitespace-nowrap overflow-hidden">
        {#if channel.mainLogoUrl}
          <button
            onclick={showLogosPopup}
            type="button"
            class="cursor-pointer relative flex justify-center items-center h-11 w-20"
            title="{displayName} {i18n.t('logos')}"
          >
            <img
              class="block align-middle mx-auto max-w-20 max-h-11 text-sm text-gray-400 dark:text-gray-600"
              loading="lazy"
              referrerpolicy="no-referrer"
              src={channel.mainLogoUrl}
              alt={displayName}
              title={channel.mainLogoUrl}
            />
          </button>
        {:else}
          <Icon.NoImage size={25} class="text-gray-400" />
        {/if}
      </div>
    </div>
    <div class="w-full sm:w-77 px-2 sm:shrink-0 overflow-hidden sm:overflow-auto">
      <div class="flex items-center space-x-2 text-left">
        <a
          onclick={openChannel}
          href={channel.pagePath}
          tabindex="0"
          class="text-gray-600 dark:text-white hover:underline hover:text-blue-400 truncate whitespace-nowrap"
          title={displayName}
        >
          {displayName}
        </a>
        {#if channel.isClosed}
          <div class="hidden sm:inline">
            <ClosedBadge {channel} />
          </div>
        {/if}
        {#if channel.isBlocked}
          <div class="hidden sm:inline">
            <BlockedBadge {channel} />
          </div>
        {/if}
      </div>
      {#if displayAltNames.length > 0}
        <div class="text-sm text-gray-400 line-clamp-1" title={displayAltNames.join(', ')}>
          {displayAltNames.join(', ')}
        </div>
      {/if}

      <div class="pt-0.5">
        {#if channel.isClosed}
          <div class="inline sm:hidden">
            <ClosedBadge {channel} />
          </div>
        {/if}
        {#if channel.isBlocked}
          <div class="inline sm:hidden">
            <BlockedBadge {channel} />
          </div>
        {/if}
      </div>
    </div>
    <div class="w-54 sm:w-70 px-4 hidden lg:flex sm:shrink-0">
      <CodeBlock>{channel.id}</CodeBlock>
    </div>
    <div class="pl-3 pr-4 sm:pr-5 sm:w-full">
      <div class="text-right flex justify-end space-x-3 items-center">
        {#if channel.feedsCount}
          <button
            onclick={showFeedsPopup}
            class="text-sm text-gray-400 inline-flex space-x-1 items-center hover:text-blue-500 dark:hover:text-blue-400 cursor-pointer"
          >
            <Icon.Feed size={20} />
            <div>{channel.feedsCount}</div>
            <div class={['hidden md:block', downloadMode.isEnabled && 'hidden']}>
              {(channel.feedsCount === 1 ? i18n.t('feed') : i18n.t('feeds')).toLowerCase()}
            </div>
          </button>
          <button
            onclick={showStreamsPopup}
            disabled={!hasStreams}
            class={[streamButtonClass, downloadMode.isEnabled ? 'hidden' : 'inline-flex']}
            title={i18n.t('streams')}
          >
            <Icon.Stream size={20} />
          </button>
        {/if}
      </div>
    </div>
  </div>
</div>
