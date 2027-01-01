<script lang="ts">
  import type { Channel } from '$lib/types'
  import { Badge } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { tippy } from '$lib/actions'

  interface Props {
    channel: Channel.Stub | Channel.Detail
  }

  let { channel }: Props = $props()

  const message = $derived.by(() => {
    return channel.closed
      ? `${i18n.t('closed_on')} ${i18n.formatDate(channel.closed)}`
      : ''
  })
</script>

<Badge>
  <div
    {@attach tippy({
      content: message
    })}
  >
    {i18n.t('closed')}
  </div>
</Badge>
