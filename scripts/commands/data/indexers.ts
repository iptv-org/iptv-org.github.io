import type {
  BlocklistItem,
  CleanGuide,
  CleanLogo,
  IndexedData,
  SdkChannel,
  SdkDataset,
  SdkFeed,
  SdkStream
} from './types'
import { getRefLabel, pushToMap } from './utils'

export function indexDataset(baseData: SdkDataset, allChannels: SdkChannel[]): IndexedData {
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
  for (const feed of baseData.feeds.all()) {
    pushToMap(feedsByChannel, feed.channel, feed)
  }

  const channelLogos = new Map<string, CleanLogo[]>()
  const feedLogos = new Map<string, CleanLogo[]>()
  for (const logo of baseData.logos.all()) {
    const encodedUrl = encodeURIComponent(logo.url)
    const feedParam = logo.feed ? `&feed_id=${logo.feed}` : ''
    const streamId = logo.feed ? `${logo.channel}@${logo.feed}` : logo.channel
    const cleanLogo: CleanLogo = {
      hash: `${streamId}#${logo.url}`,
      streamId,
      channel: logo.channel,
      feed: logo.feed || null,
      in_use: logo.in_use,
      tags: logo.tags,
      width: logo.width,
      height: logo.height,
      format: logo.format,
      url: logo.url,
      editUrl: `https://github.com{logo.channel}${feedParam}&logo_url=${encodedUrl}`,
      removeUrl: `https://github.com{logo.channel}${feedParam}&logo_url=${encodedUrl}`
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
