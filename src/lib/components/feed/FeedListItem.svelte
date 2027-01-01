<script lang="ts">
  import type { HTMLPreviewField } from '$lib/types/htmlPreview'
  import { downloadMode } from '$lib/stores/downloadMode.svelte'
  import type { ModalContext } from '$lib/stores/modal.svelte'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { fade } from 'svelte/transition'
  import type { Feed } from '$lib/types'
  import { getContext } from 'svelte'
  import * as Icon from '$lib/icons'
  import { page } from '$app/state'
  import {
    StreamsCard,
    HTMLPreview,
    LogoPreview,
    GuidesCard,
    LogosCard,
    CodeBlock,
    Menu,
    SelectButton,
    IconButton,
    Badge
  } from '$lib/components'

  interface Props {
    feed: Feed.Type
    onClose?: () => void
  }

  const { feed, onClose = () => {} }: Props = $props()

  const modal = getContext<ModalContext>('modal')

  const displayName = $derived(i18n.feedName(feed.channelId, feed.id, feed.name))
  const displayAltNames = $derived(i18n.feedAltNames(feed.channelId, feed.id, feed.altNames || []))

  // Dynamically localized fieldset so switching site locale updates FeedListItem immediately
  const localizedFieldset = $derived.by(() => {
    const fields: HTMLPreviewField[] = []

    if (displayAltNames.length) {
      fields.push({
        name: i18n.t('alt_names'),
        type: 'string[]',
        value: displayAltNames.map(text => ({ text }))
      })
    }

    if (feed.broadcastArea?.length) {
      fields.push({
        name: i18n.t('broadcast_area'),
        type: 'link[]',
        value: feed.broadcastArea.map(code => ({
          label: i18n.locationName(code),
          query: `broadcast_area:${code}`
        }))
      })
    }
    if (feed.timezones?.length) {
      fields.push({
        name: i18n.t('timezones'),
        type: 'link[]',
        value: feed.timezones.map(tz => ({
          label: tz,
          query: `timezone:${tz}`
        }))
      })
    }
    if (feed.languages?.length) {
      fields.push({
        name: i18n.t('languages'),
        type: 'link[]',
        value: feed.languages.map(code => ({
          label: i18n.languageName(code),
          query: `language:${code}`
        }))
      })
    }
    if (feed.format) {
      fields.push({
        name: i18n.t('format'),
        type: 'link',
        value: { label: feed.format, query: `format:${feed.format}` }
      })
    }

    return fields
  })

  function showLogos() {
    modal.open(LogosCard, {
      logos: feed.logos,
      addLogoUrl: feed.addLogoUrl,
      title: i18n.t('logos'),
      onClose: () => modal.close()
    })
  }

  function showGuides() {
    modal.open(GuidesCard, {
      guides: feed.guides,
      onClose: () => modal.close(),
      classWindowWrap: 'p-2 pt-16 sm:py-44'
    })
  }

  function showStreams() {
    modal.open(StreamsCard, {
      streams: feed.streams,
      addStreamUrl: feed.addStreamUrl,
      onClose: () => modal.close(),
      classWindowWrap: 'p-2 pt-16 sm:py-44'
    })
  }

  function getIsExpanded() {
    const hash = page.url.hash.replace('#', '')

    return (!hash && feed.isMain) || hash.toLowerCase() === feed.id.toLowerCase()
  }

  let isExpanded = $state(getIsExpanded())
  function toggleIsExpanded() {
    isExpanded = !isExpanded
  }
</script>

<div class="relative" class:pl-12={downloadMode.isEnabled}>
  <div
    transition:fade={{ duration: 200 }}
    class="w-12 h-14 shrink-0 flex items-center absolute left-0"
    class:opacity-0={!downloadMode.isEnabled}
    class:opacity-100={downloadMode.isEnabled}
    class:pointer-events-auto={downloadMode.isEnabled}
    class:pointer-events-none={!downloadMode.isEnabled}
  >
    <SelectButton streams={feed.streams} />
  </div>
  <div class="w-full rounded-md border border-gray-200 dark:border-gray-700" id={feed.id}>
    <div
      class="w-full inline-flex justify-between px-2 py-1.5 border-gray-200 dark:border-gray-700"
      class:border-b={isExpanded}
    >
      <div class="flex items-center w-full">
        <div class:rotate-180={isExpanded}>
          <IconButton
            onClick={toggleIsExpanded}
            size={32}
            title={isExpanded ? i18n.t('collapse') : i18n.t('expand')}
            iconName="Expand"
            iconSize={20}
          />
        </div>
        <div
          class="w-full text-gray-600 dark:text-white overflow-hidden pl-2 md:w-[260px] md:shrink-0 flex items-center space-x-2"
        >
          <div class="truncate whitespace-nowrap">{displayName}</div>
          {#if feed.isMain}
            <div class="shrink-0">
              <Badge>{i18n.t('main')}</Badge>
            </div>
          {/if}
        </div>
        <div class="w-full hidden md:flex overflow-hidden">
          <CodeBlock>{feed.id}</CodeBlock>
        </div>
        <div class="text-right flex justify-end items-center w-[140px] shrink-0">
          <div class="flex space-x-5 items-center px-2 h-10">
            {#if feed.hasStreams}
              <button
                onclick={showStreams}
                class="text-sm text-gray-400 inline-flex space-x-1 flex items-center hover:text-blue-500 dark:hover:text-blue-400 cursor-pointer"
                title={i18n.t('streams')}
              >
                <Icon.Stream size={20} />
                <div>{feed.streamsCount}</div>
              </button>
            {/if}
            {#if feed.hasGuides}
              <button
                onclick={showGuides}
                class="text-sm text-gray-400 inline-flex space-x-1 flex items-center hover:text-blue-500 dark:hover:text-blue-400 cursor-pointer"
                title={i18n.t('guides')}
              >
                <Icon.Guide size={20} />
                <div>{feed.guidesCount}</div>
              </button>
            {/if}
          </div>
          <Menu
            copyUrl={feed.pageUrl}
            items={[
              {
                url: feed.addLogoUrl,
                label: i18n.t('add_logo'),
                iconName: 'Image',
                external: true,
                visible: !feed.hasLogos
              },
              {
                url: feed.addStreamUrl,
                label: i18n.t('add_stream'),
                iconName: 'Stream',
                external: true,
                visible: !feed.hasStreams && !feed.isBlocked && !feed.isClosed
              },
              {
                url: feed.requestLinkUrl,
                label: i18n.t('request_stream'),
                iconName: 'Request',
                external: true,
                visible: !feed.hasStreams && !feed.isBlocked && !feed.isClosed
              },
              {
                url: feed.editUrl,
                label: i18n.t('edit'),
                iconName: 'Edit',
                external: true
              },
              {
                url: feed.removeUrl,
                label: i18n.t('remove'),
                iconName: 'Remove',
                external: true
              }
            ]}
          />
        </div>
      </div>
    </div>
    {#if isExpanded}
      <div class="w-full px-6 pt-5 pb-2 flex-col space-y-5">
        <LogoPreview logo={feed.mainLogo} onClick={() => showLogos()} />
        <HTMLPreview
          fieldset={localizedFieldset}
          onClick={() => {
            modal.close()
            onClose()
          }}
        />
      </div>
    {/if}
  </div>
</div>
