<script lang="ts">
  import { IconButton, LocaleCard } from '$lib/components'
  import type { ModalContext } from '$lib/stores/modal.svelte'
  import { i18n } from '$lib/stores/i18n.svelte'
  import { getContext } from 'svelte'

  const modal = getContext<ModalContext>('modal')

  function openLocaleModal() {
    modal.open(LocaleCard, {
      onClose: () => modal.close()
    })
  }
</script>

<IconButton
  onClick={openLocaleModal}
  size={36}
  title={i18n.t('language')}
  iconName="Language"
  iconSize={20}
/>
