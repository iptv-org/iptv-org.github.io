import type { FullStream } from '../../../scripts/commands/types'

// Channel pages provide FullStream, while streams.json provides StreamIndexItem
export type Type = Omit<FullStream, 'editUrl' | 'reportUrl'> &
  Partial<Pick<FullStream, 'editUrl' | 'reportUrl'>>

export type Snippet = {
  channelId: string
  hash: string
}
