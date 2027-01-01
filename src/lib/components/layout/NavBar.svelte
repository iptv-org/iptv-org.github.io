<script lang="ts">
  import { SearchField, IconButton, LocaleSwitcher } from '$lib/components'
  import { downloadMode } from '$lib/stores/downloadMode.svelte'
  import { darkMode } from '$lib/stores/darkMode.svelte'
  import { search } from '$lib/stores/search.svelte'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { goto } from '$app/navigation'
  import { url } from '$lib/stores/url.svelte'
  import { resolve } from '$app/paths'
  import { onMount } from 'svelte'
  import { Logo } from '$lib/components'

  const { version = 'default', onSearchButtonClick = () => {} } = $props()

  let scrollY = $state(0)

  function scrollToTop() {
    document.body.scrollIntoView()
  }

  let searchField: SearchField = $state()
  function focusOnInput() {
    if (searchField) searchField.focus()
  }

  function clearQuery() {
    search.query = ''
    focusOnInput()
  }

  function gotoHomePage(event: MouseEvent) {
    event.preventDefault()
    goto(resolve('/'))
  }

  function openGitHub() {
    window.open('https://github.com/iptv-org/', '_blank', 'noreferrer')
  }

  onMount(async () => {
    darkMode.init()

    // Ensure standalone channel pages also load saved locale
    if (Object.keys(i18n.data.ui).length === 0) {
      i18n.init()
    }
  })
</script>

<svelte:window bind:scrollY />

{#if version === 'default'}
  <nav
    class="py-2.5 w-full h-[61px] bg-[#f8fafc] dark:bg-primary-850 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700"
    class:border-b={scrollY > 0}
  >
    <div class="flex justify-between items-center mx-auto px-3 w-full max-w-7xl">
      <div class="flex flex-start items-center sm:basis-120 shrink">
        <a href={resolve('/')} class="pr-2" onclick={gotoHomePage}>
          <Logo />
        </a>
        <div class="hidden sm:block w-full">
          {#if scrollY > 150}
            <SearchField
              version="mini"
              bind:this={searchField}
              onClear={clearQuery}
              onSubmit={() => {
                url.setSearchParam(search.query)
              }}
            />
          {/if}
        </div>
      </div>

      <div class="inline-flex items-center space-x-0">
        {#if scrollY > 150}
          <div class="block sm:hidden">
            <IconButton
              onClick={() => {
                scrollToTop()
                onSearchButtonClick()
              }}
              title={i18n.t('go_to_search')}
              iconName="Search"
              iconSize={20}
            />
          </div>
        {/if}

        <IconButton
          onClick={() => downloadMode.toggle()}
          title={i18n.t('create_playlist')}
          iconName="CreatePlaylist"
          iconSize={20}
        />

        <LocaleSwitcher />

        <IconButton
          onClick={() => darkMode.toggle()}
          title={i18n.t('toggle_dark_mode')}
          iconName={darkMode.isActive ? 'LightMode' : 'DarkMode'}
          iconSize={20}
        />
        <IconButton onClick={openGitHub} title="GitHub" iconName="GitHub" iconSize={20} />
      </div>
    </div>
  </nav>
{:else if version === 'channelPage'}
  <nav
    class="py-2.5 w-full h-[61px] bg-[#f8fafc] dark:bg-primary-850 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700"
    class:border-b={scrollY > 0}
  >
    <div class="flex justify-between items-center mx-auto px-3 w-full max-w-7xl">
      <div class="flex flex-start items-center sm:basis-120 shrink">
        <a href={resolve('/')} class="pr-2">
          <Logo />
        </a>
        <div class="hidden sm:block w-full">
          <SearchField
            version="mini"
            onClear={clearQuery}
            onSubmit={() => {
              goto(`${resolve('/')}?q=${encodeURIComponent(search.query)}`)
            }}
          />
        </div>
      </div>

      <div class="inline-flex items-center space-x-0">
        <div class="block sm:hidden">
          <IconButton
            onClick={() => {
              goto(resolve('/'))
            }}
            title={i18n.t('go_to_search')}
            iconName="Search"
            iconSize={20}
          />
        </div>

        <LocaleSwitcher />

        <IconButton
          onClick={() => darkMode.toggle()}
          title={i18n.t('toggle_dark_mode')}
          iconName={darkMode.isActive ? 'LightMode' : 'DarkMode'}
          iconSize={20}
        />
        <IconButton onClick={openGitHub} title="GitHub" iconName="GitHub" iconSize={20} />
      </div>
    </div>
  </nav>
{/if}
