import { updateSelected } from '@/editor/actions'

export const LIST_PREFIX_REGEX = /^([■●▶►▪•❖◆❏➔★➢➤✓✔-]|\d+[\.\)]|[a-zA-Z][\.\)]|[ivxlcdmIVXLCDM]+[\.\)])\s+/

export type BulletStyle = '●' | '❖' | '■' | '➔' | '★' | '➢'
export type NumberFormat = '1.' | '1)' | 'A.' | 'a.' | 'I.' | 'i.'

export function applyBullet(bullet: BulletStyle): void {
  updateSelected((b) => {
    if (b.type !== 'text') return b
    const lines = b.text.split('\n')
    const allHaveThis = lines.every((l) => !l.trim() || l.startsWith(`${bullet} `))
    const newText = allHaveThis
      ? lines.map((l) => l.replace(LIST_PREFIX_REGEX, '')).join('\n')
      : lines
          .map((l) => {
            if (!l.trim()) return l
            return `${bullet} ${l.replace(LIST_PREFIX_REGEX, '')}`
          })
          .join('\n')
    return { ...b, text: newText }
  }, 'bullet-list')
}

export function toRoman(num: number): string {
  const romanMap: [number, string][] = [
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']
  ]
  let result = ''
  for (const [val, str] of romanMap) {
    while (num >= val) {
      result += str
      num -= val
    }
  }
  return result || 'i'
}

export function getNumberLabel(index: number, format: NumberFormat): string {
  switch (format) {
    case '1.': return `${index}.`
    case '1)': return `${index})`
    case 'A.': return `${String.fromCharCode(64 + ((index - 1) % 26) + 1)}.`
    case 'a.': return `${String.fromCharCode(96 + ((index - 1) % 26) + 1)}.`
    case 'I.': return `${toRoman(index).toUpperCase()}.`
    case 'i.': return `${toRoman(index)}.`
    default: return `${index}.`
  }
}

export function applyNumbering(format: NumberFormat): void {
  updateSelected((b) => {
    if (b.type !== 'text') return b
    const lines = b.text.split('\n')
    let nonBlank = 0
    const allHaveThis = lines.every((l) => {
      if (!l.trim()) return true
      nonBlank++
      return l.startsWith(`${getNumberLabel(nonBlank, format)} `)
    })
    let count = 0
    const newText = allHaveThis && nonBlank > 0
      ? lines.map((l) => l.replace(LIST_PREFIX_REGEX, '')).join('\n')
      : lines
          .map((l) => {
            if (!l.trim()) return l
            count++
            return `${getNumberLabel(count, format)} ${l.replace(LIST_PREFIX_REGEX, '')}`
          })
          .join('\n')
    return { ...b, text: newText }
  }, 'numbered-list')
}
