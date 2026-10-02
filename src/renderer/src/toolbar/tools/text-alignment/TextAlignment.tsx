import { MenuButton } from '../common/MenuButton'

const ALIGN_ITEMS = [
  'text.align.left',    // Left align
  'text.align.center',  // Center align
  'text.align.right',   // Right align
  'text.align.justify'  // Justify
] as const

/**
 * Text Alignment Tool (Horizontal lines with down arrow):
 * - Align Left
 * - Align Center
 * - Align Right
 * - Justify
 */
export function TextAlignment() {
  return <MenuButton icon="alignLeft" label="Text alignment" items={ALIGN_ITEMS} />
}
