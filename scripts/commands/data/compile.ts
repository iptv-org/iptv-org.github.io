import fs from 'node:fs/promises'
import path from 'node:path'
import sdk from '@iptv-org/sdk'
import cliProgress from 'cli-progress'

const ROOT_DIR = process.cwd()
const LOCALES_SRC_DIR = path.join(ROOT_DIR, 'locales')
const OUTPUT_DIR = path.join(ROOT_DIR, 'static', 'data')
const LOCALES_OUT_DIR = path.join(OUTPUT_DIR, 'locales')
const CHANNELS_OUT_DIR = path.join(OUTPUT_DIR, 'channels')
const API_BASE_URL = 'https://iptv-org.github.io/api'

interface CompiledLocale {
  ui: Record<string, string>
  categories: Record<string, { name: string; description: string }>
  regions: Record<string, { name: string }>
  countries: Record<string, { name: string; flag: string }>
  languages: Record<string, { name: string }>
  locations: Record<string, string>
  channels: Record<string, string | string[]>
  feeds: Record<string, string | string[]>
  locales: Record<string, string>
}

const allChannelTranslations = new Map<string, Set<string>>() // channelId -> Set of names/alt_names/network/owners
const allFeedTranslations = new Map<string, Set<string>>() // "channelId@feedId" -> Set of names/alt_names
const allCountryTranslations = new Map<string, Set<string>>() // countryCode -> Set of country names
const allLocationTranslations = new Map<string, Set<string>>() // "c/BE", "s/...", "ct/...", "r/..." -> Set of names
const allCategoryTranslations = new Map<string, Set<string>>() // categoryId -> Set of category names
const allLanguageTranslations = new Map<string, Set<string>>() // langCode -> Set of language names

function addTerm(map: Map<string, Set<string>>, key: string, value: unknown) {
  if (!key) return
  if (typeof value === 'string' && value.trim()) {
    let set = map.get(key)
    if (!set) {
      set = new Set()
      map.set(key, set)
    }
    set.add(value.trim())
  } else if (Array.isArray(value)) {
    for (const item of value) addTerm(map, key, item)
  }
}

async function readJsonSafe<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

async function fetchLocaleNamespace(
  code: string,
  namespace: string
): Promise<Record<string, string>> {
  try {
    const res = await fetch(`${API_BASE_URL}/locales/${code}/${namespace}.json`)
    if (!res.ok) return {}
    return (await res.json()) as Record<string, string>
  } catch {
    return {}
  }
}

function pushToMap<T>(map: Map<string, T[]>, key: string, item: T) {
  let list = map.get(key)
  if (!list) {
    list = []
    map.set(key, list)
  }
  list.push(item)
}

function parseVerticalResolution(quality: string | null): number {
  if (!quality) return 0
  const match = quality.match(/(\d+)p/i)
  return match ? parseInt(match[1], 10) : 0
}

