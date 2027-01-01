export interface SdkChannel {
  id: string
  name: string
  country: string
  alt_names?: string[]
  network?: string | null
  owners?: string[]
  categories?: string[]
  is_nsfw: boolean
  launched?: string | null
  closed?: string | null
  replaced_by?: string | null
  website?: string | null
}

export interface SdkFeed {
  channel: string
  id: string
  name: string
  alt_names?: string[]
  is_main: boolean
  broadcast_area?: string[]
  languages?: string[]
  timezones?: string[]
  format?: string | null
}

export interface SdkLogo {
  channel: string
  feed?: string | null
  in_use: boolean
  tags: string[]
  width: number
  height: number
  format: string | null
  url: string
}

export interface SdkStream {
  channel: string | null
  feed?: string | null
  title: string
  url: string
  referrer?: string | null
  user_agent?: string | null
  quality?: string | null
  label?: string | null
  labels?: string[]
}

export interface SdkGuide {
  channel: string | null
  feed?: string | null
  site: string
  site_id: string
  site_name: string
  lang: string
}

export interface SdkBlocklistRecord {
  channel: string
  reason: string
  ref: string
}

export interface SdkCategory {
  id: string
  name: string
  description: string
}

export interface SdkRegion {
  code: string
  name: string
}

export interface SdkCountry {
  code: string
  name: string
  flag: string
}

export interface SdkLanguage {
  code: string
  name: string
}

export interface SdkSubdivision {
  code: string
  name: string
  country: string
}

export interface SdkCity {
  code: string
  name: string
  country: string
  subdivision?: string | null
}

export interface SdkLocale {
  code: string
  name: string
  namespaces?: string[]
}

export interface SdkCollection<T> {
  all(): T[]
}

export interface SdkDataset {
  channels: SdkCollection<SdkChannel>
  feeds: SdkCollection<SdkFeed>
  logos: SdkCollection<SdkLogo>
  streams: SdkCollection<SdkStream>
  guides: SdkCollection<SdkGuide>
  blocklist: SdkCollection<SdkBlocklistRecord>
  categories: SdkCollection<SdkCategory>
  regions: SdkCollection<SdkRegion>
  countries: SdkCollection<SdkCountry>
  languages: SdkCollection<SdkLanguage>
  subdivisions: SdkCollection<SdkSubdivision>
  cities: SdkCollection<SdkCity>
  locales: SdkCollection<SdkLocale>
}

export interface CompiledLocale {
  ui: Record<string, string>
  categories: Record<string, { name: string; description: string }>
  regions: Record<string, { name: string }>
  countries: Record<string, { name: string; flag: string }>
  languages: Record<string, { name: string }>
  locations: Record<string, string>
  channels: Record<string, string | string[]>
  feeds?: Record<string, string | string[]>
  locales: Record<string, string>
}

export interface LocaleManifestEntry {
  code: string
  name: string
}

export interface LocationMeta {
  country?: string
  subdivision?: string | null
}

export type LocationHierarchy = Record<string, LocationMeta>

export interface TranslationMaps {
  channels: Map<string, Set<string>>
  feeds: Map<string, Set<string>>
  countries: Map<string, Set<string>>
  locations: Map<string, Set<string>>
  categories: Map<string, Set<string>>
  languages: Map<string, Set<string>>
}

export interface BlocklistItem {
  reason: string
  ref: string
  refLabel: string
}

export interface CleanLogo {
  hash: string
  streamId: string
  channel: string
  channelName: string
  feed: string | null
  isMainFeed: boolean
  feedName: string | null
  in_use: boolean
  tags: string[]
  width: number
  height: number
  format: string | null
  url: string
  editUrl: string
  removeUrl: string
}

export interface CleanGuide {
  hash: string
  channel: string
  feed: string | null
  site: string
  siteId: string
  siteName: string
  lang: string
  url: string
}

export interface FullStream {
  hash: string
  id: string
  channelId: string
  channelName: string
  feedId: string | null
  feedName: string | null
  title: string
  fullTitle: string
  url: string
  referrer: string | null
  userAgent: string | null
  quality: string | null
  verticalResolution: number
  labels: string[]
  logoUrl: string
  categories: string[]
  editUrl: string
  reportUrl: string
}

