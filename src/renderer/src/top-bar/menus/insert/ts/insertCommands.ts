import type { IconName } from '@/components/ui/Icon'
import { insertBlocks, insertImageFile, pickImageFile, placement } from '@/editor/actions'
import { makeShape, makeText, SHAPE_LABELS, TEXT_PRESETS } from '@/editor/model/defaults'
import type { ShapeKind, TextRole } from '@/editor/model/types'
import type { NewsCategory } from '@/ai/categories'
import { CATEGORY_COLOR, LABEL_NEUTRAL } from '@/editor/paperStyle'
import { activeLayerId } from '@/editor/state'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useView } from '@/store/viewStore'
import { defineCommands, type Command } from '@/editor/commands/registry'

const TEXT_ICONS: Record<TextRole, IconName> = {
  textbox: 'text',
  headline: 'heading',
  subtitle: 'subtitle',
  body: 'paragraph',
  caption: 'caption',
  section: 'section',
  quote: 'quote'
}

const SHAPE_ICONS: Record<ShapeKind, IconName> = {
  rect: 'rect',
  rounded: 'roundedRect',
  ellipse: 'ellipse',
  polygon: 'polygon',
  line: 'line',
  arrow: 'arrow',
  divider: 'divider'
}

const setup = () => useDocument.getState().doc.setup
const base = () => ({ x: 0, y: 0, layerId: activeLayerId() })

/** House colour of the section of the selected story, or neutral ink when nothing with a section is selected. */
export function sectionColor(): string {
  const { pageId, ids } = useSelection.getState()
  const page = useDocument.getState().doc.pages.find((p) => p.id === pageId)
  const category = page?.blocks.find((b) => ids.includes(b.id) && b.story)?.story?.category
  return category && category in CATEGORY_COLOR ? CATEGORY_COLOR[category as NewsCategory] : LABEL_NEUTRAL
}

export function registerInsertCommands(): void {
  const textCommands: Command[] = (Object.keys(TEXT_PRESETS) as TextRole[]).map((role) => ({
    id: `insert.${role}`,
    label: TEXT_PRESETS[role].label,
    icon: TEXT_ICONS[role],
    keys: role === 'textbox' ? 'T' : role === 'headline' ? 'H' : role === 'body' ? 'P' : undefined,
    run: () => {
      const made = makeText(role, setup(), base())
      const block = role === 'section' ? { ...made, style: { ...made.style, color: sectionColor() } } : made
      const placed = { ...block, ...placement(block.w, block.h) }
      insertBlocks([placed])
      useView.getState().set({ tool: 'select', editingId: placed.id })
    }
  }))

  const shapeCommands: Command[] = (Object.keys(SHAPE_LABELS) as ShapeKind[]).map((shape) => ({
    id: `insert.${shape}`,
    label: SHAPE_LABELS[shape],
    icon: SHAPE_ICONS[shape],
    keys: shape === 'rect' ? 'M' : shape === 'ellipse' ? 'L' : undefined,
    run: () => {
      const block = makeShape(shape, setup(), base())
      insertBlocks([{ ...block, ...placement(block.w, block.h) }])
      useView.getState().set({ tool: 'select' })
    }
  }))

  defineCommands([
    ...textCommands,
    {
      id: 'insert.image',
      label: 'Image…',
      icon: 'image',
      keys: 'Mod+Shift+I',
      run: () => pickImageFile((file) => void insertImageFile(file))
    },
    ...shapeCommands
  ])
}

// Auto-register on import
registerInsertCommands()
