import type { CleanLogo } from '../../../scripts/commands/types'

export type Type = CleanLogo

export type Snippet = Pick<CleanLogo, 'url' | 'width' | 'height'>
