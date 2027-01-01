<script lang="ts">
  import { search } from '$lib/stores/search.svelte'
  import { i18n } from '$lib/stores/i18n.svelte'
  import * as Icon from '$lib/icons'

  interface Props {
    version?: string
    onClear?: () => void
    onSubmit?: () => void
  }

  const { version = 'default', onClear = () => {}, onSubmit = () => {} }: Props = $props()

  let input: HTMLInputElement = $state()

  export function blur() {
    if (input) input.blur()
  }

  export function focus() {
    if (input) input.focus()
  }
</script>

<form
  onsubmit={event => {
    event.preventDefault()
    blur()
    onSubmit()
  }}
  autocomplete="off"
  class={[version === 'mini' && 'w-full']}
>
  <label for="search-input" class="sr-only">{i18n.t('search')}</label>
  <div class={['relative', version === 'mini' && 'w-full']}>
    <div
      class="flex absolute inset-y-0 left-0 items-center pl-3 pointer-events-none text-gray-500 dark:text-gray-400"
    >
      {#if search.isSearching}
        <Icon.Spinner size={20} />
      {:else}
        <Icon.Search size={20} />
      {/if}
    </div>
    <input
      type="search"
      id="search-input"
      bind:this={input}
      bind:value={search.query}
      class={[
        'bg-white border border-gray-300 text-gray-900 focus:outline-none focus:border-blue-500 dark:focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm rounded-md block w-full pl-10 py-2 px-1.5 dark:bg-primary-750 dark:border-primary-700 dark:placeholder-gray-400 dark:text-white placeholder-gray-400',
        version === 'default' ? 'h-10.5' : version === 'mini' && 'h-9.5'
      ]}
      placeholder={i18n.t('search_placeholder')}
    />
    <div
      class={[
        'absolute right-1 top-1 bottom-1 pr-1 pl-5 text-gray-400 flex items-center rounded-md bg-linear-to-l from-white dark:from-primary-750 to-transparent from-60%',
        version === 'default' ? 'h-8.5' : version === 'mini' && 'h-7.5'
      ]}
    >
      {#if search.query.length}
        <button
          type="reset"
          onmousedown={event => {
            event.preventDefault()
            event.stopPropagation()
            onClear()
          }}
          class="cursor-pointer w-6 h-6 flex justify-center items-center"
          title={i18n.t('clear')}
        >
          <Icon.Clear size={16} />
        </button>
      {/if}
    </div>
  </div>
</form>