export interface StreamIndexItem {
  hash: string
  id: string
  channelId: string
  feedId: string | null
  title: string
  channelName: string
  feedName: string | null
  quality: string | null
  labels: string[]
  fullTitle: string
  url: string
  referrer: string | null
  userAgent: string | null
  verticalResolution: number
  logoUrl: string
  categories: string[]
}

export interface NestedFeed {
  id: string
  channelId: string
  streamId: string
  name: string
  altNames: string[]
  isMain: boolean
  isBlocked: boolean
  isClosed: boolean
  broadcastArea: string[]
  timezones: string[]
  languages: string[]
  format: string | null
  mainLogo: CleanLogo | null
  logos: CleanLogo[]
  hasLogos: boolean
  streams: FullStream[]
  guides: CleanGuide[]
  hasStreams: boolean
  streamsCount: number
  hasGuides: boolean
  guidesCount: number
  pageUrl: string
  addLogoUrl: string
  addStreamUrl: string
  requestLinkUrl: string
  editUrl: string
  removeUrl: string
}

export interface HistoryChannel {
  id: string
  name: string
  country: string
  uniqueName: string
  launchedYear: string | null
  closedYear: string | null
  mainLogoUrl: string | null
  pagePath: string
}

export type HistoryEntry =
  | {
      key: string
      type: 'channel'
      channel: HistoryChannel
    }
  | {
      key: string
      type: 'group'
      items: Array<{
        key: string
        type: 'channel'
        channel: HistoryChannel
      }>
    }

export interface ChannelIndexStub {
  id: string
  name: string
  altNames: string[]
  countryCode: string
  isClosed: boolean
  closed: string | null
  isBlocked: boolean
  blocklistRecords: BlocklistItem[]
  mainLogoUrl: string | null
  feedsCount: number
  streams: Array<{ hash: string; channelId: string }>
  pagePath: string
  dataPath: string
}

export interface SearchableChannel {
  id: string
  name: string
  alt_name: string[]
  network: string
  owner: string[]
  country: string
  category: string[]
  launched: string
  closed: string
  replaced_by: string
  website: string
  is_nsfw: boolean
  is_closed: boolean
  is_blocked: boolean
  feeds: number
  logos: number
  streams: number
  guides: number
  language: string[]
  format: string[]
  timezone: string[]
  broadcast_area: string[]
  _languageNames: string[]
  _countryName: string
  _guideSites: string[]
  _guideSiteNames: string[]
  _streamTitles: string[]
  _streamUrls: string[]
  _streamIds: string[]
  _feedNames: string[]
  _feedAltNames: string[]
  _logoUrls: string[]
  _broadcastAreaNames: string[]
  _localized: string[]
}

export interface ChannelDetail {
  id: string
  name: string
  hasDuplicateName: boolean
  uniqueName: string
  alt_names?: string[]
  network?: string | null
  owners?: string[]
  country: string
  categories?: string[]
  is_nsfw: boolean
  is_closed: boolean
  is_blocked: boolean
  blocklistRecords: BlocklistItem[]
  launched?: string | null
  closed?: string | null
  replaced_by?: string | null
  website?: string | null
  hasLogos: boolean
  pageUrl: string
  addFeedUrl: string
  addStreamUrl: string
  addLogoUrl: string
  editUrl: string
  removeUrl: string
  logos: CleanLogo[]
  streams: FullStream[]
  guides: CleanGuide[]
  feeds: NestedFeed[]
  structuredData: {
    '@context': string
    '@type': string
    name: string
    alternateName: string[] | undefined
    identifier: string
    url: string
    image: string | undefined
    genre: string[] | undefined
    inLanguage: string[] | undefined
  }
  hasHistory: boolean
  history: HistoryEntry[]
}

export interface IndexedData {
  allChannelsById: Map<string, SdkChannel>
  edgesTo: Map<string, string[]>
  edgesFrom: Map<string, string>
  blocklistByChannel: Map<string, BlocklistItem[]>
  feedsByChannel: Map<string, SdkFeed[]>
  channelLogos: Map<string, CleanLogo[]>
  feedLogos: Map<string, CleanLogo[]>
  channelStreams: Map<string, SdkStream[]>
  feedStreams: Map<string, SdkStream[]>
  channelGuides: Map<string, CleanGuide[]>
  feedGuides: Map<string, CleanGuide[]>
}
