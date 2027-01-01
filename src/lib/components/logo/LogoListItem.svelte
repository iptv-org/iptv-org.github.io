<script lang="ts">
  import type { DetailsField } from '$lib/types/details'
  import { Details, Menu, Badge } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'
  import type { Logo } from '$lib/types'

  interface Props {
    logo: Logo.Type
  }

  let { logo }: Props = $props()

  const localizedFieldset = $derived.by(() => {
    const fields: DetailsField[] = [
      {
        name: i18n.t('channel'),
        type: 'string',
        value: { text: i18n.channelName(logo.channel, logo.channelName) }
      }
    ]

    if (logo.feed) {
      fields.push({
        name: i18n.t('feed'),
        type: 'string',
        value: { text: i18n.feedName(logo.feed, logo.feedName ?? logo.feed) }
      })
    }

    if (logo.tags?.length) {
      fields.push({
        name: i18n.t('tags'),
        type: 'string[]',
        value: logo.tags.map(text => ({ text }))
      })
    }

    if (logo.width) {
      fields.push({
        name: i18n.t('width'),
        type: 'string',
        value: { text: `${logo.width} ${i18n.t('px')}` }
      })
    }

    if (logo.height) {
      fields.push({
        name: i18n.t('height'),
        type: 'string',
        value: { text: `${logo.height} ${i18n.t('px')}` }
      })
    }

    if (logo.format) {
      fields.push({
        name: i18n.t('format'),
        type: 'string',
        value: { text: logo.format }
      })
    }

    fields.push({
      name: i18n.t('url'),
      type: 'string',
      value: { text: logo.url }
    })

    return fields
  })
</script>

<div class="w-full rounded-md overflow-hidden border border-gray-200 dark:border-gray-700">
  <div
    class="relative flex justify-center overflow-hidden items-center rounded-t-sm min-h-34 bg-white dark:bg-primary-810"
  >
    <div class="flex bg-white">
      <img
        src={logo.url}
        alt={logo.url}
        title={logo.url}
        referrerpolicy="no-referrer"
        class="bg-gray-100 text-sm text-gray-400 dark:text-gray-600"
        width={logo.width || ''}
        height={logo.height || ''}
      />
    </div>
    <div class="absolute top-1.5 right-1.5">
      <Menu
        variant="overlay"
        items={[
          { url: logo.editUrl, label: i18n.t('edit'), iconName: 'Edit', external: true },
          { url: logo.removeUrl, label: i18n.t('remove'), iconName: 'Remove', external: true }
        ]}
      />
    </div>
    {#if !logo.in_use}
      <div class="absolute bottom-2.5 right-2.5">
        <Badge>{i18n.t('outdated')}</Badge>
      </div>
    {/if}
  </div>
  <div class="w-full flex px-6 pt-4 pb-2 border-t border-gray-200 dark:border-gray-700">
    <Details fieldset={localizedFieldset} />
  </div>
</div>
