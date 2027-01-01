<script lang="ts">
  import { Modal, Toast } from '$lib/components'
  import type { Snippet } from 'svelte'
  import '../app.css'

  interface Props {
    children?: Snippet
  }

  let { children }: Props = $props()
</script>

<svelte:head>
  <script>
    if (document) {
      const prefersColorScheme = window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      const mode = localStorage.theme || prefersColorScheme
      if (mode === 'dark') {
        document.documentElement.classList.add('dark')
        document.documentElement.style.colorScheme = 'dark'
      } else {
        document.documentElement.classList.remove('dark')
        document.documentElement.style.colorScheme = 'light'
      }
    }
  </script>
</svelte:head>

<Modal>
  {@render children?.()}
</Modal>

<Toast />
