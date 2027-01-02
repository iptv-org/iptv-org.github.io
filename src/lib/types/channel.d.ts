// Shapes of the compiled JSON data are derived from the compiler to keep them in sync
import type { ChannelDetail, ChannelIndexStub, HistoryEntry } from '../../../scripts/commands/types'

export type Stub = ChannelIndexStub

export type Detail = ChannelDetail

export type HistoryGroup = Extract<HistoryEntry, { type: 'group' }>

export type HistoryItem = Extract<HistoryEntry, { type: 'channel' }>
