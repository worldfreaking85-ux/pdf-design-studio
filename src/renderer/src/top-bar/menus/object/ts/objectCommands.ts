import { updateSelected } from '@/editor/actions'
import { findPage, reorderBlocks, updateBlocks, type ZOrder } from '@/editor/model/docOps'
import { normalizeAngle } from '@/editor/model/geometry'
import { activePageId, getSelection } from '@/editor/state'
import { uid } from '@/lib/ids'
import { useDocument } from '@/store/documentStore'
import { toast } from '@/store/uiStore'
import { editableCount, hasEditable } from '@/editor/commands/helpers'
import { defineCommands, type Command } from '@/editor/commands/registry'

const commit: ReturnType<typeof useDocument.getState>['commit'] = (...a) => useDocument.getState().commit(...a)

export function setLocked(locked: boolean, wholePage = false): void {
  const sel = getSelection()
  const pageId = wholePage ? activePageId() : sel?.pageId
  const page = findPage(useDocument.getState().doc, pageId ?? null)
  if (!page || !pageId) return
  const ids = wholePage ? new Set(page.blocks.map((b) => b.id)) : sel!.ids
  commit((d) => updateBlocks(d, pageId, ids, (b) => (b.locked === locked ? b : { ...b, locked })))
  toast(locked ? 'Locked' : 'Unlocked')
}

export function reorder(to: ZOrder): void {
  const sel = getSelection()
  if (sel?.editable.length) commit((d) => reorderBlocks(d, sel.pageId, sel.editableIds, to))
}

export const nudge = (dx: number, dy: number): void => {
  updateSelected((b) => ({ ...b, x: b.x + dx, y: b.y + dy }), 'nudge')
}

const NUDGES: Command[] = (
  [
    ['Left', -1, 0],
    ['Right', 1, 0],
    ['Up', 0, -1],
    ['Down', 0, 1]
  ] as const
).flatMap(([dir, x, y]) => [
  { id: `object.nudge${dir}`, label: `Nudge ${dir.toLowerCase()}`, keys: `Arrow${dir}`, enabled: hasEditable, run: () => nudge(x, y) },
  { id: `object.nudge${dir}10`, label: `Nudge ${dir.toLowerCase()} ×10`, keys: `Shift+Arrow${dir}`, enabled: hasEditable, run: () => nudge(x * 10, y * 10) }
])

export function registerObjectCommands(): void {
  defineCommands([
    {
      id: 'object.group',
      label: 'Group',
      icon: 'group',
      keys: 'Mod+G',
      enabled: () => editableCount() >= 2,
      run: () => {
        const groupId = uid('g')
        if (updateSelected((b) => ({ ...b, groupId }))) toast('Grouped')
      }
    },
    {
      id: 'object.ungroup',
      label: 'Ungroup',
      icon: 'ungroup',
      keys: 'Mod+Shift+G',
      enabled: () => getSelection()?.editable.some((b) => b.groupId) ?? false,
      run: () => {
        if (updateSelected((b) => (b.groupId ? { ...b, groupId: null } : b))) toast('Ungrouped')
      }
    },
    {
      id: 'object.lock',
      label: 'Lock',
      icon: 'lock',
      keys: 'Mod+L',
      enabled: () => getSelection()?.blocks.some((b) => !b.locked) ?? false,
      run: () => setLocked(true)
    },
    {
      id: 'object.unlock',
      label: 'Unlock',
      icon: 'unlock',
      enabled: () => getSelection()?.blocks.some((b) => b.locked) ?? false,
      run: () => setLocked(false)
    },
    {
      id: 'object.unlockAll',
      label: 'Unlock all on page',
      keys: 'Mod+Alt+L',
      run: () => setLocked(false, true)
    },
    { id: 'object.front', label: 'Bring to front', icon: 'toFront', keys: 'Mod+Shift+]', enabled: hasEditable, run: () => reorder('front') },
    { id: 'object.forward', label: 'Bring forward', icon: 'forward', keys: 'Mod+]', enabled: hasEditable, run: () => reorder('forward') },
    { id: 'object.backward', label: 'Send backward', icon: 'backward', keys: 'Mod+[', enabled: hasEditable, run: () => reorder('backward') },
    { id: 'object.back', label: 'Send to back', icon: 'toBack', keys: 'Mod+Shift+[', enabled: hasEditable, run: () => reorder('back') },
    {
      id: 'object.rotateCw',
      label: 'Rotate 90° clockwise',
      icon: 'rotateCw',
      enabled: hasEditable,
      run: () => updateSelected((b) => ({ ...b, rotation: normalizeAngle(b.rotation + 90) }))
    },
    {
      id: 'object.rotateCcw',
      label: 'Rotate 90° counter-clockwise',
      icon: 'rotateCcw',
      enabled: hasEditable,
      run: () => updateSelected((b) => ({ ...b, rotation: normalizeAngle(b.rotation - 90) }))
    },
    ...NUDGES
  ])
}

// Auto-register on import
registerObjectCommands()
