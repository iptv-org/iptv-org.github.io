<script lang="ts">
  import { CopyLinkButton, Menu } from '$lib/components'
  import { toast } from '@zerodevx/svelte-toast'
  import { i18n } from '$lib/i18n.svelte'
  import type { SvelteComponent } from 'svelte'
  import type { Channel } from '$lib/types'

  interface Props {
    channel: Channel.Type
  }

  const { channel }: Props = $props()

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
  <CopyLinkButton url={channel.pageUrl} onCopy={onLinkCopy} />
  {#if !channel.hasLogos}
    <Menu.Button
      url={channel.addLogoUrl || ''}
      label={i18n.t('add_logo')}
      iconName="Image"
      external
      onClick={closeMenu}
    />
  {/if}
  <Menu.Button
    url={channel.editUrl || ''}
    label={i18n.t('edit')}
    iconName="Edit"
    external
    onClick={closeMenu}
  />
  <Menu.Button
    url={channel.removeUrl}
    label={i18n.t('remove')}
    iconName="Remove"
    external
    onClick={closeMenu}
  />
</Menu>
