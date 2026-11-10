import { create } from 'zustand'

export type LanguageCode =
  | 'telugu'
  | 'english'
  | 'hindi'
  | 'tamil'
  | 'kannada'
  | 'malayalam'
  | 'bengali'
  | 'marathi'
  | 'gujarati'
  | 'odia'
  | 'punjabi'
  | 'urdu'
  | 'sanskrit'

export interface LanguageInfo {
  code: LanguageCode
  name: string
  nativeName: string
  shortLabel: string
}

export const INDIAN_LANGUAGES: readonly LanguageInfo[] = [
  { code: 'telugu', name: 'Telugu', nativeName: 'తెలుగు', shortLabel: 'తె' },
  { code: 'english', name: 'English', nativeName: 'English', shortLabel: 'EN' },
  { code: 'hindi', name: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'हि' },
  { code: 'tamil', name: 'Tamil', nativeName: 'தமிழ்', shortLabel: 'த' },
  { code: 'kannada', name: 'Kannada', nativeName: 'ಕನ್ನಡ', shortLabel: 'ಕ' },
  { code: 'malayalam', name: 'Malayalam', nativeName: 'മലയാളം', shortLabel: 'മ' },
  { code: 'bengali', name: 'Bengali', nativeName: 'বাংলা', shortLabel: 'বা' },
  { code: 'marathi', name: 'Marathi', nativeName: 'मराठी', shortLabel: 'म' },
  { code: 'gujarati', name: 'Gujarati', nativeName: 'ગુજરાતી', shortLabel: 'ગુ' },
  { code: 'odia', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', shortLabel: 'ଓ' },
  { code: 'punjabi', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', shortLabel: 'ਪੰ' },
  { code: 'urdu', name: 'Urdu', nativeName: 'اردو', shortLabel: 'ار' },
  { code: 'sanskrit', name: 'Sanskrit', nativeName: 'संस्कृतम्', shortLabel: 'सं' }
]

const STORAGE_KEY = 'newsdesk_selected_language'

const getInitialLanguage = (): LanguageCode => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && INDIAN_LANGUAGES.some((l) => l.code === saved)) {
      return saved as LanguageCode
    }
  } catch {
    // fallback
  }
  return 'telugu'
}

interface LanguageState {
  currentLanguage: LanguageCode
  setLanguage: (lang: LanguageCode) => void
}

export const useLanguage = create<LanguageState>()((set) => ({
  currentLanguage: getInitialLanguage(),
  setLanguage: (currentLanguage) => {
    try {
      localStorage.setItem(STORAGE_KEY, currentLanguage)
    } catch {
      // ignore
    }
    set({ currentLanguage })
  }
}))
