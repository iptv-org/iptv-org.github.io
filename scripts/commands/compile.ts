import fs from 'node:fs/promises'
import path from 'node:path'
import sdk from '@iptv-org/sdk'
import cliProgress from 'cli-progress'
import { buildChannelData } from './channelBuilder'
import { indexDataset } from './indexers'
import { compileLocales } from './locales'
import type {
  ChannelIndexStub,
  SdkDataset,
  SearchableChannel,
  StreamIndexItem
} from './types'

const ROOT_DIR = process.cwd()
const LOCALES_SRC_DIR = path.join(ROOT_DIR, 'locales')
const OUTPUT_DIR = path.join(ROOT_DIR, 'static', 'data')
const LOCALES_OUT_DIR = path.join(OUTPUT_DIR, 'locales')
const CHANNELS_OUT_DIR = path.join(OUTPUT_DIR, 'channels')
const WRITE_BATCH_SIZE = 200

async function main() {
  console.time('Total Build Time')

  // 1. Clean & prepare output directories
  await fs.rm(OUTPUT_DIR, { recursive: true, force: true })
  await Promise.all([
    fs.mkdir(LOCALES_OUT_DIR, { recursive: true }),
    fs.mkdir(CHANNELS_OUT_DIR, { recursive: true })
  ])

  // 2. Load base English dataset once via SDK
  console.log('Fetching base datasets from @iptv-org/sdk...')
  const ClientClass = sdk.Client as unknown as new (options?: { locale?: string }) => {
    load(): Promise<void>
    getData(): SdkDataset
  }
  const client = new ClientClass({ locale: 'en' })
  await client.load()
  const baseData = client.getData()
  const allChannels = baseData.channels.all()

  // 3. Compile base English locale, active locales, and translation index
  const { baseLocale, locationHierarchy, manifest, duplicateChannelIds, translations } =
    await compileLocales(baseData, allChannels, LOCALES_SRC_DIR, LOCALES_OUT_DIR)

  // 4. Index all nested entities in O(N)
  console.log('Indexing feeds, logos, streams, and guides...')
  const indexed = indexDataset(baseData, allChannels, baseLocale, duplicateChannelIds)

  // 5. Build and write per-channel data + global indexes
  const totalChannels = allChannels.length
  const channelBar = new cliProgress.SingleBar(
    {
      format: 'Channels |{bar}| {percentage}% | {value}/{total} | {channel}',
      hideCursor: true
    },
    cliProgress.Presets.shades_classic
  )
  channelBar.start(totalChannels, 0, { channel: '' })

  const channelsIndex: ChannelIndexStub[] = []
  const searchableIndex: SearchableChannel[] = []
  const streamsIndex: StreamIndexItem[] = []
  const ctx = {
    baseLocale,
    locationHierarchy,
    duplicateChannelIds,
    translations,
    indexed
  }

  for (let i = 0; i < totalChannels; i += WRITE_BATCH_SIZE) {
    const batch = allChannels.slice(i, i + WRITE_BATCH_SIZE)

    await Promise.all(
      batch.map(async ch => {
        const { indexStub, searchable, streams, detail } = buildChannelData(ch, ctx)
        channelsIndex.push(indexStub)
        searchableIndex.push(searchable)
        streamsIndex.push(...streams)

        await fs.writeFile(
          path.join(CHANNELS_OUT_DIR, `${ch.id}.json`),
          JSON.stringify(detail)
        )
      })
    )

    const processed = Math.min(i + WRITE_BATCH_SIZE, totalChannels)
    channelBar.update(processed, {
      channel: batch[batch.length - 1].id
    })
  }

  channelBar.stop()

  // 6. Write global index files in parallel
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
