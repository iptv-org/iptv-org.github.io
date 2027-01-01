<script lang="ts">
  import { Card, IconButton, LogoListItem } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'
  import type { Logo } from '$lib/types'
  import * as Icon from '$lib/icons'

  interface Props {
    logos: Logo.Type[]
    onClose?: () => void
    title?: string
    addLogoUrl: string
  }

  const { title, logos, addLogoUrl, onClose = () => {} }: Props = $props()
</script>

<Card>
  {#snippet headerLeft()}
    <div class="text-l font-medium text-gray-800 dark:text-white inline-flex items-center">
      <span
        class="inline-flex items-center pr-2 text-sm font-semibold text-gray-500 dark:text-gray-100 rounded-full"
      >
        <Icon.Images size={18} />
      </span>{title ?? i18n.t('logos')}
    </div>
  {/snippet}
  {#snippet headerRight()}
    <div class="inline-flex">
      <IconButton
        onClick={() => window.open(addLogoUrl, '_blank')}
        title={i18n.t('add_logo')}
        iconName="AddCircle"
        iconSize={20}
      />
      <IconButton onClick={onClose} iconName="Close" iconSize={20} title={i18n.t('close')} />
    </div>
  {/snippet}
  {#snippet body()}
    <div class="flex flex-col gap-2 p-2 sm:p-5 sm:pt-3">
      {#each logos as logo (logo.streamId + logo.url)}
        <LogoListItem {logo} />
      {/each}
    </div>
  {/snippet}
</Card>
