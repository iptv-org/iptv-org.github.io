<script lang="ts">
  import { CopyLinkButton, Menu } from '$lib/components'
  import { toast } from '@zerodevx/svelte-toast'
  import type { SvelteComponent } from 'svelte'
  import type { Stream } from '$lib/types'
  import { i18n } from '$lib/i18n.svelte'

  interface Props {
    stream: Stream.Type
  }

  const { stream }: Props = $props()

  let menu: SvelteComponent
  function closeMenu() {
    if (menu) menu.close()
  }

  function onLinkCopy() {
    toast.push('Link copied to clipboard')
    closeMenu()
  }
</script>

<Menu bind:this={menu}>
  <CopyLinkButton url={stream.url} onCopy={onLinkCopy} />
  <Menu.Button
    url={stream.editUrl}
    label={i18n.t('edit')}
    iconName="Edit"
    external
    onClick={closeMenu}
  />
  <Menu.Button
    url={stream.reportUrl}
    label={i18n.t('report')}
    iconName="Alert"
    external
    onClick={closeMenu}
  />
</Menu>
