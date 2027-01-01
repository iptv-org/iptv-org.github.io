<script lang="ts">
  import type { Channel } from '$lib/types'
  import { Badge } from '$lib/components'
  import { i18n } from '$lib/i18n.svelte'
  import { tippy } from '$lib/actions'

  interface Props {
    channel: Channel.Type | Channel.Stub
  }

  let { channel }: Props = $props()

  const message = $derived.by(() => {
    return channel.closed
      ? `${i18n.t('closed').toLowerCase()}: ${i18n.formatDate(channel.closed)}`
      : ''
  })
</script>

<Badge>
  <div
    use:tippy={{
      content: message
    }}
  >
    {i18n.t('closed')}
  </div>
</Badge>
