import fs from 'node:fs/promises'
import path from 'node:path'
import cliProgress from 'cli-progress'
import pLimit from 'p-limit'
import type {
  CompiledLocale,
  LocaleManifestEntry,
  LocationHierarchy,
  SdkChannel,
  SdkDataset,
  TranslationMaps
} from './types'
import { addTerm, pushToMap, readJsonSafe } from './utils'

const API_BASE_URL = 'https://iptv-org.github.io/api'
const LOCALE_CONCURRENCY = 8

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

export function buildLocationHierarchy(baseData: SdkDataset): LocationHierarchy {
  const hierarchy: LocationHierarchy = {}

  for (const sub of baseData.subdivisions.all()) {
    const key = sub.code.startsWith('s/') ? sub.code : `s/${sub.code}`
    hierarchy[key] = { country: sub.country }
  }

  for (const city of baseData.cities.all()) {
    const key = city.code.startsWith('ct/') ? city.code : `ct/${city.code}`
    hierarchy[key] = {
      country: city.country,
      subdivision: city.subdivision || null
    }
  }

  return hierarchy
}

export function formatLocationName(
  code: string,
  baseLocale: CompiledLocale,
  locationHierarchy: LocationHierarchy
): string {
  if (!code) return code

  const meta = locationHierarchy[code]
  const rawName = baseLocale.locations[code] || code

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
      const subName = baseLocale.locations[subKey]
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

export async function buildBaseLocale(
  baseData: SdkDataset,
  localesSrcDir: string
): Promise<CompiledLocale> {
  const baseUi = await readJsonSafe<Record<string, string>>(
    path.join(localesSrcDir, 'en.json'),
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

  return baseLocale
}

function collectDuplicateChannelIds(
  allChannels: SdkChannel[],
  channelTranslations?: Record<string, string | string[]>,
  target?: Set<string>
): Set<string> {
  const duplicates = target ?? new Set<string>()
  const counts = new Map<string, string[]>()

  for (const ch of allChannels) {
    const locName = channelTranslations?.[`${ch.id}/name`]
    const effective = (typeof locName === 'string' && locName.trim() ? locName : ch.name)
      .trim()
      .toLowerCase()
    pushToMap(counts, effective, ch.id)
  }

  for (const ids of counts.values()) {
    if (ids.length > 1) {
      for (const id of ids) duplicates.add(id)
    }
  }

  return duplicates
}

function collectTranslationTerms(compiled: CompiledLocale, translations: TranslationMaps): void {
  for (const [key, val] of Object.entries(compiled.channels || {})) {
    addTerm(translations.channels, key.split('/')[0], val)
  }
  for (const [key, val] of Object.entries(compiled.feeds || {})) {
    addTerm(translations.feeds, key.split('/')[0], val)
  }
  for (const [code, obj] of Object.entries(compiled.countries || {})) {
    addTerm(translations.countries, code, obj?.name)
    addTerm(translations.locations, `c/${code}`, obj?.name)
  }
  for (const [code, name] of Object.entries(compiled.locations || {})) {
    addTerm(translations.locations, code, name)
  }
  for (const [code, obj] of Object.entries(compiled.regions || {})) {
    addTerm(translations.locations, `r/${code}`, obj?.name)
  }
  for (const [id, obj] of Object.entries(compiled.categories || {})) {
    addTerm(translations.categories, id, obj?.name)
  }
  for (const [code, obj] of Object.entries(compiled.languages || {})) {
    addTerm(translations.languages, code, obj?.name)
  }
}

export interface CompileLocalesResult {
  baseLocale: CompiledLocale
  locationHierarchy: LocationHierarchy
  manifest: LocaleManifestEntry[]
  duplicateChannelIds: Set<string>
  translations: TranslationMaps
}

export async function compileLocales(
  baseData: SdkDataset,
  allChannels: SdkChannel[],
  localesSrcDir: string,
  localesOutDir: string
): Promise<CompileLocalesResult> {
  const [baseLocale, localFiles] = await Promise.all([
    buildBaseLocale(baseData, localesSrcDir),
    fs.readdir(localesSrcDir).catch(() => [] as string[])
  ])

  const locationHierarchy = buildLocationHierarchy(baseData)

  await Promise.all([
    fs.writeFile(path.join(localesOutDir, 'en.json'), JSON.stringify(baseLocale)),
    fs.writeFile(path.join(localesOutDir, 'locations.json'), JSON.stringify(locationHierarchy))
  ])

  const apiLocales = baseData.locales.all()
  const activeApiLocales = apiLocales.filter(
    l => Array.isArray(l.namespaces) && l.namespaces.length > 0
  )
  const apiLocaleByCode = new Map(apiLocales.map(l => [l.code, l]))

  const localCodes = localFiles.filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''))
  const localCodesSet = new Set(localCodes)
  const otherCodes = Array.from(
    new Set([...activeApiLocales.map(l => l.code), ...localCodes])
  ).filter(code => code !== 'en')

  const duplicateChannelIds = collectDuplicateChannelIds(allChannels)
  const translations: TranslationMaps = {
    channels: new Map(),
    feeds: new Map(),
    countries: new Map(),
    locations: new Map(),
    categories: new Map(),
    languages: new Map()
  }

  const manifest: LocaleManifestEntry[] = localCodesSet.has('en')
    ? [{ code: 'en', name: 'English' }]
    : []

  console.log('Compiling locales...')
  const localeBar = new cliProgress.SingleBar(
    {
      format: 'Locales  |{bar}| {percentage}% | {value}/{total} | {locale}',
      hideCursor: true
    },
    cliProgress.Presets.shades_classic
  )

  localeBar.start(otherCodes.length + 1, 1, { locale: 'en' })

  const limit = pLimit(LOCALE_CONCURRENCY)
  let completedCount = 1

  await Promise.all(
    otherCodes.map(code =>
      limit(async () => {
        const apiLocaleMeta = apiLocaleByCode.get(code)
        const namespaces = apiLocaleMeta?.namespaces || []

        const fetchIfPresent = (ns: string): Promise<Record<string, string>> =>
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
          readJsonSafe<Record<string, string>>(path.join(localesSrcDir, `${code}.json`), {}),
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

        const mergedCountries: CompiledLocale['countries'] = {}
        const mergedLocations: Record<string, string> = { ...baseLocale.locations }

        for (const [cCode, baseCountry] of Object.entries(baseLocale.countries)) {
          const translatedName = countryTranslations[`${cCode}/name`] || baseCountry.name
          mergedCountries[cCode] = {
            name: translatedName,
            flag: baseCountry.flag
          }
          mergedLocations[`c/${cCode}`] = translatedName
        }

        const mergedRegions: CompiledLocale['regions'] = {}
        for (const [regCode, baseReg] of Object.entries(baseLocale.regions)) {
          const translatedName = regTranslations[`${regCode}/name`] || baseReg.name
          mergedRegions[regCode] = { name: translatedName }
          mergedLocations[`r/${regCode}`] = translatedName
        }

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

        const mergedLanguages: CompiledLocale['languages'] = {}
        for (const [lCode, baseLang] of Object.entries(baseLocale.languages)) {
          mergedLanguages[lCode] = {
            name: langTranslations[`${lCode}/name`] || baseLang.name
          }
        }

        const mergedLocales: Record<string, string> = { ...baseLocale.locales }
        for (const locCode of Object.keys(baseLocale.locales)) {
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
          feeds: Object.fromEntries(
            Object.entries(feedTranslations).filter(([key]) => key.endsWith('/name'))
          ) as Record<string, string | string[]>,
          locales: mergedLocales
        }

        if (Object.keys(compiled.channels).length > 0) {
          collectDuplicateChannelIds(allChannels, compiled.channels, duplicateChannelIds)
        }

        collectTranslationTerms(compiled, translations)

        await fs.writeFile(path.join(localesOutDir, `${code}.json`), JSON.stringify(compiled))

        if (localCodesSet.has(code)) {
          manifest.push({
            code,
            name: apiLocaleMeta?.name || code
          })
        }

        completedCount++
        localeBar.update(completedCount, { locale: code })
      })
    )
  )

  localeBar.stop()
  manifest.sort((a, b) => a.name.localeCompare(b.name))

  await fs.writeFile(path.join(localesOutDir, 'manifest.json'), JSON.stringify(manifest))

  return {
    baseLocale,
    locationHierarchy,
    manifest,
    duplicateChannelIds,
    translations
  }
}