async function main() {
  console.time('Total Build Time')

  // 1. Clean & prepare output directories
  await fs.rm(OUTPUT_DIR, { recursive: true, force: true })
  await fs.mkdir(LOCALES_OUT_DIR, { recursive: true })
  await fs.mkdir(CHANNELS_OUT_DIR, { recursive: true })

  // 2. Load base English dataset once via SDK
  console.log('Fetching base datasets from @iptv-org/sdk...')
  const client = new sdk.Client({ locale: 'en' })
  await client.load()
  const baseData = client.getData()

  const allChannels = baseData.channels.all()
  const totalChannels = allChannels.length

  const allChannelsById = new Map<string, any>()
  const edgesTo = new Map<string, string[]>()
  const edgesFrom = new Map<string, string>()

  for (const ch of baseData.channels.all()) {
    allChannelsById.set(ch.id, ch)
    if (!ch.replaced_by) continue

    const target = ch.replaced_by.split('@')[0]
    if (target === ch.id) continue

    edgesFrom.set(ch.id, target)
    pushToMap(edgesTo, target, ch.id)
  }

  function buildChannelHistory(targetCh: any): any[] {
    const hasPrev = (edgesTo.get(targetCh.id)?.length ?? 0) > 0
    const hasNext = edgesFrom.has(targetCh.id)

    // Only show history timeline when there is at least one predecessor or successor
    if (!hasPrev && !hasNext) {
      return []
    }

    const toHistoryChannel = (c: any) => {
      const [s, cnt] = c.id.split('.')
      const logos = channelLogos.get(c.id) || []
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

    const history: any[] = []
    const visited = new Set<string>([targetCh.id])

    // Walk backward through predecessors
    let currPrevIds = (edgesTo.get(targetCh.id) || []).filter(id => allChannelsById.has(id))
    const prevSteps: any[] = []

    while (currPrevIds.length > 0) {
      const uniqueIds = currPrevIds.filter(id => !visited.has(id))
      if (uniqueIds.length === 0) break
      uniqueIds.forEach(id => visited.add(id))

      if (uniqueIds.length === 1) {
        const prevCh = allChannelsById.get(uniqueIds[0])!
        prevSteps.unshift({
          key: `prev-${prevCh.id}`,
          type: 'channel',
          channel: toHistoryChannel(prevCh)
        })
      } else {
        prevSteps.unshift({
          key: `prev-group-${uniqueIds.join('-')}`,
          type: 'group',
          items: uniqueIds.map(id => {
            const prevCh = allChannelsById.get(id)!
            return {
              key: `prev-${prevCh.id}`,
              type: 'channel',
              channel: toHistoryChannel(prevCh)
            }
          })
        })
      }

      // Collect predecessors of the current generation
      currPrevIds = uniqueIds.flatMap(id =>
        (edgesTo.get(id) || []).filter(pId => allChannelsById.has(pId))
      )
    }

    history.push(...prevSteps)

    // Current channel
    history.push({
      key: `curr-${targetCh.id}`,
      type: 'channel',
      channel: toHistoryChannel(targetCh)
    })

    // Walk forward through successors
    let nextId = edgesFrom.get(targetCh.id)
    while (nextId && allChannelsById.has(nextId) && !visited.has(nextId)) {
      visited.add(nextId)
      const nextCh = allChannelsById.get(nextId)!
      history.push({
        key: `next-${nextCh.id}`,
        type: 'channel',
        channel: toHistoryChannel(nextCh)
      })
      nextId = edgesFrom.get(nextCh.id)
    }

    return history.length > 1 ? history : []
  }

  // 3. Build base English dictionary (including unified ct/, r/, s/, c/ locations)
  const baseUi = await readJsonSafe<Record<string, string>>(
    path.join(LOCALES_SRC_DIR, 'en.json'),
    {}
  )

  const baseLocations: Record<string, string> = {}
  for (const city of baseData.cities.all()) {
    baseLocations[`ct/${city.code}`] = city.name
  }
  for (const region of baseData.regions.all()) {
    baseLocations[`r/${region.code}`] = region.name
  }
  for (const subdivision of baseData.subdivisions.all()) {
    baseLocations[`s/${subdivision.code}`] = subdivision.name
  }
  for (const country of baseData.countries.all()) {
    baseLocations[`c/${country.code}`] = country.name
  }

  function getRefLabel(ref: string): string {
    let refLabel = ''

    const isIssue = /issues|pull/.test(ref)
    const isAttachment = /github\.zendesk\.com\/attachments\/token/.test(ref)
    if (isIssue) {
      const parts = ref.split('/')
      const issueId = parts.pop()
      refLabel = `#${issueId}`
    } else if (isAttachment) {
      const [, filename] = ref.match(/\?name=(.*)/) || [null, '']
      refLabel = filename
    } else {
      refLabel = ref.split('/').pop() || ''
    }

    return refLabel
  }

  const blocklistByChannel = new Map<string, any[]>()
  for (const record of baseData.blocklist.all()) {
    pushToMap(blocklistByChannel, record.channel, {
      reason: record.reason,
      ref: record.ref,
      refLabel: getRefLabel(record.ref)
    })
  }

  const baseLocales: Record<string, string> = {}
  for (const loc of baseData.locales.all()) {
    baseLocales[loc.code] = loc.name
  }

  const baseLocale: CompiledLocale = {
    ui: baseUi,
    categories: {},
    regions: {},
    countries: {},
    languages: {},
    channels: {},
    locations: baseLocations,
    locales: baseLocales
  }

  for (const cat of baseData.categories.all()) {
    baseLocale.categories[cat.id] = {
      name: cat.name,
      description: cat.description
    }
  }
  for (const reg of baseData.regions.all()) {
    baseLocale.regions[reg.code] = { name: reg.name }
  }
  for (const country of baseData.countries.all()) {
    baseLocale.countries[country.code] = {
      name: country.name,
      flag: country.flag
    }
  }
  for (const lang of baseData.languages.all()) {
    baseLocale.languages[lang.code] = { name: lang.name }
  }

  await fs.writeFile(path.join(LOCALES_OUT_DIR, 'en.json'), JSON.stringify(baseLocale))

  function formatLocationName(code: string): string {
    if (!code) return code

    const meta = locationHierarchy[code]
    const rawName = baseLocations[code] || code

    if (code.startsWith('c/')) {
      return baseLocale.countries[code.slice(2)]?.name || rawName
    }

    if (code.startsWith('s/')) {
      if (!meta?.country) return rawName
      const countryName = baseLocale.countries[meta.country]?.name || meta.country
      return `${countryName}, ${rawName}`
    }

    if (code.startsWith('ct/')) {
      if (!meta) return rawName
      const parts: string[] = []
      if (meta.country) {
        parts.push(baseLocale.countries[meta.country]?.name || meta.country)
      }
      if (meta.subdivision) {
        const subKey = meta.subdivision.startsWith('s/')
          ? meta.subdivision
          : `s/${meta.subdivision}`
        const subName = baseLocations[subKey]
        if (subName) parts.push(subName)
      }
      parts.push(rawName)
      return parts.join(', ')
    }

    if (code.startsWith('r/')) {
      return baseLocale.regions[code.slice(2)]?.name || rawName
    }

    return rawName
  }

  // 4. Filter to active locales (namespaces.length > 0 or local /locales/*.json)
  const apiLocales = baseData.locales.all()
  const activeApiLocales = apiLocales.filter(
    l => Array.isArray(l.namespaces) && l.namespaces.length > 0
  )

  const localFiles = await fs.readdir(LOCALES_SRC_DIR).catch(() => [])
  const localCodes = localFiles.filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''))

  const otherCodes = Array.from(
    new Set([...activeApiLocales.map(l => l.code), ...localCodes])
  ).filter(code => code !== 'en')

  const manifest: Array<{ code: string; name: string }> = [{ code: 'en', name: 'English' }]

  const duplicateChannelIds = new Set<string>()

  // 5. Compile active locales with cli-progress
  console.log('Compiling locales...')
  const localeBar = new cliProgress.SingleBar(
    {
      format: 'Locales  |{bar}| {percentage}% | {value}/{total} | {locale}',
      hideCursor: true
    },
    cliProgress.Presets.shades_classic
  )

  localeBar.start(otherCodes.length + 1, 1, { locale: 'en' })

  for (let i = 0; i < otherCodes.length; i++) {
    const code = otherCodes[i]
    const apiLocaleMeta = activeApiLocales.find(l => l.code === code)
    const namespaces = apiLocaleMeta?.namespaces || []

    const fetchIfPresent = (ns: string) =>
      namespaces.includes(ns) ? fetchLocaleNamespace(code, ns) : Promise.resolve({})

    const [
      customUi,
      catTranslations,
      regTranslations,
      countryTranslations,
      langTranslations,
      subTranslations,
      cityTranslations,
      channelTranslations,
      feedTranslations,
      localeTranslations
    ] = await Promise.all([
      readJsonSafe<Record<string, string>>(path.join(LOCALES_SRC_DIR, `${code}.json`), {}),
      fetchIfPresent('categories'),
      fetchIfPresent('regions'),
      fetchIfPresent('countries'),
      fetchIfPresent('languages'),
      fetchIfPresent('subdivisions'),
      fetchIfPresent('cities'),
      fetchIfPresent('channels'),
      fetchIfPresent('feeds'),
      fetchIfPresent('locales')
    ])

    // 1. Merge Countries & update c/{code} in locations
    const mergedCountries: CompiledLocale['countries'] = {}
    const mergedLocations: Record<string, string> = { ...baseLocations }

    for (const [cCode, baseCountry] of Object.entries(baseLocale.countries)) {
      const translatedName = countryTranslations[`${cCode}/name`] || baseCountry.name
      mergedCountries[cCode] = {
        name: translatedName,
        flag: baseCountry.flag
      }
      mergedLocations[`c/${cCode}`] = translatedName
    }

    // 2. Merge Regions & update r/{code} in locations
    const mergedRegions: CompiledLocale['regions'] = {}
    for (const [regCode, baseReg] of Object.entries(baseLocale.regions)) {
      const translatedName = regTranslations[`${regCode}/name`] || baseReg.name
      mergedRegions[regCode] = { name: translatedName }
      mergedLocations[`r/${regCode}`] = translatedName
    }

    // 3. Merge Subdivisions & Cities into s/{code} and ct/{code} in locations
    for (const [key, val] of Object.entries(subTranslations)) {
      if (key.endsWith('/name') && val) {
        mergedLocations[`s/${key.slice(0, -5)}`] = val
      }
    }
    for (const [key, val] of Object.entries(cityTranslations)) {
      if (key.endsWith('/name') && val) {
        mergedLocations[`ct/${key.slice(0, -5)}`] = val
      }
    }

    // 4. Merge Languages
    const mergedLanguages: CompiledLocale['languages'] = {}
    for (const [lCode, baseLang] of Object.entries(baseLocale.languages)) {
      mergedLanguages[lCode] = {
        name: langTranslations[`${lCode}/name`] || baseLang.name
      }
    }

    // 5. Merge Locale display names
    const mergedLocales: Record<string, string> = { ...baseLocales }
    for (const locCode of Object.keys(baseLocales)) {
      if (localeTranslations[`${locCode}/name`]) {
        mergedLocales[locCode] = localeTranslations[`${locCode}/name`]
      }
    }

    const mergedCategories: CompiledLocale['categories'] = {}
    for (const [id, baseCat] of Object.entries(baseLocale.categories)) {
      mergedCategories[id] = {
        name: catTranslations[`${id}/name`] || baseCat.name,
        description: catTranslations[`${id}/description`] || baseCat.description
      }
    }

    const compiled: CompiledLocale = {
      ui: { ...baseLocale.ui, ...customUi },
      categories: mergedCategories,
      regions: mergedRegions,
      countries: mergedCountries,
      languages: mergedLanguages,
      locations: mergedLocations,
      channels: channelTranslations as Record<string, string | string[]>,
      feeds: feedTranslations as Record<string, string | string[]>,
      locales: mergedLocales
    }

    const nameCounts = new Map<string, number>()

    for (const ch of allChannels) {
      const key = ch.name.trim().toLowerCase()
      nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1)
    }

    // Optional: also count localized channel names per locale so localized collisions get disambiguated too

    for (const ch of allChannels) {
      if ((nameCounts.get(ch.name.trim().toLowerCase()) ?? 0) > 1) {
        duplicateChannelIds.add(ch.id)
      }
    }

    for (const localeData of Object.values(compiled)) {
      const locCounts = new Map<string, string[]>()
      for (const ch of allChannels) {
        const locName = localeData.channels?.[ch.id + '/name']
        const effective = (typeof locName === 'string' && locName.trim() ? locName : ch.name)
          .trim()
          .toLowerCase()
        const list = locCounts.get(effective) ?? []
        list.push(ch.id)
        locCounts.set(effective, list)
      }
      for (const ids of locCounts.values()) {
        if (ids.length > 1) {
          for (const id of ids) duplicateChannelIds.add(id)
        }
      }
    }

    for (const [key, val] of Object.entries(compiled.channels || {})) {
      addTerm(allChannelTranslations, key.split('/')[0], val)
    }
    for (const [key, val] of Object.entries(compiled.feeds || {})) {
      addTerm(allFeedTranslations, key.split('/')[0], val)
    }
    for (const [code, obj] of Object.entries(compiled.countries || {})) {
      addTerm(allCountryTranslations, code, obj?.name)
      addTerm(allLocationTranslations, `c/${code}`, obj?.name)
    }
    for (const [code, name] of Object.entries(compiled.locations || {})) {
      addTerm(allLocationTranslations, code, name)
    }
    for (const [code, obj] of Object.entries(compiled.regions || {})) {
      addTerm(allLocationTranslations, `r/${code}`, obj?.name)
    }
    for (const [id, obj] of Object.entries(compiled.categories || {})) {
      addTerm(allCategoryTranslations, id, obj?.name)
    }
    for (const [code, obj] of Object.entries(compiled.languages || {})) {
      addTerm(allLanguageTranslations, code, obj?.name)
    }

    await fs.writeFile(path.join(LOCALES_OUT_DIR, `${code}.json`), JSON.stringify(compiled))

    manifest.push({
      code,
      name: apiLocaleMeta?.name || code
    })

    localeBar.update(i + 2, { locale: code })
  }

  localeBar.stop()
  manifest.sort((a, b) => a.name.localeCompare(b.name))

  await fs.writeFile(path.join(LOCALES_OUT_DIR, 'manifest.json'), JSON.stringify(manifest))

  // 6. Index all nested entities by Channel AND Channel+Feed in O(N)
  console.log('Indexing feeds, logos, streams, and guides...')

  const feedsByChannel = new Map<string, any[]>()
  for (const feed of baseData.feeds.all()) {
    pushToMap(feedsByChannel, feed.channel, feed)
  }

  const channelLogos = new Map<string, any[]>()
  const feedLogos = new Map<string, any[]>()
  for (const logo of baseData.logos.all()) {
    const encodedUrl = encodeURIComponent(logo.url)
    const feedParam = logo.feed ? `&feed_id=${logo.feed}` : ''
    const streamId = logo.feed ? `${logo.channel}@${logo.feed}` : logo.channel
    const cleanLogo = {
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

  const channelStreams = new Map<string, any[]>()
  const feedStreams = new Map<string, any[]>()
  for (const stream of baseData.streams.all()) {
    if (!stream.channel) continue
    if (stream.feed) {
      pushToMap(feedStreams, `${stream.channel}:${stream.feed}`, stream)
    } else {
      pushToMap(channelStreams, stream.channel, stream)
    }
  }

  const channelGuides = new Map<string, any[]>()
  const feedGuides = new Map<string, any[]>()
  for (const guide of baseData.guides.all()) {
    if (!guide.channel) continue
    const cleanGuide = {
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

  const channelBar = new cliProgress.SingleBar(
    {
      format: 'Channels |{bar}| {percentage}% | {value}/{total} | {channel}',
      hideCursor: true
    },
    cliProgress.Presets.shades_classic
  )

  const locationHierarchy: Record<string, { country?: string; subdivision?: string | null }> = {}

  for (const sub of baseData.subdivisions.all()) {
    const key = sub.code.startsWith('s/') ? sub.code : `s/${sub.code}`
    locationHierarchy[key] = { country: sub.country }
  }

  for (const city of baseData.cities.all()) {
    const key = city.code.startsWith('ct/') ? city.code : `ct/${city.code}`
    locationHierarchy[key] = {
      country: city.country,
      subdivision: city.subdivision || null
    }
  }

  await fs.writeFile(
    path.join(LOCALES_OUT_DIR, 'locations.json'),
    JSON.stringify(locationHierarchy)
  )

  channelBar.start(totalChannels, 0, { channel: '' })

  const channelsIndex: any[] = []
  const searchableIndex: any[] = []
  const streamsIndex: any[] = []
  const WRITE_BATCH_SIZE = 200

  for (let i = 0; i < totalChannels; i += WRITE_BATCH_SIZE) {
    const batch = allChannels.slice(i, i + WRITE_BATCH_SIZE)

    await Promise.all(
      batch.map(async ch => {
        const rawFeeds = feedsByChannel.get(ch.id) || []
        const chLogos = channelLogos.get(ch.id) || []
        const rawChStreams = channelStreams.get(ch.id) || []
        const chGuides = channelGuides.get(ch.id) || []

        const isClosed = Boolean(ch.closed || ch.replaced_by)
        const blocklistRecords = blocklistByChannel.get(ch.id) || []
        const isBlocked = blocklistRecords.length > 0

        // 1) Pick best primary logo BEFORE building streams so every stream gets logoUrl
        const primaryLogo =
          chLogos.find(l => l.in_use)?.url ||
          rawFeeds.flatMap(f => feedLogos.get(`${ch.id}:${f.id}`) || []).find(l => l.in_use)?.url ||
          chLogos[0]?.url ||
          null

        const categoryNames = (ch.categories || []).map(
          (id: string) => baseLocale.categories[id]?.name ?? id
        )
        let streamCounter = 0
        function buildFullStream(rawStream: any, feedId: string | null) {
          const tvgId = feedId ? `${ch.id}@${feedId}` : ch.id
          const encodedUrl = encodeURIComponent(rawStream.url)

          const fullStream = {
            hash: `${ch.id}#${feedId || 'main'}#${streamCounter++}`,
            id: tvgId,
            channelId: ch.id,
            title: rawStream.title,
            fullTitle: rawStream.quality
              ? `${rawStream.title} (${rawStream.quality})`
              : rawStream.title,
            url: rawStream.url,
            referrer: rawStream.referrer || null,
            userAgent: rawStream.user_agent || null,
            quality: rawStream.quality || null,
            verticalResolution: parseVerticalResolution(rawStream.quality),
            labels: rawStream.labels || [],
            logoUrl: primaryLogo || '',
            categories: categoryNames,
            editUrl: `https://github.com{ch.id}&feed_id=${feedId || ''}&stream_url=${encodedUrl}`,
            reportUrl: `https://github.com{ch.id}&feed_id=${feedId || ''}&stream_url=${encodedUrl}`
          }

          streamsIndex.push(fullStream)
          return fullStream
        }
        const [slug, countrySlug] = ch.id.split('.')
        // 3) Build channel-level streams (where feed === null)
        const chStreams = rawChStreams.map(s => buildFullStream(s, null))
        // 4) Build nested feeds (calling buildFullStream for each feed's streams)
        const nestedFeeds = rawFeeds.map(f => {
          const key = `${ch.id}:${f.id}`
          const fLogos = feedLogos.get(key) || []
          const fStreams = (feedStreams.get(key) || []).map(s => buildFullStream(s, f.id))
          const fGuides = feedGuides.get(key) || []

          return {
            id: f.id,
            channelId: ch.id,
            streamId: `${ch.id}@${f.id}`,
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
            pageUrl: `https://github.io{countrySlug}/${slug}#${f.id}`,
            addLogoUrl: `https://github.com{ch.id}&feed_id=${f.id}`,
            addStreamUrl: `https://github.com{ch.id}&feed_id=${f.id}`,
            requestLinkUrl: `https://github.com{ch.id}&feed_id=${f.id}`,
            editUrl: `https://github.com{ch.id}&feed_id=${f.id}`,
            removeUrl: `https://github.com{ch.id}&feed_id=${f.id}`
          }
        })
        // Collect unique languages, broadcast areas, and formats across all feeds
        const allLanguages = Array.from(new Set(nestedFeeds.flatMap(f => f.languages || [])))

        const uniqueName = `${ch.name} (${ch.country})`
        // Count total streams & guides across channel + all feeds
        const allChannelStreams = [...chStreams, ...nestedFeeds.flatMap(f => f.streams)]
        const addFeedUrl = `https://github.com{ch.id}`
        const addStreamUrl = `https://github.com{ch.id}`
        const addLogoUrl = `https://github.com{ch.id}`
        // A. Lean UI stub for static/data/index.json

        channelsIndex.push({
          id: ch.id,
          name: ch.name,
          hasDuplicateName: duplicateChannelIds.has(ch.id),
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
          // Stream.Snippet objects required by  in CountryListItem & ChannelListItem
          streams: allChannelStreams.map(s => ({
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
        })

        const allChannelLogos = [...chLogos, ...nestedFeeds.flatMap(f => f.logos || [])]
        const allChannelGuides = [...chGuides, ...nestedFeeds.flatMap(f => f.guides || [])]

        const languageCodes = Array.from(new Set(rawFeeds.flatMap(f => f.languages || [])))
        const languageNames = languageCodes.map(code => baseLocale.languages[code]?.name || code)
        const timezoneIds = Array.from(new Set(rawFeeds.flatMap(f => f.timezones || [])))
        const broadcastAreaCodes = Array.from(
          new Set(rawFeeds.flatMap(f => f.broadcast_area || []))
        )

        const videoFormats = Array.from(new Set(rawFeeds.map(f => f.format).filter(Boolean)))
        const feedNames = rawFeeds.map(f => f.name)
        const feedAltNames = Array.from(new Set(rawFeeds.flatMap(f => f.alt_names || [])))
        const streamIds = rawFeeds.map(f => `${ch.id}@${f.id}`)
        // B. Searchable record for static/data/searchable.json (loaded by search.worker.ts)

        const broadcastAreaNames = broadcastAreaCodes.map(formatLocationName)

        const localizedSet = new Set<string>()

        for (const t of allChannelTranslations.get(ch.id) || []) localizedSet.add(t)
        for (const sid of streamIds) {
          for (const t of allFeedTranslations.get(sid) || []) localizedSet.add(t)
        }
        for (const t of allCountryTranslations.get(ch.country) || []) localizedSet.add(t)
        for (const area of broadcastAreaCodes) {
          for (const t of allLocationTranslations.get(area) || []) localizedSet.add(t)
          // Also include parent subdivision/country translations for cities & subdivisions
          const meta = locationHierarchy[area]
          if (meta?.country) {
            for (const t of allCountryTranslations.get(meta.country) || []) localizedSet.add(t)
          }
          if (meta?.subdivision) {
            const subKey = meta.subdivision.startsWith('s/')
              ? meta.subdivision
              : `s/${meta.subdivision}`
            for (const t of allLocationTranslations.get(subKey) || []) localizedSet.add(t)
          }
        }
        for (const cat of ch.categories || []) {
          for (const t of allCategoryTranslations.get(cat) || []) localizedSet.add(t)
        }
        for (const lang of languageCodes) {
          for (const t of allLanguageTranslations.get(lang) || []) localizedSet.add(t)
        }

        // Remove strings already indexed in English fields to avoid bloat
        localizedSet.delete(ch.name)
        for (const alt of ch.alt_names || []) localizedSet.delete(alt)
        if (ch.network) localizedSet.delete(ch.network)
        for (const owner of ch.owners || []) localizedSet.delete(owner)

        searchableIndex.push({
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
          streams: allChannelStreams.length,
          guides: allChannelGuides.length,
          language: languageCodes,
          format: videoFormats,
          timezone: timezoneIds,
          broadcast_area: broadcastAreaCodes,
          _languageNames: languageNames,
          _countryName: baseLocale.countries[ch.country]?.name || ch.country,
          _guideSites: Array.from(new Set(allChannelGuides.map(g => g.site))),
          _guideSiteNames: Array.from(new Set(allChannelGuides.map(g => g.siteName))),
          _streamTitles: allChannelStreams.map(s => s.title),
          _streamUrls: allChannelStreams.map(s => s.url),
          _streamIds: streamIds,
          _feedNames: feedNames,
          _feedAltNames: feedAltNames,
          _logoUrls: allChannelLogos.map(l => l.url),
          _broadcastAreaNames: broadcastAreaNames,
          _localized: Array.from(localizedSet)
        })
        const editUrl = `https://github.com{ch.id}`
        const removeUrl = `https://github.com{ch.id}`

        const structuredData = {
          '@context': 'https://schema.org',
          '@type': 'TelevisionChannel',
          name: ch.name,
          alternateName: ch.alt_names || undefined,
          identifier: ch.id,
          url: `https://github.io{countrySlug}/${slug}`,
          image: primaryLogo || undefined,
          genre: categoryNames.length ? categoryNames : undefined,
          inLanguage: allLanguages.length ? allLanguages : undefined
        }

        const history = buildChannelHistory(ch)

        const fullChannelDetail = {
          id: ch.id,
          name: ch.name,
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
          pageUrl: `https://github.io{countrySlug}/${slug}`,
          addFeedUrl,
          addStreamUrl,
          addLogoUrl,
          editUrl,
          removeUrl,
          logos: chLogos,
          streams: chStreams,
          guides: chGuides,
          feeds: nestedFeeds,
          structuredData,
          hasHistory: history.length > 0,
          history
        }
        await fs.writeFile(
          path.join(CHANNELS_OUT_DIR, `${ch.id}.json`),
          JSON.stringify(fullChannelDetail)
        )
      })
    )
    const processed = Math.min(i + WRITE_BATCH_SIZE, totalChannels)
    channelBar.update(processed, {
      channel: batch[batch.length - 1].id
    })
  }

  channelBar.stop()
  // Write index.json, searchable.json, and streams.json in parallel
  await Promise.all([
    fs.writeFile(path.join(OUTPUT_DIR, 'index.json'), JSON.stringify(channelsIndex)),
    fs.writeFile(path.join(OUTPUT_DIR, 'searchable.json'), JSON.stringify(searchableIndex)),
    fs.writeFile(path.join(OUTPUT_DIR, 'streams.json'), JSON.stringify(streamsIndex))
  ])
  console.timeEnd('Total Build Time')
  console.log(
    `Done! Compiled ${channelsIndex.length} channels, ${streamsIndex.length} streams, and ${manifest.length} active locales.`
  )
}
main().catch(err => {
  console.error('\nData compilation failed:', err)
  process.exit(1)
})
