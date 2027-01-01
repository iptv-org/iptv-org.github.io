<script lang="ts">
  import { GuideListItem, Card, IconButton } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'
  import type { Guide } from '$lib/types'
  import * as Icon from '$lib/icons'

  interface Props {
    guides: Guide.Type[]
    onClose?: () => void
  }

  const { guides, onClose = () => {} }: Props = $props()
</script>

<Card>
  {#snippet headerLeft()}
    <div class="text-l font-medium text-gray-800 dark:text-white inline-flex items-center">
      <span
        class="inline-flex items-center pr-2 text-sm font-semibold text-gray-500 dark:text-gray-100 rounded-full"
      >
        <Icon.Guide size={20} />
      </span>
      <span>{i18n.t('guides')}</span>
    </div>
  {/snippet}
  {#snippet headerRight()}
    <div>
      <IconButton onClick={onClose} iconName="Close" iconSize={20} title={i18n.t('close')} />
    </div>
  {/snippet}
  {#snippet body()}
    <div class="p-2 sm:p-5 w-full">
      <div class="dark:border-gray-700 rounded-md border border-gray-200">
        {#each guides as guide (guide.hash)}
          <GuideListItem {guide} />
        {/each}
      </div>
    </div>
  {/snippet}
</Card>
