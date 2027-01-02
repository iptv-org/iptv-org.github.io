<script lang="ts">
  import { afterNavigate, beforeNavigate, pushState, replaceState } from '$app/navigation'
  import { downloadMode } from '$lib/stores/downloadMode.svelte'
  import { channelModal } from '$lib/stores/channelModal.svelte'
  import { getContext, onMount, untrack } from 'svelte'
  import type { ModalContext } from '$lib/stores/modal.svelte'
  import type { Channel } from '$lib/types'
  import { DEFAULT_QUERY } from '$lib/constants'
  import { toast } from '@zerodevx/svelte-toast'
  import { search } from '$lib/stores/search.svelte'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { url } from '$lib/stores/url.svelte'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import {
    SearchSyntaxCard,
    CountryList,
    SearchField,
    BottomBar,
    NavBar,
    ChannelModal
  } from '$lib/components'

  const modal = getContext<ModalContext>('modal')

  let channels: Channel.Stub[] = $state([])

  onMount(async () => {
    try {
      // Kick off background worker search immediately
      search.init()

      // Fetch pre-compiled JSON stubs and active locale dictionary in parallel
      const [indexRes] = await Promise.all([fetch('/data/index.json'), i18n.init()])

      if (!indexRes.ok) throw new Error('Failed to load channel index')
      channels = await indexRes.json()
    } catch (error) {
      toast.push(error instanceof Error ? error.message : String(error))
    }
  })

  beforeNavigate(({ type }) => {
    if (type === 'popstate') {
      search.isSearching = true
    }
  })

  afterNavigate(() => {
    const q = page.url.searchParams.get('q')
    search.query = typeof q === 'string' ? decodeURIComponent(q) : DEFAULT_QUERY + ' '
    search.submit()
  })

  $effect(() => {
    channelModal.updateChannel(page.state?.channelId)
  })

  function showSearchSyntax(event: MouseEvent) {
    event.preventDefault()
    modal.open(SearchSyntaxCard, { onClose: () => modal.close() })
  }

  let searchField: SearchField
  function focusOnSearchField() {
    if (searchField) searchField.focus()
  }

  let scrollY = $state(0)

  // Ready once both index.json has arrived AND the search worker has run its initial query
  const isLoading = $derived(!search.isReady || channels.length === 0)
  const isSpinnerActive = $derived(isLoading || search.isSearching)

  const allChannelGroups = $derived(Object.groupBy(channels, channel => channel.countryCode))

  const channelGroups = $derived.by(() => {
    void search.searchResults.size
    const hasQuery = untrack(() => !!search.query)

    if (!hasQuery) return allChannelGroups

    const groups: Record<string, Channel.Stub[]> = {}
    for (const channel of channels) {
      if (!search.searchResults.size) break
      if (!search.searchResults.has(channel.id)) continue

      if (!groups[channel.countryCode]) {
        groups[channel.countryCode] = []
      }

      groups[channel.countryCode].push(channel)
    }

    return groups
  })

  // Reactively derives country list from active locale dictionary (instant updates on locale switch)
  const countriesDisplay = $derived.by(() => {
    const currentGroups = channelGroups
    const query = untrack(() => search.query)
    const hasQuery = !!query && query.trim() !== DEFAULT_QUERY
    const includeStreams = downloadMode.isEnabled

    const results = []
    for (const [code, country] of Object.entries(i18n.data.countries)) {
      const groupChannels = currentGroups[code] || []
      const isExpanded = hasQuery && groupChannels.length > 0
      const streams = includeStreams ? groupChannels.flatMap(ch => ch.streams) : []

      results.push({
        code,
        name: country.name,
        flag: country.flag,
        streams,
        isExpanded
      })
    }

    return results.sort((a, b) => a.name.localeCompare(b.name, i18n.code))
  })

  function closeChannelModal() {
    if (channelModal.originUrl) {
      pushState(channelModal.originUrl, {})
      channelModal.originUrl = null
    } else {
      replaceState(resolve('/'), {})
    }
    channelModal.currentChannel = null
  }

  $effect(() => {
    const channel = channelModal.currentChannel

    untrack(() => {
      if (channel) {
        modal.open(
          ChannelModal,
          { channel, onClose: closeChannelModal },
          { onClose: closeChannelModal }
        )
      } else {
        modal.close()
      }
    })
  })
</script>

<svelte:window bind:scrollY />
<svelte:head>
  {#if channelModal.currentChannel}
    <title>{channelModal.currentChannel.uniqueName} · iptv-org</title>
  {:else}
    <title>iptv-org</title>
  {/if}
  <meta name="description" content="iptv-org is user editable database for TV channels" />
  <link rel="canonical" href="https://iptv-org.github.io/" />
</svelte:head>

<header
  class={[
    'z-20 left-0 right-0 min-w-0 flex items-center w-full',
    scrollY <= 150 ? 'absolute' : 'sticky'
  ]}
  style="top: {scrollY > 150 && scrollY <= 210 ? scrollY - 210 : 0}px"
>
  <NavBar onSearchButtonClick={focusOnSearchField} />
</header>

<main class="bg-slate-50 dark:bg-primary-850 min-h-dvh min-w-0 w-full">
  <section class="max-w-240 mx-auto px-2 pt-16 sm:pt-20 pb-20 overflow-hidden min-h-full">
    <SearchField
      bind:this={searchField}
      onSubmit={() => {
        url.setSearchParam(search.query)
      }}
      onClear={() => {
        search.query = ''
        focusOnSearchField()
      }}
    />
    <div class="pt-2 pb-6 flex justify-between gap-2 px-1">
      <span
        class="inline-flex text-sm text-gray-500 dark:text-gray-400 font-mono pt-0.5 whitespace-nowrap shrink-0"
      >
        <span class="hidden sm:inline">{i18n.t('found')}&nbsp;</span><span
          class={[isSpinnerActive && 'animate-spin']}
        >
          {isSpinnerActive ? '/' : search.searchResults.size.toLocaleString()}
        </span>&nbsp;<span class="lowercase"
          >{search.searchResults.size === 1 ? i18n.t('channel') : i18n.t('channels')}</span
        >
      </span>
      <button
        type="button"
        onclick={showSearchSyntax}
        class="inline-flex text-right text-sm text-gray-500 dark:text-gray-400 font-mono hover:underline hover:text-blue-500 dark:hover:text-blue-400 pt-0.5 cursor-pointer"
      >
        {i18n.t('search_syntax')}
      </button>
    </div>
    {#if isLoading}
      <div
        class="flex items-center justify-center w-full pt-1 pb-6 tracking-tight text-sm text-gray-500 dark:text-gray-400 font-mono"
      >
        {i18n.t('loading...')}
      </div>
    {:else}
      <CountryList countries={countriesDisplay} {channelGroups} />
    {/if}
  </section>
</main>

{#if downloadMode.isEnabled}
  <BottomBar />
{/if}
