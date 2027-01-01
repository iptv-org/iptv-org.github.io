import { describe, test, expect } from 'vitest'
import path from 'node:path'
import { buildChannelData, buildChannelHistory } from '../../scripts/commands/channelBuilder'
import { indexDataset } from '../../scripts/commands/indexers'
import {
  buildBaseLocale,
  buildLocationHierarchy,
  formatLocationName
} from '../../scripts/commands/locales'
import type { SdkCollection, SdkDataset, TranslationMaps } from '../../scripts/commands/types'

function collection<T>(items: T[]): SdkCollection<T> {
  return { all: () => items }
}

function createMockDataset(): SdkDataset {
  return {
    channels: collection([
      {
        id: 'AndorraTV.ad',
        name: 'Andorra TV',
        country: 'AD',
        alt_names: ['ATV'],
        network: 'RTVA',
        owners: ['RTVA'],
        categories: ['general'],
        is_nsfw: false,
        launched: '1995-01-01',
        closed: '2020-01-01',
        replaced_by: 'AndorraTV2.ad',
        website: 'https://www.andorradifusio.ad/'
      },
      {
        id: 'AndorraTV2.ad',
        name: 'Andorra TV',
        country: 'AD',
        categories: ['general'],
        is_nsfw: false,
        launched: '2020-01-01'
      }
    ]),
    feeds: collection([
      {
        channel: 'AndorraTV.ad',
        id: 'SD',
        name: 'SD',
        is_main: true,
        broadcast_area: ['c/AD', 'ct/AD-07-AndorraLaVella'],
        languages: ['cat'],
        timezones: ['Europe/Andorra'],
        format: '576i'
      }
    ]),
    logos: collection([
      {
        channel: 'AndorraTV.ad',
        feed: null,
        in_use: true,
        tags: [],
        width: 512,
        height: 512,
        format: 'PNG',
        url: 'https://example.com/logo.png'
      }
    ]),
    streams: collection([
      {
        channel: 'AndorraTV.ad',
        feed: 'SD',
        url: 'https://example.com/stream.m3u8',
        label: 'Geo-blocked'
      }
    ]),
    guides: collection([
      {
        channel: 'AndorraTV.ad',
        feed: 'SD',
        site: 'epg.example.com',
        site_id: 'andorratv',
        site_name: 'EPG Example',
        lang: 'ca'
      }
    ]),
    blocklist: collection([
      {
        channel: 'AndorraTV.ad',
        reason: 'dmca',
        ref: 'https://github.com/iptv-org/iptv/issues/1234'
      }
    ]),
    categories: collection([
      { id: 'general', name: 'General', description: 'General channels' }
    ]),
    regions: collection([{ code: 'EUR', name: 'Europe' }]),
    countries: collection([{ code: 'AD', name: 'Andorra', flag: '🇦🇩' }]),
    languages: collection([{ code: 'cat', name: 'Catalan' }]),
    subdivisions: collection([{ code: 'AD-07', name: 'Andorra la Vella', country: 'AD' }]),
    cities: collection([
      {
        code: 'AD-07-AndorraLaVella',
        name: 'Andorra la Vella',
        country: 'AD',
        subdivision: 'AD-07'
      }
    ]),
    locales: collection([{ code: 'en', name: 'English', namespaces: [] }])
  }
}

function createEmptyTranslations(): TranslationMaps {
  return {
    channels: new Map(),
    feeds: new Map(),
    countries: new Map(),
    locations: new Map(),
    categories: new Map(),
    languages: new Map()
  }
}

