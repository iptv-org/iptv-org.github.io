import { SITE_ORIGIN } from '../../constants'
import type {
  ChannelDetail,
  ChannelIndexStub,
  CompiledLocale,
  FullStream,
  HistoryChannel,
  HistoryEntry,
  IndexedData,
  LocationHierarchy,
  NestedFeed,
  SdkChannel,
  SdkStream,
  SearchableChannel,
  TranslationMaps
} from './types'
import { formatLocationName } from './locales'
import { parseVerticalResolution } from './utils'

export interface ChannelBuildContext {
  baseLocale: CompiledLocale
  locationHierarchy: LocationHierarchy
  duplicateChannelIds: Set<string>
  translations: TranslationMaps
  indexed: IndexedData
}

export interface BuiltChannelResult {
  indexStub: ChannelIndexStub
  searchable: SearchableChannel
  streams: FullStream[]
  detail: ChannelDetail
}

function toHistoryChannel(c: SdkChannel, indexed: IndexedData): HistoryChannel {
  const [s, cnt] = c.id.split('.')
  const logos = indexed.channelLogos.get(c.id) || []
  const mainLogo = logos.find(l => l.in_use) || logos[0] || null

  return {
    id: c.id,
    name: c.name,
    country: c.country,
    uniqueName: `${c.name} (${c.country})`,
    launchedYear: c.launched ? String(c.launched).slice(0, 4) : null,
    closedYear: c.closed ? String(c.closed).slice(0, 4) : null,
    mainLogoUrl: mainLogo?.url || null,
    pagePath: `/channels/${cnt.toLowerCase()}/${s}`
  }
}

export function buildChannelHistory(targetCh: SdkChannel, indexed: IndexedData): HistoryEntry[] {
  const hasPrev = (indexed.edgesTo.get(targetCh.id)?.length ?? 0) > 0
  const hasNext = indexed.edgesFrom.has(targetCh.id)

  if (!hasPrev && !hasNext) {
    return []
  }

  const history: HistoryEntry[] = []
  const visited = new Set<string>([targetCh.id])

  let currPrevIds = (indexed.edgesTo.get(targetCh.id) || []).filter(id =>
    indexed.allChannelsById.has(id)
  )
  const prevSteps: HistoryEntry[] = []

  while (currPrevIds.length > 0) {
    const uniqueIds = currPrevIds.filter(id => !visited.has(id))
    if (uniqueIds.length === 0) break
    for (const id of uniqueIds) visited.add(id)

    if (uniqueIds.length === 1) {
      const prevCh = indexed.allChannelsById.get(uniqueIds[0])!
      prevSteps.unshift({
        key: `prev-${prevCh.id}`,
        type: 'channel',
        channel: toHistoryChannel(prevCh, indexed)
      })
    } else {
      prevSteps.unshift({
        key: `prev-group-${uniqueIds.join('-')}`,
        type: 'group',
        items: uniqueIds.map(id => {
          const prevCh = indexed.allChannelsById.get(id)!
          return {
            key: `prev-${prevCh.id}`,
            type: 'channel',
            channel: toHistoryChannel(prevCh, indexed)
          }
        })
      })
    }

    currPrevIds = uniqueIds.flatMap(id =>
      (indexed.edgesTo.get(id) || []).filter(pId => indexed.allChannelsById.has(pId))
    )
  }

  history.push(...prevSteps)
  history.push({
    key: `curr-${targetCh.id}`,
    type: 'channel',
    channel: toHistoryChannel(targetCh, indexed)
  })

  let nextId = indexed.edgesFrom.get(targetCh.id)
  while (nextId && indexed.allChannelsById.has(nextId) && !visited.has(nextId)) {
    visited.add(nextId)
    const nextCh = indexed.allChannelsById.get(nextId)!
    history.push({
      key: `next-${nextCh.id}`,
      type: 'channel',
      channel: toHistoryChannel(nextCh, indexed)
    })
    nextId = indexed.edgesFrom.get(nextCh.id)
  }

  return history.length > 1 ? history : []
}

function findPrimaryLogoUrl(
  chLogos: ReturnType<IndexedData['channelLogos']['get']>,
  rawFeeds: ReturnType<IndexedData['feedsByChannel']['get']>,
  chId: string,
  indexed: IndexedData
): string | null {
  const inUseChannelLogo = chLogos?.find(l => l.in_use)?.url
  if (inUseChannelLogo) return inUseChannelLogo

  if (rawFeeds) {
    for (const f of rawFeeds) {
      const fLogos = indexed.feedLogos.get(`${chId}:${f.id}`)
      const inUseFeedLogo = fLogos?.find(l => l.in_use)?.url
      if (inUseFeedLogo) return inUseFeedLogo
    }
  }

  return chLogos?.[0]?.url || null
}

