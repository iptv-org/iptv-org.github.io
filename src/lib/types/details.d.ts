export type DetailsLink = { label: string; query: string }
export type DetailsExternalLink = { label: string; title?: string; href: string }
export type DetailsString = { text: string | number; title?: string }
export type DetailsField = {
  name: string
  type: 'link' | 'link[]' | 'external_link' | 'string[]' | 'string'
  value:
    | DetailsLink
    | DetailsLink[]
    | DetailsExternalLink
    | DetailsString[]
    | DetailsString
}
