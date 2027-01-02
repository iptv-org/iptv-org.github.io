import { STATIC_DIR } from '$lib/constants'
import { error } from '@sveltejs/kit'
import path from 'node:path'
import fs from 'node:fs'

export async function entries() {
  const indexRaw = fs.readFileSync(path.resolve(STATIC_DIR, 'data/index.json'), 'utf-8')
  const channels = JSON.parse(indexRaw)

  if (!Array.isArray(channels)) return []

  return channels.map((ch: { id: string }) => {
    const [slug, country] = ch.id.split('.')
    return { country, slug }
  })
}

export async function load({ params }) {
  const { country, slug } = params
  const channelId = `${slug}.${country}`

  try {
    const raw = fs.readFileSync(
      path.resolve(STATIC_DIR, `data/channels/${channelId}.json`),
      'utf-8'
    )
    const channel = JSON.parse(raw)

    if (!channel) {
      throw error(404, 'Channel not found')
    }

    return {
      channel,
      feeds: channel.feeds ?? []
    }
  } catch (err: unknown) {
    const errorObj = err as { code?: string; status?: number }
    if (errorObj?.code === 'ENOENT' || errorObj?.status === 404) {
      throw error(404, 'Channel not found')
    }

    throw err
  }
}