function collectLocalizedTerms(
  ch: SdkChannel,
  streamIds: string[],
  broadcastAreaCodes: string[],
  languageCodes: string[],
  ctx: ChannelBuildContext
): string[] {
  const { translations, locationHierarchy } = ctx
  const localizedSet = new Set<string>()

  for (const t of translations.channels.get(ch.id) || []) localizedSet.add(t)
  for (const sid of streamIds) {
    for (const t of translations.feeds.get(sid) || []) localizedSet.add(t)
  }
  for (const t of translations.countries.get(ch.country) || []) localizedSet.add(t)
  for (const area of broadcastAreaCodes) {
    for (const t of translations.locations.get(area) || []) localizedSet.add(t)
    const meta = locationHierarchy[area]
    if (meta?.country) {
      for (const t of translations.countries.get(meta.country) || []) localizedSet.add(t)
    }
    if (meta?.subdivision) {
      const subKey = meta.subdivision.startsWith('s/')
        ? meta.subdivision
        : `s/${meta.subdivision}`
      for (const t of translations.locations.get(subKey) || []) localizedSet.add(t)
    }
  }
  for (const cat of ch.categories || []) {
    for (const t of translations.categories.get(cat) || []) localizedSet.add(t)
  }
  for (const lang of languageCodes) {
    for (const t of translations.languages.get(lang) || []) localizedSet.add(t)
  }

  // Remove strings already indexed in English fields to avoid bloat
  localizedSet.delete(ch.name)
  for (const alt of ch.alt_names || []) localizedSet.delete(alt)
  if (ch.network) localizedSet.delete(ch.network)
  for (const owner of ch.owners || []) localizedSet.delete(owner)

  return Array.from(localizedSet)
}

