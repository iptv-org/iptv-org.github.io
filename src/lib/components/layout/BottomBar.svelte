<script lang="ts">
  import { downloadMode } from '$lib/stores/downloadMode.svelte'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { IconButton } from '$lib/components'
  import type { Stream } from '$lib/types'

  const streams: Stream.Snippet[] = $derived(
    downloadMode.getStreams().map(stream => ({ hash: stream.hash, channelId: stream.channelId }))
  )
  const state = $derived(downloadMode.getSelectionState(streams))
</script>

<div class="px-2 w-full fixed bottom-2 sm:bottom-20 flex justify-center pointer-events-none">
  <div
    class="h-16 px-3 py-3 w-full min-w-[300px] sm:w-[540px] bg-primary-850 rounded-lg pointer-events-auto"
  >
    <div class="flex justify-between items-center gap-2 w-full max-w-7xl">
      <div class="text-xs sm:text-sm text-gray-300 font-mono pl-1 sm:pl-2 min-w-0 truncate whitespace-nowrap">
        {i18n.t('selected_streams', { count: downloadMode.selectedStreams.size })}
      </div>
      <div class="flex space-x-0.5 sm:space-x-2 items-center shrink-0">
        {#if downloadMode.selectedStreams.size > 0}
          <IconButton
            variant="dark"
            title={i18n.t('reset')}
            onClick={() => downloadMode.deselectAllStreams()}
            iconSize={24}
            iconName="Reset"
          />
        {/if}
        <IconButton
          onClick={() => downloadMode.toggleActiveSelection()}
          title={state.isSelected ? i18n.t('deselect_all') : i18n.t('select_all')}
          variant="dark"
          iconName={state.isSelected ? 'DeselectAll' : 'SelectAll'}
          iconSize={24}
        />
        <IconButton
          variant="dark"
          onClick={() => downloadMode.downloadPlaylist()}
          disabled={downloadMode.selectedStreams.size === 0}
          title={i18n.t('download_playlist')}
          iconName="Download"
          iconSize={16}
        />
        <IconButton
          variant="dark"
          onClick={() => (downloadMode.isEnabled = false)}
          title={i18n.t('close')}
          iconName="Close"
          iconSize={20}
        />
      </div>
    </div>
  </div>
</div>
