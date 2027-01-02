<script lang="ts">
  import { Modal, Card, IconButton } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'
  import * as Icon from '$lib/icons'
  import { onMount } from 'svelte'

  interface Props {
    onClose?: () => void
  }

  const { onClose = () => {} }: Props = $props()

  interface LocaleMeta {
    code: string
    name: string
  }

  let locales = $state<LocaleMeta[]>([{ code: 'en', name: 'English' }])
  let filterQuery = $state('')
  let searchInput: HTMLInputElement | undefined = $state()

  const displayLocales = $derived.by(() => {
    const q = filterQuery.trim().toLowerCase()

    return locales
      .map(loc => ({
        code: loc.code,
        name: i18n.localeName(loc.code, loc.name),
        nativeName: loc.name
      }))
      .filter(
        loc =>
          !q ||
          loc.name.toLowerCase().includes(q) ||
          loc.nativeName.toLowerCase().includes(q) ||
          loc.code.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name, i18n.code))
  })

  function selectLocale(code: string) {
    i18n.setLocale(code)
    onClose()
  }

  onMount(async () => {
    requestAnimationFrame(() => searchInput?.focus())

    try {
      const res = await fetch('/data/locales/manifest.json')
      if (res.ok) {
        locales = await res.json()
      }
    } catch {
      // Keep default ['en'] fallback
    }
  })
</script>

<Modal classWindow="pt-14">
  <Card>
    {#snippet headerLeft()}
      <div class="font-medium text-gray-800 dark:text-white inline-flex items-center">
        <span
          class="inline-flex items-center pr-2 text-sm font-semibold text-gray-500 dark:text-gray-100 rounded-full"
        >
          <Icon.Language size={21} />
        </span>
        <span>
          {i18n.t('language')}
        </span>
      </div>
    {/snippet}
    {#snippet headerRight()}
      <IconButton onClick={onClose} iconName="Close" iconSize={20} title={i18n.t('close')} />
    {/snippet}
    {#snippet body()}
      <div class="p-4 sm:p-6 space-y-4">
        <input
          bind:this={searchInput}
          bind:value={filterQuery}
          type="search"
          placeholder={i18n.t('search_language')}
          class="w-full h-10 px-3 bg-white border border-gray-300 text-gray-900 focus:outline-none focus:border-blue-500 dark:focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm rounded-md block dark:bg-primary-750 dark:border-primary-700 dark:placeholder-gray-400 dark:text-white placeholder-gray-400"
        />

        {#if displayLocales.length > 0}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[60vh] overflow-y-auto">
            {#each displayLocales as locale (locale.code)}
              <button
                type="button"
                onclick={() => selectLocale(locale.code)}
                class={[
                  'px-4 py-3 rounded-md text-left text-sm flex items-center justify-between transition-colors cursor-pointer',
                  locale.code === i18n.code
                    ? 'bg-slate-200/70 dark:bg-primary-700 text-gray-900 dark:text-white font-medium'
                    : 'hover:bg-slate-100 dark:hover:bg-primary-750 text-gray-700 dark:text-gray-200'
                ]}
              >
                <div class="truncate pr-2">
                  <div>{locale.name}</div>
                </div>
                <span class="text-xs font-mono uppercase text-gray-400 shrink-0">
                  {locale.code}
                </span>
              </button>
            {/each}
          </div>
        {:else}
          <div class="py-8 text-center text-sm text-gray-400">
            {i18n.t('no_languages_found')}
          </div>
        {/if}
      </div>
    {/snippet}
  </Card>
</Modal>
