import fs from 'node:fs/promises'

export function addTerm(map: Map<string, Set<string>>, key: string, value: unknown): void {
  if (!key) return
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return
    let set = map.get(key)
    if (!set) {
      set = new Set()
      map.set(key, set)
    }
    set.add(trimmed)
  } else if (Array.isArray(value)) {
    for (const item of value) addTerm(map, key, item)
  }
}

export async function readJsonSafe<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function pushToMap<T>(map: Map<string, T[]>, key: string, item: T): void {
  let list = map.get(key)
  if (!list) {
    list = []
    map.set(key, list)
  }
  list.push(item)
}

export function parseVerticalResolution(format: string | null | undefined): number {
  if (!format) return 0
  const match = format.match(/(\d+)[pi]/i)
  return match ? parseInt(match[1], 10) : 0
}

export function buildUrl(base: string, params: Record<string, string>): string {
  return `${base}?${new URLSearchParams(params).toString()}`
}

export function getRefLabel(ref: string): string {
  if (/issues|pull/.test(ref)) {
    const issueId = ref.split('/').pop()
    return `#${issueId}`
  }

  if (/github\.zendesk\.com\/attachments\/token/.test(ref)) {
    const [, filename] = ref.match(/\?name=(.*)/) || [null, '']
    return filename
  }

  return ref.split('/').pop() || ''
}
