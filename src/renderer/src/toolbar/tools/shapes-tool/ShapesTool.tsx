import { MenuButton } from '../common/MenuButton'

const SHAPE_ITEMS = [
  'insert.rect',     // Rectangle (M)
  'insert.rounded',  // Rounded rectangle
  'insert.ellipse',  // Circle / Ellipse (L)
  'insert.polygon',  // Polygon
  '-',
  'insert.line',     // Line
  'insert.arrow',    // Arrow
  'insert.divider'   // Divider
] as const

/**
 * Shapes Tool (Shapes icon with down arrow):
 * - Rectangle (M)
 * - Rounded rectangle
 * - Circle / Ellipse (L)
 * - Polygon
 * - Line
 * - Arrow
 * - Divider
 */
export function ShapesTool() {
  return <MenuButton icon="shape" label="Shapes" items={SHAPE_ITEMS} />
}
