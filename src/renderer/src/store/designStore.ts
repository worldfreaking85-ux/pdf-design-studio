import { create } from 'zustand'
import type { Block } from '@/editor/model/types'

/**
 * The blocks exactly as the AI placed them (this session), plus the same blocks
 * after a paper-size conversion. A designed story whose blocks match none of
 * these references has been edited by the user.
 */
interface DesignState {
  originals: Record<string, readonly Block[]>
  /** `pageId:newsId` → ids of the blocks the AI placed for that story. */
  storyIds: Record<string, string[]>
  remember: (pageId: string, blocks: readonly Block[]) => void
  /** Accepts the converted version of every untouched AI block (old → new). */
  carry: (converted: ReadonlyMap<Block, Block>) => void
}

export const useDesign = create<DesignState>()((set) => ({
  originals: {},
  storyIds: {},
  remember: (pageId, blocks) =>
    set((s) => {
      const originals = { ...s.originals }
      const storyIds = { ...s.storyIds }
      const fresh = new Set<string>()
      for (const b of blocks) {
        originals[b.id] = [b]
        if (!b.story) continue
        const key = `${pageId}:${b.story.newsId}`
        if (!fresh.has(key)) storyIds[key] = []
        fresh.add(key)
        storyIds[key]!.push(b.id)
      }
      return { originals, storyIds }
    }),
  carry: (converted) =>
    set((s) => {
      const originals = { ...s.originals }
      for (const [id, refs] of Object.entries(s.originals)) {
        const extra = refs.flatMap((r) => (converted.has(r) ? [converted.get(r)!] : []))
        if (extra.length) originals[id] = [...refs, ...extra]
      }
      return { originals }
    })
}))

/** true = changed by the user, false = untouched, null = not designed in this session. */
export function isEdited(key: string, blocks: readonly Block[], s: Pick<DesignState, 'originals' | 'storyIds'>): boolean | null {
  const ids = s.storyIds[key]
  if (!ids) return null
  const current = new Map(blocks.map((b) => [b.id, b]))
  return ids.length !== blocks.length || ids.some((id) => !s.originals[id]?.includes(current.get(id)!))
}
