<script lang="ts">
  import { Button, Clipboard } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'
  import * as Icon from '$lib/icons'

  interface Props {
    url: string
    onCopy?: () => void
  }

  const { url, onCopy = () => {} }: Props = $props()
</script>

<Clipboard text={url} {onCopy}>
  {#snippet children({ copy })}
    <Button onClick={copy} label={i18n.t('copy_link')}>
      {#snippet left()}
        <Icon.Link class="text-gray-400" size={15} />
      {/snippet}
    </Button>
  {/snippet}
</Clipboard>
