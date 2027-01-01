<script lang="ts">
  import { IconButton, CodeBlock, Card } from '$lib/components'
  import { i18n } from '$lib/stores/i18n.svelte'

  interface Props {
    onClose?: () => void
  }

  const { onClose = () => {} }: Props = $props()

  const examples = $derived([
    { query: 'cat', result: i18n.t('syntax_cat') },
    { query: 'cat dog', result: i18n.t('syntax_and') },
    { query: 'cat,dog', result: i18n.t('syntax_or') },
    { query: 'name:"Nat Geo"', result: i18n.t('syntax_name') },
    { query: 'name:cat -owner:dog', result: i18n.t('syntax_exclude') },
    { query: 'alt_name:חינוכית', result: i18n.t('syntax_alt_name') },
    { query: 'network:ABC', result: i18n.t('syntax_network') },
    { query: 'owner:/^$/', result: i18n.t('syntax_owner_empty') },
    { query: 'country:GY', result: i18n.t('syntax_country') },
    { query: 'broadcast_area:c/CV', result: i18n.t('syntax_broadcast_area') },
    { query: 'timezone:Asia/Kabul', result: i18n.t('syntax_timezone') },
    { query: 'language:fra', result: i18n.t('syntax_language') },
    { query: 'category:news', result: i18n.t('syntax_category') },
    { query: 'format:1080p', result: i18n.t('syntax_format') },
    { query: 'website:/./', result: i18n.t('syntax_website') },
    { query: 'is_nsfw:true', result: i18n.t('syntax_is_nsfw') },
    { query: 'is_closed:true', result: i18n.t('syntax_is_closed') },
    { query: 'is_blocked:true', result: i18n.t('syntax_is_blocked') },
    { query: 'feeds:>1', result: i18n.t('syntax_feeds') },
    { query: 'logos:0', result: i18n.t('syntax_logos') },
    { query: 'streams:<2', result: i18n.t('syntax_streams') },
    { query: 'guides:>0', result: i18n.t('syntax_guides') }
  ])
</script>

<Card>
  {#snippet headerLeft()}
    <div class="text-l font-medium text-gray-800 dark:text-white inline-flex items-center">
      {i18n.t('search_syntax')}
    </div>
  {/snippet}
  {#snippet headerRight()}
    <div>
      <IconButton onClick={onClose} iconName="Close" iconSize={20} title={i18n.t('close')} />
    </div>
  {/snippet}
  {#snippet body()}
    <div class="text-gray-800 dark:text-white pt-2.5 w-full">
      {#each examples as example (example.query)}
        <div
          class="border-t border-gray-200 dark:border-gray-700 py-5 w-full flex flex-col items-start gap-2 px-5"
        >
          <CodeBlock>{example.query}</CodeBlock>
          <div class="px-1">{example.result}</div>
        </div>
      {/each}
    </div>
  {/snippet}
</Card>
