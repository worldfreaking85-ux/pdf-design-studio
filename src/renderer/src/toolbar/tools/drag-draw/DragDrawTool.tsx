import { MenuButton } from '../common/MenuButton'

const DRAG_DRAW_ITEMS = [
  'tool.select',
  'tool.hand',
  '-',
  'insert.rect',
  'insert.rounded',
  'insert.ellipse',
  'insert.polygon',
  '-',
  'insert.line',
  'insert.arrow',
  'insert.divider',
  '-',
  'insert.textbox',
  'insert.headline'
] as const

/**
 * Drag and Draw Tool:
 * Select / Drag / Hand tools, Shapes (Rect, Rounded, Circle, Polygon, Line, Divider),
 * and Freehand / Draw text box and headline.
 */
export function DragDrawTool() {
  return <MenuButton icon="cursor" label="Drag, Draw & Shapes" items={DRAG_DRAW_ITEMS} />
}
