import type { HTMLPreviewField } from '$lib/types/htmlPreview'

export type Type = {
  hash: string
  id: string
  channelId: string
  feedId: string | null
  channelName?: string
  feedName?: string | null
  fullTitle: string
  verticalResolution: number
  url: string
  title: string
  referrer: string | null
  userAgent: string | null
  quality: string | null
  label?: string
  labels?: string[]
  countryCode?: string
  editUrl?: string
  reportUrl?: string
  logoUrl?: string
  categories?: string[]
  fieldset?: HTMLPreviewField[]
}

export type Snippet = {
  channelId: string
  hash: string
}
