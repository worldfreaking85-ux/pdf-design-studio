import type { LanguageCode } from '@/store/languageStore'

export interface FontOption {
  label: string
  value: string
  group: string
  language: LanguageCode
}

const telugu = (name: string, fallback = "'Noto Sans Telugu', sans-serif"): FontOption => ({
  label: name,
  value: `'${name}', ${fallback}`,
  group: 'Telugu',
  language: 'telugu'
})

const english = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'English',
  language: 'english'
})

const hindi = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Hindi',
  language: 'hindi'
})

const tamil = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Tamil',
  language: 'tamil'
})

const kannada = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Kannada',
  language: 'kannada'
})

const malayalam = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Malayalam',
  language: 'malayalam'
})

const bengali = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Bengali',
  language: 'bengali'
})

const marathi = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Marathi',
  language: 'marathi'
})

const gujarati = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Gujarati',
  language: 'gujarati'
})

const odia = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Odia',
  language: 'odia'
})

const punjabi = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Punjabi',
  language: 'punjabi'
})

const urdu = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Urdu',
  language: 'urdu'
})

const sanskrit = (name: string, value: string): FontOption => ({
  label: name,
  value,
  group: 'Sanskrit',
  language: 'sanskrit'
})

export const FONTS: readonly FontOption[] = [
  /* Telugu */
  telugu('Noto Serif Telugu', "'Noto Serif', serif"),
  telugu('Noto Sans Telugu', "'Manrope', sans-serif"),
  telugu('Ramabhadra'),
  telugu('Mandali'),
  telugu('NTR'),
  telugu('Gurajada'),
  telugu('Suranna', "'Noto Serif Telugu', serif"),
  telugu('Hind Guntur'),
  telugu('Anek Telugu'),
  telugu('Baloo Tammudu 2'),
  telugu('Tenali Ramakrishna'),
  telugu('Sree Krushnadevaraya', "'Noto Serif Telugu', serif"),
  telugu('Mallanna'),
  telugu('Dhurjati'),
  telugu('Timmana'),
  telugu('Sirivennela'),

  /* English */
  english('Georgia', "Georgia, 'Noto Serif Telugu', serif"),
  english('Times New Roman', "'Times New Roman', 'Noto Serif Telugu', serif"),
  english('Playfair Display', "'Playfair Display', Georgia, serif"),
  english('Merriweather', "'Merriweather', Georgia, serif"),
  english('Noto Serif', "'Noto Serif', 'Noto Serif Telugu', serif"),
  english('Manrope', "'Manrope', 'Noto Sans Telugu', sans-serif"),
  english('Inter', "'Inter', sans-serif"),
  english('Roboto', "'Roboto', sans-serif"),
  english('Montserrat', "'Montserrat', sans-serif"),
  english('Garamond', "Garamond, 'Times New Roman', serif"),
  english('Arial', "Arial, sans-serif"),

  /* Hindi */
  hindi('Rozha One', "'Rozha One', 'Noto Serif Devanagari', 'Mangal', serif"),
  hindi('Noto Serif Devanagari', "'Noto Serif Devanagari', 'Mangal', 'Nirmala UI', serif"),
  hindi('Poppins', "'Poppins', 'Noto Sans Devanagari', 'Nirmala UI', sans-serif"),
  hindi('Tiro Devanagari Hindi', "'Tiro Devanagari Hindi', 'Mangal', serif"),
  hindi('Yatra One', "'Yatra One', 'Noto Serif Devanagari', cursive"),
  hindi('Hind', "'Hind', 'Noto Sans Devanagari', sans-serif"),
  hindi('Rajdhani', "'Rajdhani', 'Noto Sans Devanagari', sans-serif"),
  hindi('Kalam', "'Kalam', 'Noto Sans Devanagari', cursive"),
  hindi('Karma', "'Karma', 'Noto Serif Devanagari', serif"),
  hindi('Noto Sans Devanagari', "'Noto Sans Devanagari', 'Mangal', 'Nirmala UI', sans-serif"),
  hindi('Mangal', "'Mangal', 'Nirmala UI', sans-serif"),

  /* Tamil */
  tamil('Noto Serif Tamil', "'Noto Serif Tamil', 'Latha', 'Nirmala UI', serif"),
  tamil('Noto Sans Tamil', "'Noto Sans Tamil', 'Latha', 'Nirmala UI', sans-serif"),
  tamil('Arima Madurai', "'Arima Madurai', 'Noto Serif Tamil', cursive"),
  tamil('Mukta Malar', "'Mukta Malar', 'Noto Sans Tamil', sans-serif"),
  tamil('Kavivanar', "'Kavivanar', 'Noto Sans Tamil', cursive"),
  tamil('Catamaran', "'Catamaran', 'Noto Sans Tamil', sans-serif"),
  tamil('Baloo Thambi 2', "'Baloo Thambi 2', 'Noto Sans Tamil', cursive"),
  tamil('Anek Tamil', "'Anek Tamil', 'Noto Sans Tamil', sans-serif"),
  tamil('Latha', "'Latha', 'Nirmala UI', sans-serif"),

  /* Kannada */
  kannada('Noto Serif Kannada', "'Noto Serif Kannada', 'Tunga', 'Nirmala UI', serif"),
  kannada('Noto Sans Kannada', "'Noto Sans Kannada', 'Tunga', 'Nirmala UI', sans-serif"),
  kannada('Baloo Tamma 2', "'Baloo Tamma 2', 'Noto Sans Kannada', cursive"),
  kannada('Hubballi', "'Hubballi', 'Noto Sans Kannada', cursive"),
  kannada('Tiro Kannada', "'Tiro Kannada', 'Tunga', serif"),
  kannada('Anek Kannada', "'Anek Kannada', 'Noto Sans Kannada', sans-serif"),
  kannada('Tunga', "'Tunga', 'Nirmala UI', sans-serif"),

  /* Malayalam */
  malayalam('Noto Serif Malayalam', "'Noto Serif Malayalam', 'Kartika', 'Nirmala UI', serif"),
  malayalam('Noto Sans Malayalam', "'Noto Sans Malayalam', 'Kartika', 'Nirmala UI', sans-serif"),
  malayalam('Gayathri', "'Gayathri', 'Noto Sans Malayalam', sans-serif"),
  malayalam('Manjari', "'Manjari', 'Noto Sans Malayalam', sans-serif"),
  malayalam('Chilanka', "'Chilanka', 'Noto Sans Malayalam', cursive"),
  malayalam('Baloo Chettan 2', "'Baloo Chettan 2', 'Noto Sans Malayalam', cursive"),
  malayalam('Anek Malayalam', "'Anek Malayalam', 'Noto Sans Malayalam', sans-serif"),
  malayalam('Kartika', "'Kartika', 'Nirmala UI', sans-serif"),

  /* Bengali */
  bengali('Noto Serif Bengali', "'Noto Serif Bengali', 'Vrinda', 'Nirmala UI', serif"),
  bengali('Noto Sans Bengali', "'Noto Sans Bengali', 'Vrinda', 'Nirmala UI', sans-serif"),
  bengali('Galada', "'Galada', 'Noto Serif Bengali', cursive"),
  bengali('Mina', "'Mina', 'Noto Sans Bengali', sans-serif"),
  bengali('Tiro Bangla', "'Tiro Bangla', 'Vrinda', serif"),
  bengali('Atma', "'Atma', 'Noto Sans Bengali', cursive"),
  bengali('Baloo Da 2', "'Baloo Da 2', 'Noto Sans Bengali', cursive"),
  bengali('Anek Bangla', "'Anek Bangla', 'Noto Sans Bengali', sans-serif"),
  bengali('Vrinda', "'Vrinda', 'Nirmala UI', sans-serif"),

  /* Marathi */
  marathi('Rozha One', "'Rozha One', 'Noto Serif Devanagari', 'Mangal', serif"),
  marathi('Noto Serif Devanagari', "'Noto Serif Devanagari', 'Mangal', 'Nirmala UI', serif"),
  marathi('Modak', "'Modak', 'Noto Sans Devanagari', cursive"),
  marathi('Yatra One', "'Yatra One', 'Noto Serif Devanagari', cursive"),
  marathi('Tiro Devanagari Marathi', "'Tiro Devanagari Marathi', 'Mangal', serif"),
  marathi('Baloo 2', "'Baloo 2', 'Noto Sans Devanagari', cursive"),
  marathi('Sahitya', "'Sahitya', 'Noto Serif Devanagari', serif"),
  marathi('Noto Sans Devanagari', "'Noto Sans Devanagari', 'Mangal', sans-serif"),

  /* Gujarati */
  gujarati('Noto Serif Gujarati', "'Noto Serif Gujarati', 'Shruti', 'Nirmala UI', serif"),
  gujarati('Noto Sans Gujarati', "'Noto Sans Gujarati', 'Shruti', 'Nirmala UI', sans-serif"),
  gujarati('Rasa', "'Rasa', 'Noto Serif Gujarati', serif"),
  gujarati('Mogra', "'Mogra', 'Noto Sans Gujarati', cursive"),
  gujarati('Shrikhand', "'Shrikhand', 'Noto Sans Gujarati', cursive"),
  gujarati('Baloo Bhai 2', "'Baloo Bhai 2', 'Noto Sans Gujarati', cursive"),
  gujarati('Anek Gujarati', "'Anek Gujarati', 'Noto Sans Gujarati', sans-serif"),
  gujarati('Shruti', "'Shruti', 'Nirmala UI', sans-serif"),

  /* Odia */
  odia('Noto Serif Odia', "'Noto Serif Odia', 'Kalinga', 'Nirmala UI', serif"),
  odia('Noto Sans Odia', "'Noto Sans Odia', 'Kalinga', 'Nirmala UI', sans-serif"),
  odia('Baloo Bhaina 2', "'Baloo Bhaina 2', 'Noto Sans Odia', cursive"),
  odia('Anek Odia', "'Anek Odia', 'Noto Sans Odia', sans-serif"),
  odia('Kalinga', "'Kalinga', 'Nirmala UI', sans-serif"),

  /* Punjabi */
  punjabi('Noto Serif Gurmukhi', "'Noto Serif Gurmukhi', 'Raavi', 'Nirmala UI', serif"),
  punjabi('Noto Sans Gurmukhi', "'Noto Sans Gurmukhi', 'Raavi', 'Nirmala UI', sans-serif"),
  punjabi('Baloo Paaji 2', "'Baloo Paaji 2', 'Noto Sans Gurmukhi', cursive"),
  punjabi('Anek Gurmukhi', "'Anek Gurmukhi', 'Noto Sans Gurmukhi', sans-serif"),
  punjabi('Raavi', "'Raavi', 'Nirmala UI', sans-serif"),

  /* Urdu */
  urdu('Noto Nastaliq Urdu', "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Urdu Typesetting', serif"),
  urdu('Noto Sans Arabic', "'Noto Sans Arabic', 'Arial', sans-serif"),
  urdu('Gulzar', "'Gulzar', 'Noto Nastaliq Urdu', serif"),
  urdu('Amiri', "'Amiri', 'Noto Naskh Arabic', serif"),

  /* Sanskrit */
  sanskrit('Noto Serif Devanagari', "'Noto Serif Devanagari', 'Sanskrit 2003', 'Mangal', serif"),
  sanskrit('Rozha One', "'Rozha One', 'Noto Serif Devanagari', serif"),
  sanskrit('Tiro Devanagari Sanskrit', "'Tiro Devanagari Sanskrit', 'Mangal', serif"),
  sanskrit('Sanskrit 2003', "'Sanskrit 2003', 'Mangal', serif")
]

export const fontValue = (label: string): string =>
  FONTS.find((f) => f.label === label)?.value ?? FONTS[0]!.value

export const getFontsForLanguage = (language: LanguageCode): readonly FontOption[] =>
  FONTS.filter((f) => f.language === language)

export const getDefaultFontForLanguage = (language: LanguageCode): string => {
  const match = FONTS.find((f) => f.language === language)
  return match?.value ?? FONTS[0]!.value
}
