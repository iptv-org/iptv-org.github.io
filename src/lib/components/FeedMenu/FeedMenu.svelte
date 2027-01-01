<script lang="ts">
  import { CopyLinkButton, Menu } from '$lib/components'
  import { toast } from '@zerodevx/svelte-toast'
  import { i18n } from '$lib/i18n.svelte'
  import type { SvelteComponent } from 'svelte'
  import type { Feed } from '$lib/types'

  interface Props {
    feed: Feed.Type
  }

  const { feed }: Props = $props()

  let menu: SvelteComponent
  function closeMenu() {
    if (menu) menu.close()
  }

  function onLinkCopy() {
    toast.push(i18n.t('link_copied'))
    closeMenu()
  }
</script>

<Menu bind:this={menu}>
  <CopyLinkButton url={feed.pageUrl} onCopy={onLinkCopy} />
  {#if !feed.hasLogos}
    <Menu.Button
      url={feed.addLogoUrl}
      label={i18n.t('add_logo')}
      iconName="Image"
      external
      onClick={closeMenu}
    />
  {/if}
  {#if !feed.hasStreams && !feed.isBlocked && !feed.isClosed}
    <Menu.Button
      url={feed.addStreamUrl}
      label={i18n.t('add_stream')}
      iconName="Stream"
      external
      onClick={closeMenu}
    />
  {/if}
  {#if !feed.hasStreams && !feed.isBlocked && !feed.isClosed}
    <Menu.Button
      url={feed.requestLinkUrl}
      label={i18n.t('request_stream')}
      iconName="Request"
      external
      onClick={closeMenu}
    />
  {/if}
  <Menu.Button
    url={feed.editUrl}
    label={i18n.t('edit')}
    iconName="Edit"
    external
    onClick={closeMenu}
  />
  <Menu.Button
    url={feed.removeUrl}
    label={i18n.t('remove')}
    iconName="Remove"
    external
    onClick={closeMenu}
  />
</Menu>
