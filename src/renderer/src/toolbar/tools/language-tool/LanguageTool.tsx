import { Icon } from '@/components/ui/Icon'
import { setTextStyle } from '@/editor/actions'
import { getDefaultFontForLanguage } from '@/editor/fonts'
import type { TextBlock } from '@/editor/model/types'
import { useSelectedBlocks } from '@/editor/state'
import { toast } from '@/store/uiStore'
import { useTabs } from '@/store/tabStore'
import {
  useLanguage,
  INDIAN_LANGUAGES,
  type LanguageCode
} from '@/store/languageStore'

export function LanguageTool() {
  const currentLanguage = useLanguage((s) => s.currentLanguage)
  const setLanguage = useLanguage((s) => s.setLanguage)
  const selectedBlocks = useSelectedBlocks().filter((b): b is TextBlock => b.type === 'text')

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value as LanguageCode
    setLanguage(newLang)
    useTabs.getState().setActiveTabLanguage(newLang)

    const langInfo = INDIAN_LANGUAGES.find((l) => l.code === newLang)
    const newFont = getDefaultFontForLanguage(newLang)

    // If blocks are selected, also update their font family to match the selected language
    if (selectedBlocks.length > 0) {
      setTextStyle({ fontFamily: newFont })
    }

    if (langInfo) {
      toast(`Language: ${langInfo.nativeName}`)
    }
  }

  const currentInfo = INDIAN_LANGUAGES.find((l) => l.code === currentLanguage)

  return (
    <div
      className="lang-tool-container"
      title={`News Language: ${currentInfo ? `${currentInfo.nativeName} (${currentInfo.name})` : 'Language'}`}
    >
      <span className="lang-tool-icon" aria-hidden="true">
        <Icon name="languages" size={14} />
      </span>
      <select
        className="sel lang-sel"
        aria-label="News Language"
        value={currentLanguage}
        onChange={handleChange}
      >
        {INDIAN_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName}
          </option>
        ))}
      </select>
    </div>
  )
}
