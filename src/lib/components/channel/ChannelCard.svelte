<script lang="ts">
  import type { DetailsField } from '$lib/types/details'
  import type { ModalContext } from '$lib/stores/modal.svelte'
  import type { Channel } from '$lib/types'
  import { toast } from '@zerodevx/svelte-toast'
  import { sortLogos } from '$lib/utils/logos'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { getContext } from 'svelte'
  import {
    BlockedBadge,
    Details,
    HistoryBlock,
    ClosedBadge,
    LogoPreview,
    Menu,
    LogosCard,
    Card,
    IconButton
  } from '$lib/components'

  interface Props {
    variant?: string
    onClose?: () => void
    channel: Channel.Detail
  }

  const { variant = 'default', channel, onClose = () => {} }: Props = $props()

  const isTouchDevice =
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  const modal = getContext<ModalContext>('modal')

  // Combine channel-level and feed-level logos directly from already-loaded channel detail
  const allLogos = $derived(
    sortLogos([...(channel.logos ?? []), ...(channel.feeds ?? []).flatMap(f => f.logos ?? [])])
  )

  const mainLogo = $derived(allLogos[0] ?? null)

  const displayName = $derived(i18n.channelName(channel.id, channel.name))
  const displayUniqueName = $derived(
    channel.hasDuplicateName ? `${displayName} (${i18n.countryName(channel.country)})` : displayName
  )
  const displayAltNames = $derived(i18n.channelAltNames(channel.id, channel.alt_names || []))
  const displayNetwork = $derived(i18n.channelNetwork(channel.id, channel.network))
  const displayOwners = $derived(i18n.channelOwners(channel.id, channel.owners || []))

  const isClosed = $derived(channel.is_closed)
  const isBlocked = $derived(channel.is_blocked)

  function quoteQuery(value: string): string {
    return /\s/.test(value) ? `"${value}"` : value
  }

  const localizedFieldset = $derived.by(() => {
    const fields: DetailsField[] = []

    fields.push({ name: i18n.t('id'), type: 'string', value: { text: channel.id } })

    if (displayName) {
      fields.push({
        name: i18n.t('name'),
        type: 'string',
        value: { text: displayName }
      })
    }
    if (displayAltNames.length) {
      fields.push({
        name: i18n.t('alt_names'),
        type: 'string[]',
        value: displayAltNames.map(text => ({ text }))
      })
    }
    if (displayNetwork) {
      const canonicalNetwork = channel.network || displayNetwork
      fields.push({
        name: i18n.t('network'),
        type: 'link',
        value: { label: displayNetwork, query: `network:${quoteQuery(canonicalNetwork)}` }
      })
    }
    if (displayOwners.length) {
      fields.push({
        name: i18n.t('owners'),
        type: 'link[]',
        value: displayOwners.map((owner, index) => {
          const canonicalOwner = channel.owners?.[index] ?? owner
          return {
            label: owner,
            query: `owner:${quoteQuery(canonicalOwner)}`
          }
        })
      })
    }
    if (channel.country) {
      fields.push({
        name: i18n.t('country'),
        type: 'link',
        value: {
          label: i18n.countryName(channel.country),
          query: `country:${channel.country}`
        }
      })
    }
    if (channel.categories?.length) {
      fields.push({
        name: i18n.t('categories'),
        type: 'link[]',
        value: channel.categories.map(id => ({
          label: i18n.categoryName(id),
          query: `category:${id}`
        }))
      })
    }
    if (channel.launched) {
      fields.push({
        name: i18n.t('launched'),
        type: 'string',
        value: {
          text: i18n.formatDate(channel.launched)
        }
      })
    }
    if (channel.closed) {
      fields.push({
        name: i18n.t('closed'),
        type: 'string',
        value: {
          text: i18n.formatDate(channel.closed)
        }
      })
    }
    if (channel.replaced_by) {
      fields.push({
        name: i18n.t('replaced_by'),
        type: 'link',
        value: { label: channel.replaced_by, query: `replaced_by:${channel.replaced_by}` }
      })
    }
    if (channel.website) {
      fields.push({
        name: i18n.t('website'),
        type: 'external_link',
        value: {
          href: channel.website,
          label: channel.website,
          title: channel.website
        }
      })
    }

    return fields
  })

  function showLogos() {
    modal.open(LogosCard, {
      logos: allLogos,
      addLogoUrl: channel.addLogoUrl,
      title: i18n.t('logos'),
      onClose: () => modal.close()
    })
  }

  async function share() {
    const data = {
      title: displayUniqueName,
      url: channel.pageUrl
    }

    if (
      typeof navigator.share === 'function' &&
      (!navigator.canShare || navigator.canShare(data))
    ) {
      try {
        await navigator.share(data)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        toast.push(error instanceof Error ? error.message : String(error))
      }
    } else if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(channel.pageUrl)
        toast.push(i18n.t('link_copied'))
      } catch (error) {
        toast.push(error instanceof Error ? error.message : String(error))
      }
    }
  }
</script>

<Card border={variant === 'channelPage'}>
  {#snippet headerLeft()}
    <div>
      <div class="font-medium text-gray-900 dark:text-white sm:pl-1 space-x-1">
        <span>{displayUniqueName}</span>
        {#if isClosed}
          <ClosedBadge {channel} />
        {/if}
        {#if isBlocked}
          <BlockedBadge {channel} />
        {/if}
      </div>
    </div>
  {/snippet}
  {#snippet headerRight()}
    <div class="inline-flex shrink-0 items-center justify-end">
      {#if isTouchDevice}
        <IconButton onClick={share} iconName="Share" iconSize={18} title={i18n.t('share')} />
      {/if}
      <Menu
        copyUrl={channel.pageUrl}
        items={[
          {
            url: channel.addLogoUrl || '',
            label: i18n.t('add_logo'),
            iconName: 'Image',
            external: true,
            visible: !channel.hasLogos
          },
          {
            url: channel.editUrl || '',
            label: i18n.t('edit'),
            iconName: 'Edit',
            external: true
          },
          {
            url: channel.removeUrl,
            label: i18n.t('remove'),
            iconName: 'Remove',
            external: true
          }
        ]}
      />
      {#if variant === 'default'}
        <IconButton onClick={onClose} iconName="Close" iconSize={20} title={i18n.t('close')} />
      {/if}
    </div>
  {/snippet}
  {#snippet body()}
    <div class="pt-3 sm:pt-6 pb-4 sm:pb-7 px-3 sm:px-9 space-y-2">
      <div class="px-1 space-y-5">
        <LogoPreview logo={mainLogo} name={displayName} onClick={showLogos} />
        <Details fieldset={localizedFieldset} />
      </div>

      {#if channel.hasHistory}
        <HistoryBlock {channel} />
      {/if}
    </div>
  {/snippet}
</Card>
