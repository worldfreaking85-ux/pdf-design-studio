import { MenuButton } from '../common/MenuButton'

const TEXT_ITEMS = [
  'insert.subtitle', // Subtitle
  'insert.body',     // Body text
  'insert.caption',  // Caption
  'insert.section',  // Section heading
  'insert.quote'     // Quote
] as const

/**
 * More Text Styles Tool (Lines with down arrow):
 * - Subtitle
 * - Body text
 * - Caption
 * - Section heading
 * - Quote
 */
export function MoreTextStyles() {
  return <MenuButton icon="paragraph" label="More text styles" items={TEXT_ITEMS} />
}
