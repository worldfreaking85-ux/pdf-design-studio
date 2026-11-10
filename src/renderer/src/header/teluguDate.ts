/**
 * Telugu Calendar & Date Utilities for Newspaper Mastheads & Datelines
 */

const TELUGU_DAYS = [
  'ఆదివారం',
  'సోమవారం',
  'మంగళవారం',
  'బుధవారం',
  'గురువారం',
  'శుక్రవారం',
  'శనివారం'
]

const TELUGU_MONTHS = [
  'జనవరి',
  'ఫిబ్రవరి',
  'మార్చి',
  'ఏప్రిల్',
  'మే',
  'జూన్',
  'జూలై',
  'ఆగస్టు',
  'సెప్టెంబర్',
  'అక్టోబర్',
  'నవంబర్',
  'డిసెంబర్'
]

/**
 * Returns formatted Telugu date:
 * e.g. "శనివారం, 24 అక్టోబర్ 2026"
 */
export function formatTeluguDate(date: Date = new Date()): string {
  const dayName = TELUGU_DAYS[date.getDay()] ?? 'ఆదివారం'
  const dayNum = date.getDate()
  const monthName = TELUGU_MONTHS[date.getMonth()] ?? 'జనవరి'
  const year = date.getFullYear()

  return `${dayName}, ${dayNum} ${monthName} ${year}`
}

/**
 * Returns short Telugu date without day:
 * e.g. "24 అక్టోబర్ 2026"
 */
export function formatShortTeluguDate(date: Date = new Date()): string {
  const dayNum = date.getDate()
  const monthName = TELUGU_MONTHS[date.getMonth()] ?? 'జనవరి'
  const year = date.getFullYear()

  return `${dayNum} ${monthName} ${year}`
}
