import type { FullStream, StreamIndexItem } from '../../../scripts/commands/types'

// Channel pages provide FullStream, while streams.json provides StreamIndexItem
export type Type = Omit<FullStream, 'editUrl' | 'reportUrl'> &
  Partial<
    Pick<FullStream, 'editUrl' | 'reportUrl'> &
      Pick<StreamIndexItem, 'feedId' | 'channelName' | 'feedName'>
  >

export type Snippet = {
  channelId: string
  hash: string
}
