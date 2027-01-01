export interface CompiledLocale {
  ui: Record<string, string>
  categories: Record<string, { name: string; description: string }>
  regions: Record<string, { name: string }>
  countries: Record<string, { name: string; flag: string }>
  languages: Record<string, { name: string }>
  locations: Record<string, string>
  locales?: Record<string, string>
  channels?: Record<string, unknown>
  feeds?: Record<string, unknown>
}

export interface LocationMeta {
  country?: string
  subdivision?: string | null
  parent?: string | null
}

const cache = new Map<string, CompiledLocale>()

let currentCode = $state('en')
let isLoading = $state(false)
let dictionary = $state<CompiledLocale>({
  ui: {},
  categories: {},
  regions: {},
  countries: {},
  languages: {},
  locations: {}
})

interface LocationMeta {
  country?: string
  subdivision?: string | null
  parent?: string | null
}

let locationHierarchy = $state<Record<string, LocationMeta>>({})

async function loadLocationHierarchy() {
  if (Object.keys(locationHierarchy).length > 0) return
  try {
    const res = await fetch('/data/locales/locations.json')
    if (res.ok) {
      locationHierarchy = await res.json()
    }
  } catch {
    // Fallback to flat dictionary.locations names if unavailable
  }
}

async function loadLocale(code: string) {
  if (cache.has(code)) {
    dictionary = cache.get(code)!
    currentCode = code
    localStorage.setItem('locale', code)
    document.documentElement.lang = code
    return
  }

  isLoading = true
  try {
    const res = await fetch(`/data/locales/${code}.json`)
    if (!res.ok) throw new Error(`Locale ${code} not found`)
    const data: CompiledLocale = await res.json()
    cache.set(code, data)
    dictionary = data
    currentCode = code
    localStorage.setItem('locale', code)
    document.documentElement.lang = code
  } catch (err) {
    console.error(`Failed to load locale "${code}":`, err)
    if (code !== 'en') await loadLocale('en')
  } finally {
    isLoading = false
  }
}

export const i18n = {
  get code() {
    return currentCode
  },
  get loading() {
    return isLoading
  },
  get data() {
    return dictionary
  },
  t(key: string, vars?: Record<string, string | number>): string {
    let text = dictionary.ui[key] ?? key
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replaceAll(`{${k}}`, String(v))
      }
    }
    return text
  },
  categoryName(id: string): string {
    return dictionary.categories[id]?.name ?? id
  },
  regionName(code: string): string {
    return dictionary.regions[code]?.name ?? code
  },
  countryName(code: string): string {
    return dictionary.countries[code]?.name ?? code
  },
  languageName(code: string): string {
    return dictionary.languages[code]?.name ?? code
  },
  localeName(code: string, fallback?: string): string {
    return dictionary.locales?.[code] || fallback || code
  },
  channelName(id: string, fallback: string): string {
    const val = dictionary.channels?.[id + '/name']
    return typeof val === 'string' && val ? val : fallback
  },
  channelAltNames(id: string, fallback: string[] = []): string[] {
    const val = dictionary.channels?.[id + '/alt_names']
    return Array.isArray(val) && val.length ? val : fallback
  },
  feedName(channelId: string, feedId: string, fallback: string): string {
    const val = dictionary.feeds?.[`${channelId}@${feedId}/name`]
    return typeof val === 'string' && val ? val : fallback
  },
  feedAltNames(channelId: string, feedId: string, fallback: string[] = []): string[] {
    const val = dictionary.feeds?.[`${channelId}@${feedId}/alt_names`]
    return Array.isArray(val) && val.length ? val : fallback
  },
  channelNetwork(id: string, fallback: string | null = null): string | null {
    const val = dictionary.channels?.[id + '/network']
    return typeof val === 'string' && val ? val : fallback
  },
  channelOwners(id: string, fallback: string[] = []): string[] {
    const val = dictionary.channels?.[id + '/owners']
    return Array.isArray(val) && val.length ? val : fallback
  },
  locationName(code: string): string {
    if (!code) return code

    const meta = locationHierarchy[code]
    const rawName = dictionary.locations?.[code] ?? code

    // Country: c/US -> "<country>"
    if (code.startsWith('c/')) {
      return this.countryName(code.slice(2))
    }

    // Subdivision: s/... -> "<country>, <subdivision>"
    if (code.startsWith('s/')) {
      if (!meta?.country) return rawName
      return `${rawName}, ${this.countryName(meta.country)}`
    }

    // City: ct/... -> "<country>, <?subdivision>, <city>"
    if (code.startsWith('ct/')) {
      if (!meta) return rawName

      const parts: string[] = [rawName]
      if (meta.subdivision) {
        const subKey = meta.subdivision.startsWith('s/')
          ? meta.subdivision
          : `s/${meta.subdivision}`
        const subName = dictionary.locations?.[subKey]
        if (subName) parts.push(subName)
      }
      if (meta.country) {
        parts.push(this.countryName(meta.country))
      }

      return parts.join(', ')
    }

    // Region: r/... -> "<region>"
    if (code.startsWith('r/')) {
      return dictionary.regions?.[code.slice(2)]?.name ?? rawName
    }

    return rawName
  },
  formatDate(value: string): string {
    if (!value) return value

    const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value.trim())
    if (!match) return value

    const year = Number(match[1])
    const month = match[2] ? Number(match[2]) - 1 : 0
    const day = match[3] ? Number(match[3]) : 1
    const date = new Date(Date.UTC(year, month, day))

    try {
      const options: Intl.DateTimeFormatOptions = match[3]
        ? { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }
        : match[2]
          ? { year: 'numeric', month: 'short', timeZone: 'UTC' }
          : { year: 'numeric', timeZone: 'UTC' }

      return new Intl.DateTimeFormat(currentCode, options).format(date)
    } catch {
      return value
    }
  },
  init() {
    const saved = localStorage.getItem('locale') || 'en'
    return Promise.all([loadLocationHierarchy(), loadLocale(saved)])
  },
  setLocale(code: string) {
    return loadLocale(code)
  },
  get locationHierarchy() {
    return locationHierarchy
  }
}
