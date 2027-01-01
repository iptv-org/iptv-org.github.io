import type { HTMLPreviewField } from '$lib/types/htmlPreview'

export type Type = {
  hash: string
  channelId: string
  feedId: string
  site: string
  siteName: string
  siteId: string
  lang: string
  url: string
  streamId: string
  fieldset?: HTMLPreviewField[]
}
