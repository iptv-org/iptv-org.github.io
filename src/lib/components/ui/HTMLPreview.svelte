<script lang="ts">
  import { SvelteURLSearchParams } from 'svelte/reactivity'
  import { resolve } from '$app/paths'
  import type {
    HTMLPreviewExternalLink,
    HTMLPreviewString,
    HTMLPreviewLink,
    HTMLPreviewImage,
    HTMLPreviewField
  } from '$lib/types/htmlPreview'

  interface Props {
    fieldset: HTMLPreviewField[]
    onClick?: () => void
  }

  const { fieldset, onClick }: Props = $props()

  function getSearchUrl(query: string): string {
    const searchParams = new SvelteURLSearchParams()
    searchParams.set('q', query)
    return `${resolve('/')}?${searchParams.toString()}`
  }
</script>

{#snippet renderLink(value: HTMLPreviewLink)}
  <a
    href={getSearchUrl(value.query)}
    onclick={onClick}
    class="underline hover:text-blue-400"
    title={value.query}
  >
    {value.label}
  </a>
{/snippet}

{#snippet renderString(value: HTMLPreviewString)}
  <span class="wrap-break-word" title={value.title}>{value.text}</span>
{/snippet}

<table class="table-fixed w-full">
  <tbody>
    {#each fieldset as field (field.name)}
      {#if field}
        <tr>
          <td class="align-top w-[135px] sm:w-[200px]">
            <div
              class="flex pr-5 pb-3 text-sm text-gray-500 whitespace-nowrap dark:text-gray-400 lowercase"
            >
              {field.name}
            </div>
          </td>
          <td class="align-top w-full overflow-hidden">
            <div class="pb-3 text-sm text-gray-900 dark:text-gray-100">
              {#if field.type === 'image'}
                {@const img = field.value as HTMLPreviewImage}
                <img
                  src={img.src}
                  alt={img.alt}
                  title={img.title}
                  referrerpolicy="no-referrer"
                  class="border rounded-sm overflow-hidden border-gray-200 bg-[#e6e6e6]"
                />
              {:else if field.type === 'link'}
                <div class="truncate">
                  {@render renderLink(field.value as HTMLPreviewLink)}
                </div>
              {:else if field.type === 'link[]'}
                <div class="overflow-hidden text-ellipsis">
                  {#each field.value as HTMLPreviewLink[] as value, index (value)}
                    {#if index > 0}<br />{/if}
                    {@render renderLink(value)}
                  {/each}
                </div>
              {:else if field.type === 'external_link'}
                {@const ext = field.value as HTMLPreviewExternalLink}
                <div class="truncate">
                  <a
                    href={ext.href}
                    class="underline hover:text-blue-400"
                    target="_blank"
                    rel="noopener noreferrer external"
                    title={ext.title}>{ext.label}</a
                  >
                </div>
              {:else if field.type === 'string[]'}
                <div class="overflow-hidden text-ellipsis">
                  {#each field.value as HTMLPreviewString[] as value, index (value)}
                    {#if index > 0}<br />{/if}
                    {@render renderString(value)}
                  {/each}
                </div>
              {:else if field.type === 'string'}
                {@render renderString(field.value as HTMLPreviewString)}
              {/if}
            </div>
          </td>
        </tr>
      {/if}
    {/each}
  </tbody>
</table>
