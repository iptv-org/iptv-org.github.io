<script lang="ts">
  import type { DetailsField } from '$lib/types/details'
  import { Menu, Details, SelectButton, IconButton } from '$lib/components'
  import { downloadMode } from '$lib/stores/downloadMode.svelte'
  import { i18n } from '$lib/stores/i18n.svelte'
  import type { Stream } from '$lib/types'
  import { fade } from 'svelte/transition'
  import * as Icon from '$lib/icons'

  interface Props {
    stream: Stream.Type
  }

  const { stream }: Props = $props()

  let isExpanded = $state(false)
  function toggleIsExpanded() {
    isExpanded = !isExpanded
  }

  const localizedFieldset = $derived.by(() => {
    const fields: DetailsField[] = []

    fields.push({
      name: i18n.t('channel'),
      type: 'string',
      value: {
        text: i18n.channelName(stream.channelId, stream.channelName ?? stream.channelId)
      }
    })

    if (stream.feedId) {
      fields.push({
        name: i18n.t('feed'),
        type: 'string',
        value: { text: i18n.feedName(stream.feedId, stream.feedName ?? stream.feedId) }
      })
    }

    if (stream.title) {
      fields.push({
        name: i18n.t('title'),
        type: 'string',
        value: { text: stream.title }
      })
    }

    if (stream.quality) {
      fields.push({
        name: i18n.t('quality'),
        type: 'string',
        value: { text: stream.quality }
      })
    }

    if (stream.labels?.length) {
      fields.push({
        name: i18n.t('labels'),
        type: 'string[]',
        value: stream.labels.map(text => ({ text }))
      })
    }

    if (stream.referrer) {
      fields.push({
        name: i18n.t('referrer'),
        type: 'string',
        value: { text: stream.referrer }
      })
    }

    if (stream.userAgent) {
      fields.push({
        name: i18n.t('user_agent'),
        type: 'string',
        value: { text: stream.userAgent }
      })
    }

    return fields
  })
</script>

<div class={['relative', downloadMode.isEnabled && 'pl-12']}>
  <div
    transition:fade={{ duration: 200 }}
    class={[
      'w-12 h-14 shrink-0 flex items-center absolute left-0',
      downloadMode.isEnabled
        ? 'opacity-100 pointer-events-auto'
        : 'opacity-0 pointer-events-none'
    ]}
  >
    <SelectButton streams={[{ hash: stream.hash, channelId: stream.channelId }]} />
  </div>
  <div class="w-full rounded-md border border-gray-200 dark:border-gray-700">
    <div
      class={[
        'w-full inline-flex justify-between px-2 py-1.5 border-gray-200 dark:border-gray-700',
        isExpanded && 'border-b'
      ]}
    >
      <div class="flex space-x-2 items-center w-full">
        <div class={[isExpanded && 'rotate-180']}>
          <IconButton
            onClick={toggleIsExpanded}
            size={32}
            title={isExpanded ? i18n.t('collapse') : i18n.t('expand')}
            iconName="Expand"
            iconSize={20}
          />
        </div>
        <div class="flex w-full items-center space-x-1 overflow-hidden">
          <div class="truncate text-gray-600 dark:text-gray-100">
            <a
              class="whitespace-nowrap text-sm hover:text-blue-500 dark:hover:text-blue-400 hover:underline"
              href={stream.url}
              title={stream.url}
              target="_blank"
              rel="noopener noreferrer external"
            >
              {stream.url}</a
            >
          </div>
          <div class="text-sm text-gray-400 dark:text-gray-500">
            <Icon.ExternalLink size={17} />
          </div>
        </div>
        <div class="flex w-9 justify-end shrink-0">
          <Menu
            copyUrl={stream.url}
            items={[
              { url: stream.editUrl, label: i18n.t('edit'), iconName: 'Edit', external: true },
              { url: stream.reportUrl, label: i18n.t('report'), iconName: 'Alert', external: true }
            ]}
          />
        </div>
      </div>
    </div>
    {#if isExpanded}
      <div class="w-full flex px-6 pt-5 pb-2">
        <Details fieldset={localizedFieldset} />
      </div>
    {/if}
  </div>
</div>
