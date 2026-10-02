import { setTextStyle } from '@/editor/actions'
import { FONTS, type FontOption } from '@/editor/fonts'
import type { TextBlock } from '@/editor/model/types'
import { useSelectedBlocks } from '@/editor/state'

const GROUPS: FontOption['group'][] = ['Telugu', 'English']
const MIXED = ''

function common<T>(blocks: TextBlock[], pick: (b: TextBlock) => T): T | typeof MIXED {
  const first = pick(blocks[0]!)
  return blocks.every((b) => pick(b) === first) ? first : MIXED
}

/** Font Family Dropdown (Font ∨) */
export function FontFamilyPicker() {
  const texts = useSelectedBlocks().filter((b): b is TextBlock => b.type === 'text')
  const none = texts.length === 0
  const family = none ? MIXED : common(texts, (b) => b.style.fontFamily)
  const unknownFamily = family !== MIXED && !FONTS.some((f) => f.value === family)
  const hint = none ? ' — select a text frame first' : ''

  return (
    <select
      className="sel font-sel"
      aria-label="Font"
      title={`Font${hint}`}
      disabled={none}
      value={family}
      style={family !== MIXED ? { fontFamily: family } : undefined}
      onChange={(e) => setTextStyle({ fontFamily: e.target.value })}
    >
      <option value={MIXED} hidden>
        {none ? 'Font' : 'Mixed fonts'}
      </option>
      {unknownFamily && <option value={family}>Custom font</option>}
      {GROUPS.map((group) => (
        <optgroup key={group} label={group}>
          {FONTS.filter((f) => f.group === group).map((f) => (
            <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
              {f.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}
