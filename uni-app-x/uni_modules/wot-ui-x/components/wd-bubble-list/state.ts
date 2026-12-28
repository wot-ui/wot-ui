import { resolveAiEntityKey, type AiEntityKeyOption } from '../../common/ai-contract'

export interface BubbleListItem {
  [field: string]: unknown
}

export interface BubbleListLayout {
  keys: string[]
  heights: number[]
  viewport: number
}

export interface BubbleListFollowState {
  following: boolean
  unreadCount: number
}

export function resolveBubbleListKeys(items: readonly BubbleListItem[], option: AiEntityKeyOption<BubbleListItem>): string[] {
  const keys = items.map((item, index) => resolveAiEntityKey(item, index, option))
  if (new Set(keys).size !== keys.length) throw new Error('BubbleList requires unique message keys')
  return keys
}

export function countAppended(previous: string[], current: string[]): number {
  const last = previous[previous.length - 1]
  const index = current.indexOf(last)
  if (index < 0) return 0
  const known = new Set(previous)
  return current.slice(index + 1).filter((key) => !known.has(key)).length
}

export function bottomOf(layout: BubbleListLayout): number {
  return Math.max(0, layout.heights.reduce((total, height) => total + height, 0) - layout.viewport)
}

export function scrollForLayout(previous: BubbleListLayout | null, current: BubbleListLayout, scrollTop: number, following: boolean): number {
  const bottom = bottomOf(current)
  if (following) return bottom
  const offsets = new Map<string, number>()
  let offset = 0
  current.keys.forEach((key, index) => {
    offsets.set(key, offset)
    offset += current.heights[index]
  })
  if (previous) {
    let top = 0
    for (let index = 0; index < previous.keys.length; index++) {
      const height = previous.heights[index]
      const newTop = offsets.get(previous.keys[index])
      if (top + height > scrollTop && newTop !== undefined) return Math.min(bottom, Math.max(0, newTop + scrollTop - top))
      top += height
    }
  }
  return Math.min(bottom, Math.max(0, scrollTop))
}
