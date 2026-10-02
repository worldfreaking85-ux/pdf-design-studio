import { MenuButton } from '../common/MenuButton'

const ARRANGE_ITEMS = [
  'edit.duplicate', // Duplicate
  '-',
  'object.group',   // Group
  'object.ungroup', // Ungroup
  'object.lock',    // Lock
  '-',
  'object.front',   // Bring to front
  'object.back'     // Send to back
] as const

/**
 * Arrange Tool (Stacked layers icon with down arrow):
 * - Duplicate
 * - Group
 * - Ungroup
 * - Lock
 * - Bring to front
 * - Send to back
 */
export function ArrangeTool() {
  return <MenuButton icon="layers" label="Arrange — duplicate, group, lock, order" items={ARRANGE_ITEMS} />
}
