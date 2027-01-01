import type {
  BlocklistItem,
  CleanGuide,
  CleanLogo,
  CompiledLocale,
  IndexedData,
  SdkChannel,
  SdkDataset,
  SdkFeed,
  SdkStream
} from './types'
import { buildUrl, getRefLabel, pushToMap } from './utils'
import { sortLogos } from '../../src/lib/utils/logos'

const DB_ISSUES_URL = 'https://github.com/iptv-org/database/issues/new'

export function indexDataset(
  baseData: SdkDataset,
  allChannels: SdkChannel[],
  baseLocale: CompiledLocale,
  duplicateChannelIds: Set<string>
): IndexedData {
  const allChannelsById = new Map<string, SdkChannel>()
  const edgesTo = new Map<string, string[]>()
  const edgesFrom = new Map<string, string>()

  for (const ch of allChannels) {
    allChannelsById.set(ch.id, ch)
    if (!ch.replaced_by) continue

    const target = ch.replaced_by.split('@')[0]
    if (target === ch.id) continue

    edgesFrom.set(ch.id, target)
    pushToMap(edgesTo, target, ch.id)
  }

  const blocklistByChannel = new Map<string, BlocklistItem[]>()
  for (const record of baseData.blocklist.all()) {
    pushToMap(blocklistByChannel, record.channel, {
      reason: record.reason,
      ref: record.ref,
      refLabel: getRefLabel(record.ref)
    })
  }

  const feedsByChannel = new Map<string, SdkFeed[]>()
  const feedByKey = new Map<string, SdkFeed>()
  for (const feed of baseData.feeds.all()) {
    pushToMap(feedsByChannel, feed.channel, feed)
    feedByKey.set(`${feed.channel}:${feed.id}`, feed)
  }

  const channelLogos = new Map<string, CleanLogo[]>()
  const feedLogos = new Map<string, CleanLogo[]>()
  const logos = baseData.logos.all().map(logo => ({
    ...logo,
    isMainFeed: Boolean(feedByKey.get(`${logo.channel}:${logo.feed}`)?.is_main)
  }))
  for (const logo of sortLogos(logos)) {
    const feedParam = logo.feed ? `@${logo.feed}` : ''
    const streamId = `${logo.channel}${feedParam}`
    const ch = allChannelsById.get(logo.channel)
    const countryName = ch ? baseLocale.countries[ch.country]?.name || ch.country : ''
    const channelLabel = ch
      ? duplicateChannelIds.has(ch.id)
        ? `${ch.name} (${countryName})`
        : ch.name
      : logo.channel
    const feed = logo.feed ? feedByKey.get(`${logo.channel}:${logo.feed}`) : undefined
    const displayName = feed ? `${channelLabel} ${feed.name}` : channelLabel

    const cleanLogo: CleanLogo = {
      hash: `${streamId}#${logo.url}`,
      streamId,
      channel: logo.channel,
      channelName: ch?.name ?? logo.channel,
      feed: logo.feed || null,
      isMainFeed: logo.isMainFeed,
      feedName: feed?.name ?? null,
      in_use: logo.in_use,
      tags: logo.tags,
      width: logo.width,
      height: logo.height,
      format: logo.format,
      url: logo.url,
      editUrl: buildUrl(DB_ISSUES_URL, {
        labels: 'logos:edit',
        template: '08_logos_edit.yml',
        title: `Edit: ${displayName} Logo`,
        feed_id: logo.feed || '',
        channel_id: logo.channel,
        logo_url: logo.url
      }),
      removeUrl: buildUrl(DB_ISSUES_URL, {
        labels: 'logos:remove',
        template: '09_logos_remove.yml',
        title: `Remove: ${displayName} Logo`,
        feed_id: logo.feed || '',
        channel_id: logo.channel,
        logo_url: logo.url
      })
    }

    if (logo.feed) {
      pushToMap(feedLogos, `${logo.channel}:${logo.feed}`, cleanLogo)
    } else {
      pushToMap(channelLogos, logo.channel, cleanLogo)
    }
  }

  const channelStreams = new Map<string, SdkStream[]>()
  const feedStreams = new Map<string, SdkStream[]>()
  for (const stream of baseData.streams.all()) {
    if (!stream.channel) continue
    if (stream.feed) {
      pushToMap(feedStreams, `${stream.channel}:${stream.feed}`, stream)
    } else {
      pushToMap(channelStreams, stream.channel, stream)
    }
  }

  const channelGuides = new Map<string, CleanGuide[]>()
  const feedGuides = new Map<string, CleanGuide[]>()
  for (const guide of baseData.guides.all()) {
    if (!guide.channel) continue
    const cleanGuide: CleanGuide = {
      hash: `${guide.channel}@${guide.feed || ''}#${guide.site}#${guide.site_id}#${guide.lang}`,
      channel: guide.channel,
      feed: guide.feed || null,
      site: guide.site,
      siteId: guide.site_id,
      siteName: guide.site_name,
      lang: guide.lang,
      url: `https://${guide.site}`
    }

    if (guide.feed) {
      pushToMap(feedGuides, `${guide.channel}:${guide.feed}`, cleanGuide)
    } else {
      pushToMap(channelGuides, guide.channel, cleanGuide)
    }
  }

  return {
    allChannelsById,
    edgesTo,
    edgesFrom,
    blocklistByChannel,
    feedsByChannel,
    channelLogos,
    feedLogos,
    channelStreams,
    feedStreams,
    channelGuides,
    feedGuides
  }
}
