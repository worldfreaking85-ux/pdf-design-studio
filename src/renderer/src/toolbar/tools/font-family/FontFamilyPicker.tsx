import { setTextStyle } from '@/editor/actions'
import { FONTS, getFontsForLanguage, type FontOption } from '@/editor/fonts'
import type { TextBlock } from '@/editor/model/types'
import { useSelectedBlocks } from '@/editor/state'
import { useLanguage, INDIAN_LANGUAGES } from '@/store/languageStore'

const MIXED = ''

function common<T>(blocks: TextBlock[], pick: (b: TextBlock) => T): T | typeof MIXED {
  const first = pick(blocks[0]!)
  return blocks.every((b) => pick(b) === first) ? first : MIXED
}

/** Font Family Dropdown (Font ∨) */
export function FontFamilyPicker() {
  const currentLanguage = useLanguage((s) => s.currentLanguage)
  const texts = useSelectedBlocks().filter((b): b is TextBlock => b.type === 'text')
  const none = texts.length === 0
  const family = none ? MIXED : common(texts, (b) => b.style.fontFamily)
  const unknownFamily = family !== MIXED && !FONTS.some((f) => f.value === family)
  const hint = none ? ' — select a text frame first' : ''

  // Language metadata
  const currentLangInfo = INDIAN_LANGUAGES.find((l) => l.code === currentLanguage)
  const langLabel = currentLangInfo ? `${currentLangInfo.nativeName} Fonts` : 'Fonts'

  // Primary fonts for the active language
  const primaryFonts = getFontsForLanguage(currentLanguage)

  // Secondary fonts (English fonts for numbers/sub-headings if not already English)
  const secondaryFonts = currentLanguage !== 'english'
    ? getFontsForLanguage('english')
    : getFontsForLanguage('telugu')
  const secondaryGroupLabel = currentLanguage !== 'english' ? 'English Fonts' : 'తెలుగు Fonts'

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

      {/* Active Language Fonts */}
      <optgroup label={langLabel}>
        {primaryFonts.map((f: FontOption) => (
          <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
            {f.label}
          </option>
        ))}
      </optgroup>

      {/* Secondary Companion Fonts */}
      <optgroup label={secondaryGroupLabel}>
        {secondaryFonts.map((f: FontOption) => (
          <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
            {f.label}
          </option>
        ))}
      </optgroup>
    </select>
  )
}
