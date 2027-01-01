<script lang="ts">
  import { SvelteToast } from '@zerodevx/svelte-toast'

  const toastOptions = {
    duration: 5000,
    reversed: true,
    intro: { x: -192 },
    dismissable: false,
    classes: ['custom']
  }
</script>

<div class="text-sm">
  <SvelteToast options={toastOptions} />
</div>

<style>
  :root {
    --toastContainerTop: auto;
    --toastContainerRight: auto;
    --toastContainerBottom: 2rem;
    --toastContainerLeft: 1rem;
  }

  :global(.custom) {
    --toastMinHeight: auto;
    --toastBackground: #1e232f;
    --toastMsgPadding: 12px 12px;
    --toastBarHeight: 0;
    --toastBorderRadius: 0.375rem;
  }
</style>
