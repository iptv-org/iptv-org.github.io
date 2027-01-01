<script lang="ts">
  import { ChannelList, SelectButton } from '$lib/components'
  import { downloadMode } from '$lib/stores/downloadMode.svelte'
  import { search } from '$lib/stores/search.svelte'
  import type { Country, Channel } from '$lib/types'
  import { fade } from 'svelte/transition'
  import * as Icon from '$lib/icons'

  interface Props {
    country: Country.Type
    channels?: Channel.Stub[]
  }

  const { country, channels = [] }: Props = $props()

  let expandOverride = $state<{ results: Set<string>; value: boolean } | null>(null)
  const isExpanded = $derived(
    expandOverride?.results === search.searchResults ? expandOverride.value : country.isExpanded
  )

  function toggleExpanded() {
    expandOverride = { results: search.searchResults, value: !isExpanded }
  }
</script>

{#if channels.length}
  <div
    class={['mb-2 md:mb-3', downloadMode.isEnabled && 'pl-14']}
    style="transition: padding-left 100ms"
  >
    <div id="accordion-heading-{country.code}" class="flex relative">
      <div
        transition:fade={{ duration: 200 }}
        class={[
          'w-12 h-13 shrink-0 flex items-center absolute -left-14',
          downloadMode.isEnabled ? 'opacity-100' : 'opacity-0'
        ]}
      >
        <SelectButton streams={country.streams} />
      </div>
      <button
        onclick={toggleExpanded}
        type="button"
        class={[
          'flex items-center focus:ring-0 focus:outline-none dark:focus:ring-gray-800 justify-between h-13 pl-3.5 pr-4 w-full font-medium text-left border border-gray-200 dark:border-primary-750 text-gray-500 dark:text-white bg-white dark:bg-primary-810 cursor-pointer',
          isExpanded
            ? 'rounded-t-md border-b-transparent dark:border-b-transparent'
            : 'rounded-md'
        ]}
        aria-expanded={isExpanded}
      >
        <span class="flex items-center space-x-3"
          ><span class="w-4">{@html country.flag}</span><span>{country.name}</span></span
        >
        <div class={['text-gray-400', isExpanded && 'rotate-180']}>
          <Icon.Expand size={20} />
        </div>
      </button>
    </div>
    {#if isExpanded}
      <div
        class="relative"
        id="accordion-body-{country.code}"
        aria-labelledby="accordion-heading-{country.code}"
      >
        <div class="border border-gray-200 dark:border-primary-750 rounded-b-md">
          <ChannelList {channels} />
        </div>
      </div>
    {/if}
  </div>
{/if}