export function buildChannelData(ch: SdkChannel, ctx: ChannelBuildContext): BuiltChannelResult {
  const { baseLocale, locationHierarchy, duplicateChannelIds, indexed } = ctx

  const rawFeeds = indexed.feedsByChannel.get(ch.id) || []
  const chLogos = indexed.channelLogos.get(ch.id) || []
  const rawChStreams = indexed.channelStreams.get(ch.id) || []
  const chGuides = indexed.channelGuides.get(ch.id) || []

  const isClosed = Boolean(ch.closed || ch.replaced_by)
  const blocklistRecords = indexed.blocklistByChannel.get(ch.id) || []
  const isBlocked = blocklistRecords.length > 0

  const primaryLogo = findPrimaryLogoUrl(chLogos, rawFeeds, ch.id, indexed)
  const categoryNames = (ch.categories || []).map(id => baseLocale.categories[id]?.name ?? id)
  const hasDuplicateName = duplicateChannelIds.has(ch.id)
  const countryName = baseLocale.countries[ch.country]?.name || ch.country
  const formChannelName = hasDuplicateName ? `${ch.name} (${countryName})` : ch.name

  const streams: FullStream[] = []
  let streamCounter = 0

  function buildFullStream(
    rawStream: SdkStream,
    feedId: string | null,
    feedName?: string
  ): FullStream {
    const tvgId = feedId ? `${ch.id}@${feedId}` : ch.id
    const formStreamName = feedName ? `${formChannelName} ${feedName}` : formChannelName
    const labels = rawStream.labels?.length
      ? rawStream.labels
      : rawStream.label
        ? [rawStream.label]
        : []

    let fullTitle = rawStream.title
    if (rawStream.quality) fullTitle += ` (${rawStream.quality})`
    if (labels.length > 0) fullTitle += ` [${labels.join(', ')}]`

    const editParams = new URLSearchParams({
      labels: 'streams:edit',
      template: '2_streams_edit.yml',
      title: `Edit: ${formStreamName}`,
      stream_url: rawStream.url
    })
    const reportParams = new URLSearchParams({
      labels: 'streams:remove',
      template: '3_streams_report.yml',
      title: `Report: ${formStreamName}`,
      stream_url: rawStream.url
    })

    const fullStream: FullStream = {
      hash: `${ch.id}#${feedId || 'main'}#${streamCounter++}`,
      id: tvgId,
      channelId: ch.id,
      title: rawStream.title,
      fullTitle,
      url: rawStream.url,
      referrer: rawStream.referrer || null,
      userAgent: rawStream.user_agent || null,
      quality: rawStream.quality || null,
      verticalResolution: parseVerticalResolution(rawStream.quality),
      labels,
      logoUrl: primaryLogo || '',
      categories: categoryNames,
      editUrl: `https://github.com/iptv-org/iptv/issues/new?${editParams.toString()}`,
      reportUrl: `https://github.com/iptv-org/iptv/issues/new?${reportParams.toString()}`
    }

    streams.push(fullStream)
    return fullStream
  }

  const [slug, countrySlug] = ch.id.split('.')
  const chStreams = rawChStreams.map(s => buildFullStream(s, null))

  const allChannelLogos = [...chLogos]
  const allChannelGuides = [...chGuides]
  const languageSet = new Set<string>()
  const timezoneSet = new Set<string>()
  const broadcastAreaSet = new Set<string>()
  const videoFormatSet = new Set<string>()
  const feedNames: string[] = []
  const feedAltNameSet = new Set<string>()
  const streamIds: string[] = []

  const nestedFeeds: NestedFeed[] = rawFeeds.map(f => {
    const key = `${ch.id}:${f.id}`
    const fLogos = indexed.feedLogos.get(key) || []
    const fStreams = (indexed.feedStreams.get(key) || []).map(s => buildFullStream(s, f.id, f.name))
    const fGuides = indexed.feedGuides.get(key) || []

    allChannelLogos.push(...fLogos)
    allChannelGuides.push(...fGuides)
    for (const lang of f.languages || []) languageSet.add(lang)
    for (const tz of f.timezones || []) timezoneSet.add(tz)
    for (const area of f.broadcast_area || []) broadcastAreaSet.add(area)
    if (f.format) videoFormatSet.add(f.format)
    feedNames.push(f.name)
    for (const alt of f.alt_names || []) feedAltNameSet.add(alt)
    streamIds.push(`${ch.id}@${f.id}`)

    const streamId = `${ch.id}@${f.id}`
    const fullName = `${formChannelName} ${f.name}`

    const addLogoParams = new URLSearchParams({
      labels: 'logos:add',
      template: '07_logos_add.yml',
      title: `Add: ${fullName} Logo`,
      channel_id: ch.id,
      feed_id: f.id
    })
    const addStreamParams = new URLSearchParams({
      labels: 'streams:add',
      template: '1_streams_add.yml',
      title: `Add: ${fullName}`,
      stream_id: streamId
    })
    const requestLinkParams = new URLSearchParams({
      category: 'channel-search',
      title: fullName,
      stream_id: streamId
    })
    const editFeedParams = new URLSearchParams({
      labels: 'feeds:edit',
      template: '05_feeds_edit.yml',
      title: `Edit: ${fullName}`,
      feed_id: f.id,
      channel_id: ch.id
    })
    const removeFeedParams = new URLSearchParams({
      labels: 'feeds:remove',
      template: '06_feeds_remove.yml',
      title: `Remove: ${fullName}`,
      feed_id: f.id,
      channel_id: ch.id
    })

    return {
      id: f.id,
      channelId: ch.id,
      streamId,
      name: f.name,
      altNames: f.alt_names || [],
      isMain: Boolean(f.is_main),
      isBlocked,
      isClosed,
      broadcastArea: f.broadcast_area || [],
      timezones: f.timezones || [],
      languages: f.languages || [],
      format: f.format || null,
      mainLogo: fLogos.find(l => l.in_use) || fLogos[0] || null,
      logos: fLogos,
      hasLogos: fLogos.length > 0,
      streams: fStreams,
      guides: fGuides,
      hasStreams: fStreams.length > 0,
      streamsCount: fStreams.length,
      hasGuides: fGuides.length > 0,
      guidesCount: fGuides.length,
      pageUrl: new URL(`/channels/${countrySlug}/${slug}#${f.id}`, SITE_ORIGIN).toString(),
      addLogoUrl: `https://github.com/iptv-org/database/issues/new?${addLogoParams.toString()}`,
      addStreamUrl: `https://github.com/iptv-org/iptv/issues/new?${addStreamParams.toString()}`,
      requestLinkUrl: `https://github.com/iptv-org/iptv/discussions/new?${requestLinkParams.toString()}`,
      editUrl: `https://github.com/iptv-org/database/issues/new?${editFeedParams.toString()}`,
      removeUrl: `https://github.com/iptv-org/database/issues/new?${removeFeedParams.toString()}`
    }
  })

  const allLanguages = Array.from(languageSet)
  const uniqueName = `${ch.name} (${ch.country})`
  const addFeedUrl = `https://github.com/iptv-org/database/issues/new?${new URLSearchParams({
    labels: 'feeds:add',
    template: '04_feeds_add.yml',
    title: `Add: ${formChannelName} Feed`,
    channel_id: ch.id
  }).toString()}`
  const addStreamUrl = `https://github.com/iptv-org/iptv/issues/new?${new URLSearchParams({
    labels: 'streams:add',
    template: '1_streams_add.yml',
    title: `Add: ${formChannelName}`,
    stream_id: ch.id
  }).toString()}`
  const addLogoUrl = `https://github.com/iptv-org/database/issues/new?${new URLSearchParams({
    labels: 'logos:add',
    template: '07_logos_add.yml',
    title: `Add: ${formChannelName} Logo`,
    channel_id: ch.id
  }).toString()}`

  const indexStub: ChannelIndexStub = {
    id: ch.id,
    name: ch.name,
    hasDuplicateName,
    uniqueName,
    altNames: ch.alt_names || [],
    hasAltNames: (ch.alt_names || []).length > 0,
    countryCode: ch.country,
    categories: ch.categories || [],
    isNsfw: ch.is_nsfw,
    isClosed,
    closed: ch.closed || null,
    isBlocked,
    blocklistRecords,
    mainLogoUrl: primaryLogo,
    feedsCount: nestedFeeds.length,
    languages: allLanguages,
    streams: streams.map(s => ({
      hash: s.hash,
      channelId: s.channelId
    })),
    pagePath: `/channels/${countrySlug}/${slug}`,
    dataPath: `/data/channels/${ch.id}.json`,
    feedsPath: `/data/channels/${ch.id}.json`,
    logosPath: `/data/channels/${ch.id}.json`,
    addFeedUrl,
    addStreamUrl,
    addLogoUrl
  }

  const broadcastAreaCodes = Array.from(broadcastAreaSet)
  const broadcastAreaNames = broadcastAreaCodes.map(code =>
    formatLocationName(code, baseLocale, locationHierarchy)
  )

  const searchable: SearchableChannel = {
    id: ch.id,
    name: ch.name,
    alt_name: ch.alt_names || [],
    network: ch.network || '',
    owner: ch.owners || [],
    country: ch.country,
    category: ch.categories || [],
    launched: ch.launched || '',
    closed: ch.closed || '',
    replaced_by: ch.replaced_by || '',
    website: ch.website || '',
    is_nsfw: Boolean(ch.is_nsfw),
    is_closed: isClosed,
    is_blocked: isBlocked,
    feeds: rawFeeds.length,
    logos: allChannelLogos.length,
    streams: streams.length,
    guides: allChannelGuides.length,
    language: allLanguages,
    format: Array.from(videoFormatSet),
    timezone: Array.from(timezoneSet),
    broadcast_area: broadcastAreaCodes,
    _languageNames: allLanguages.map(code => baseLocale.languages[code]?.name || code),
    _countryName: baseLocale.countries[ch.country]?.name || ch.country,
    _guideSites: Array.from(new Set(allChannelGuides.map(g => g.site))),
    _guideSiteNames: Array.from(new Set(allChannelGuides.map(g => g.siteName))),
    _streamTitles: streams.map(s => s.title),
    _streamUrls: streams.map(s => s.url),
    _streamIds: streamIds,
    _feedNames: feedNames,
    _feedAltNames: Array.from(feedAltNameSet),
    _logoUrls: allChannelLogos.map(l => l.url),
    _broadcastAreaNames: broadcastAreaNames,
    _localized: collectLocalizedTerms(ch, streamIds, broadcastAreaCodes, allLanguages, ctx)
  }

  const history = buildChannelHistory(ch, indexed)

  const pageUrl = new URL(`/channels/${countrySlug}/${slug}`, SITE_ORIGIN).toString()
  const editUrl = `https://github.com/iptv-org/database/issues/new?${new URLSearchParams({
    labels: 'channels:edit',
    template: '02_channels_edit.yml',
    title: `Edit: ${formChannelName}`,
    id: ch.id
  }).toString()}`
  const removeUrl = `https://github.com/iptv-org/database/issues/new?${new URLSearchParams({
    labels: 'channels:remove',
    template: '03_channels_remove.yml',
    title: `Remove: ${formChannelName}`,
    id: ch.id
  }).toString()}`

  const detail: ChannelDetail = {
    id: ch.id,
    name: ch.name,
    hasDuplicateName,
    uniqueName,
    alt_names: ch.alt_names,
    network: ch.network,
    owners: ch.owners,
    country: ch.country,
    categories: ch.categories,
    is_nsfw: ch.is_nsfw,
    is_closed: isClosed,
    is_blocked: isBlocked,
    blocklistRecords,
    launched: ch.launched,
    closed: ch.closed,
    replaced_by: ch.replaced_by,
    website: ch.website,
    hasLogos: chLogos.length > 0,
    pageUrl,
    addFeedUrl,
    addStreamUrl,
    addLogoUrl,
    editUrl,
    removeUrl,
    logos: chLogos,
    streams: chStreams,
    guides: chGuides,
    feeds: nestedFeeds,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'TelevisionChannel',
      name: ch.name,
      alternateName: ch.alt_names || undefined,
      identifier: ch.id,
      url: pageUrl,
      image: primaryLogo || undefined,
      genre: categoryNames.length ? categoryNames : undefined,
      inLanguage: allLanguages.length ? allLanguages : undefined
    },
    hasHistory: history.length > 0,
    history
  }

  return { indexStub, searchable, streams, detail }
}
