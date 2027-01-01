<script lang="ts">
  import { Button, CopyLinkButton, IconButton } from '$lib/components'
  import { clickOutside } from '$lib/actions'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { toast } from '@zerodevx/svelte-toast'
  import * as Icon from '$lib/icons'
  import type { Snippet } from 'svelte'

  export interface MenuActionItem {
    url: string
    label: string
    iconName: keyof typeof Icon
    external?: boolean
    visible?: boolean
  }

  interface Props {
    variant?: string
    copyUrl?: string
    items?: MenuActionItem[]
    children?: Snippet
  }

  const { variant = 'default', copyUrl, items = [], children }: Props = $props()

  let isOpen = $state(false)
  function toggleMenu() {
    isOpen = !isOpen
  }

  export function close() {
    isOpen = false
  }

  function onLinkCopy() {
    toast.push(i18n.t('link_copied'))
    close()
  }

  function openItem(url: string) {
    window.open(url, '_blank')
    close()
  }
</script>

{#snippet renderIcon(LeadingIcon: typeof Icon.Edit)}
  <LeadingIcon class="text-gray-400" size={16} />
{/snippet}

<div class="relative" {@attach clickOutside(close)}>
  <IconButton
    onClick={toggleMenu}
    aria-label="Menu"
    iconName="Menu"
    iconSize={16}
    title="Menu"
    {variant}
  />

  {#if isOpen}
    <div
      class="rounded-md bg-white dark:bg-primary-810 absolute top-10 right-0 w-48 z-10 p-1 border border-gray-200 dark:border-primary-750"
    >
      {#if copyUrl}
        <CopyLinkButton url={copyUrl} onCopy={onLinkCopy} />
      {/if}
      {#each items as item (item.label + item.url)}
        {#if item.visible !== false}
          <Button onClick={() => openItem(item.url)} label={item.label}>
            {#snippet left()}
              {@render renderIcon(Icon[item.iconName])}
            {/snippet}
            {#snippet right()}
              {#if item.external}
                <Icon.ExternalLink class="text-gray-400 dark:text-gray-500" size={17} />
              {/if}
            {/snippet}
          </Button>
        {/if}
      {/each}
      {@render children?.()}
    </div>
  {/if}
</div>
