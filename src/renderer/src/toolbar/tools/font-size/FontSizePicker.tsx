import { setTextStyle } from '@/editor/actions'
import type { TextBlock } from '@/editor/model/types'
import { useSelectedBlocks } from '@/editor/state'

const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 72, 96, 120]
const MIXED = ''

function common<T>(blocks: TextBlock[], pick: (b: TextBlock) => T): T | typeof MIXED {
  const first = pick(blocks[0]!)
  return blocks.every((b) => pick(b) === first) ? first : MIXED
}

/** Font Size Dropdown (Size ∨) */
export function FontSizePicker() {
  const texts = useSelectedBlocks().filter((b): b is TextBlock => b.type === 'text')
  const none = texts.length === 0
  const size = none ? MIXED : common(texts, (b) => b.style.fontSize)
  const sizes = size !== MIXED && !SIZES.includes(size) ? [...SIZES, size].sort((a, b) => a - b) : SIZES
  const hint = none ? ' — select a text frame first' : ''

  return (
    <select
      className="sel size-sel"
      aria-label="Font size"
      title={`Font size${hint}`}
      disabled={none}
      value={String(size)}
      onChange={(e) => setTextStyle({ fontSize: Number(e.target.value) })}
    >
      <option value={MIXED} hidden>
        {none ? 'Size' : '–'}
      </option>
      {sizes.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  )
}
