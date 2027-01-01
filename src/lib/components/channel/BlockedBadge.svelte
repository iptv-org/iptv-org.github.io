<script lang="ts">
  import type { BlocklistRecord, Channel } from '$lib/types'
  import { Badge } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { tippy } from '$lib/actions'

  interface Props {
    channel: Channel.Type | Channel.Stub | Channel.Detail
  }

  let { channel }: Props = $props()

  const records = $derived(channel.blocklistRecords ?? [])

  const primaryReason = $derived.by(() => {
    let reason = 'dmca'
    records.forEach(record => (reason = record.reason))
    return reason
  })

  const refs = $derived.by(() => {
    return records
      .map((record: BlocklistRecord.Type) => {
        return `<a class="underline" target="_blank" rel="noreferrer" href="${
          record.ref
        }">${record.refLabel}</a>`
      })
      .join(', ')
  })

  const message = $derived.by(() => {
    if (primaryReason === 'dmca') {
      return `${i18n.t('blocked_dmca')} (${refs})`
    } else if (primaryReason === 'nsfw') {
      return `${i18n.t('blocked_nsfw')} (${refs})`
    } else {
      return ''
    }
  })
</script>

<Badge>
  <div
    {@attach tippy({
      content: message
    })}
  >
    {i18n.t('blocked')}
  </div>
</Badge>
