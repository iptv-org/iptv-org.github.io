<script lang="ts">
  import { SvelteURLSearchParams } from 'svelte/reactivity'
  import { resolve } from '$app/paths'
  import type {
    DetailsExternalLink,
    DetailsString,
    DetailsLink,
    DetailsField
  } from '$lib/types/details'

  interface Props {
    fieldset: DetailsField[]
    onClick?: () => void
  }

  const { fieldset, onClick }: Props = $props()

  function getSearchUrl(query: string): string {
    const searchParams = new SvelteURLSearchParams()
    searchParams.set('q', query)
    return `${resolve('/')}?${searchParams.toString()}`
  }
</script>

{#snippet renderExternalLink(ext: DetailsExternalLink)}
  <div class="truncate">
    <a
      href={ext.href}
      class="underline hover:text-blue-400"
      target="_blank"
      rel="noopener noreferrer external"
      title={ext.title}>{ext.label}</a
    >
  </div>
{/snippet}

{#snippet renderLink(value: DetailsLink)}
  <a
    href={getSearchUrl(value.query)}
    onclick={onClick}
    class="underline hover:text-blue-400"
    title={value.query}
  >
    {value.label}
  </a>
{/snippet}

{#snippet renderString(value: DetailsString)}
  <span class="wrap-break-word" title={value.title}>{value.text}</span>
{/snippet}

<table class="table-fixed w-full">
  <tbody>
    {#each fieldset as field (field.name)}
      {#if field}
        <tr>
          <td class="align-top w-34 sm:w-50">
            <div
              class="flex pr-3 sm:pr-5 pb-3 text-sm text-gray-500 sm:whitespace-nowrap dark:text-gray-400 lowercase"
            >
              {field.name}
            </div>
          </td>
          <td class="align-top w-full overflow-hidden">
            <div class="pb-3 text-sm text-gray-900 dark:text-gray-100">
              {#if field.type === 'link'}
                <div class="truncate">
                  {@render renderLink(field.value as DetailsLink)}
                </div>
              {:else if field.type === 'link[]'}
                <div class="overflow-hidden text-ellipsis">
                  {#each field.value as DetailsLink[] as value, index (value)}
                    {#if index > 0}<br />{/if}
                    {@render renderLink(value)}
                  {/each}
                </div>
              {:else if field.type === 'external_link'}
                {@render renderExternalLink(field.value as DetailsExternalLink)}
              {:else if field.type === 'string[]'}
                <div class="overflow-hidden text-ellipsis">
                  {#each field.value as DetailsString[] as value, index (value)}
                    {#if index > 0}<br />{/if}
                    {@render renderString(value)}
                  {/each}
                </div>
              {:else if field.type === 'string'}
                {@render renderString(field.value as DetailsString)}
              {/if}
            </div>
          </td>
        </tr>
      {/if}
    {/each}
  </tbody>
</table>
