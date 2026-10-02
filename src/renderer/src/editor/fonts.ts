export interface FontOption {
  label: string
  value: string
  group: 'Telugu' | 'English'
}

const telugu = (name: string, fallback = "'Noto Sans Telugu', sans-serif"): FontOption => ({
  label: name,
  value: `'${name}', ${fallback}`,
  group: 'Telugu'
})

export const FONTS: readonly FontOption[] = [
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
  { label: 'Noto Serif', value: "'Noto Serif', 'Noto Serif Telugu', serif", group: 'English' },
  { label: 'Manrope', value: "'Manrope', 'Noto Sans Telugu', sans-serif", group: 'English' },
  { label: 'Georgia', value: "Georgia, 'Noto Serif Telugu', serif", group: 'English' },
  { label: 'Times New Roman', value: "'Times New Roman', 'Noto Serif Telugu', serif", group: 'English' }
]

export const fontValue = (label: string): string => FONTS.find((f) => f.label === label)?.value ?? FONTS[0]!.value