describe('data compiler', () => {
  test('builds base locale and formats hierarchical location names', async () => {
    const dataset = createMockDataset()
    const baseLocale = await buildBaseLocale(dataset, path.join(process.cwd(), 'locales'))
    const hierarchy = buildLocationHierarchy(dataset)

    expect(baseLocale.countries.AD.name).toBe('Andorra')
    expect(baseLocale.categories.general.name).toBe('General')
    expect(formatLocationName('c/AD', baseLocale, hierarchy)).toBe('Andorra')
    expect(formatLocationName('ct/AD-07-AndorraLaVella', baseLocale, hierarchy)).toBe(
      'Andorra, Andorra la Vella, Andorra la Vella'
    )
  })

  test('indexes dataset and compiles channel, feed, stream fullTitle, and history', async () => {
    const dataset = createMockDataset()
    const allChannels = dataset.channels.all()
    const baseLocale = await buildBaseLocale(dataset, path.join(process.cwd(), 'locales'))
    const locationHierarchy = buildLocationHierarchy(dataset)
    const duplicateChannelIds = new Set(['AndorraTV.ad', 'AndorraTV2.ad'])
    const indexed = indexDataset(dataset, allChannels, baseLocale, duplicateChannelIds)

    const { indexStub, searchable, streams, detail } = buildChannelData(allChannels[0], {
      baseLocale,
      locationHierarchy,
      duplicateChannelIds,
      translations: createEmptyTranslations(),
      indexed
    })

    expect(indexStub.isBlocked).toBe(true)
    expect(indexStub.isClosed).toBe(true)
    expect(indexStub.blocklistRecords[0].refLabel).toBe('#1234')

    expect(detail.hasDuplicateName).toBe(true)
    expect(detail.pageUrl).toBe('https://iptv-org.github.io/channels/ad/AndorraTV')
    expect(detail.editUrl).toContain('https://github.com/iptv-org/database/issues/new?')
    expect(new URL(detail.editUrl).searchParams.get('title')).toBe('Edit: Andorra TV (Andorra)')
    expect(detail.logos[0].channelName).toBe('Andorra TV')
    expect(new URL(detail.logos[0].editUrl).searchParams.get('title')).toBe(
      'Edit: Andorra TV (Andorra) Logo'
    )
    expect(detail.feeds[0].streamId).toBe('AndorraTV.ad@SD')
    expect(detail.feeds[0].isBlocked).toBe(true)
    expect(detail.feeds[0].isClosed).toBe(true)
    expect(detail.feeds[0].pageUrl).toBe('https://iptv-org.github.io/channels/ad/AndorraTV#SD')
    expect(detail.feeds[0].addStreamUrl).toContain('https://github.com/iptv-org/iptv/issues/new?')
    expect(new URL(detail.feeds[0].addStreamUrl).searchParams.get('title')).toBe(
      'Add: Andorra TV (Andorra) SD'
    )
    expect(detail.feeds[0].streams[0].labels).toEqual(['Geo-blocked'])
    expect(detail.feeds[0].streams[0].feedId).toBe('SD')
    expect(detail.feeds[0].streams[0].feedName).toBe('SD')
    expect(detail.feeds[0].streams[0].channelName).toBe('Andorra TV')
    expect(detail.feeds[0].streams[0].editUrl).toContain(
      'https://github.com/iptv-org/iptv/issues/new?'
    )
    expect(new URL(detail.feeds[0].streams[0].editUrl).searchParams.get('title')).toBe(
      'Edit: Andorra TV (Andorra) SD'
    )

    expect(streams).toHaveLength(1)
    expect(streams[0].fullTitle).toBe('Andorra TV (Andorra) (576i) [Geo-blocked]')
    expect(streams[0].isMainFeed).toBe(true)
    expect(streams[0].verticalResolution).toBe(576)
    expect(streams[0].categories).toEqual(['general'])
    expect(streams[0].feedId).toBe('SD')
    expect(streams[0].channelName).toBe('Andorra TV')
    expect(streams[0].feedName).toBe('SD')

    expect(searchable._countryName).toBe('Andorra')
    expect(searchable._languageNames).toEqual(['Catalan'])

    const history = buildChannelHistory(allChannels[0], indexed)
    expect(history).toHaveLength(2)
    expect(history[0].type).toBe('channel')
    expect(history[1].type).toBe('channel')
  })

  test('channel-level streams have no feed', async () => {
    const dataset = createMockDataset()
    dataset.streams = collection([
      { channel: 'AndorraTV.ad', title: 'Andorra TV', url: 'https://example.com/stream.m3u8' }
    ])
    const channels = dataset.channels.all()
    const baseLocale = await buildBaseLocale(dataset, path.join(process.cwd(), 'locales'))
    const duplicateChannelIds = new Set<string>()
    const { detail } = buildChannelData(channels[0], {
      baseLocale,
      locationHierarchy: buildLocationHierarchy(dataset),
      duplicateChannelIds,
      translations: createEmptyTranslations(),
      indexed: indexDataset(dataset, channels, baseLocale, duplicateChannelIds)
    })

    expect(detail.streams[0].feedId).toBeNull()
    expect(detail.streams[0].feedName).toBeNull()
  })

  test('non-main feed streams include feed name in fullTitle', async () => {
    const dataset = createMockDataset()
    dataset.feeds = collection([
      {
        channel: 'AndorraTV.ad',
        id: 'HD',
        name: 'HD',
        is_main: false,
        format: '1080p'
      }
    ])
    dataset.streams = collection([
      {
        channel: 'AndorraTV.ad',
        feed: 'HD',
        url: 'https://example.com/hd.m3u8'
      }
    ])
    const channels = dataset.channels.all()
    const baseLocale = await buildBaseLocale(dataset, path.join(process.cwd(), 'locales'))
    const duplicateChannelIds = new Set<string>()
    const { streams } = buildChannelData(channels[0], {
      baseLocale,
      locationHierarchy: buildLocationHierarchy(dataset),
      duplicateChannelIds,
      translations: createEmptyTranslations(),
      indexed: indexDataset(dataset, channels, baseLocale, duplicateChannelIds)
    })

    expect(streams[0].isMainFeed).toBe(false)
    expect(streams[0].fullTitle).toBe('Andorra TV HD (1080p)')
  })
})
