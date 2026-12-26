import priority from '../../../../backend/app/learning/priority.json'

const features = priority.features.map(({pattern, weight}) => ({ match: new RegExp(pattern, 'i'), weight }))

// Fallback only. Use the submitted headline and opening, never photo count or article length.
export function newsValue(headline: string, body: string): number {
  const text = (headline + ' ' + body.slice(0, 360)).normalize('NFC')
  const score = features.reduce((sum, f) => sum + (f.match.test(text) ? f.weight : 0), priority.intercept)
  return Math.max(1, Math.min(10, Math.round(score)))
}

// Manam front pages, Dec 2026. Hand-estimated lead geometry excluding masthead.
// A one-nearest-neighbour regressor. Keep only measurements, never source artwork.
const examples = [
  { day: '24', photos: 0, visual: false, share: .34, layout: 'columns' },
  { day: '22', photos: 1, visual: false, share: .39, layout: 'photoSide' },
  { day: '23', photos: 2, visual: false, share: .41, layout: 'classic' },
  { day: '21', photos: 2, visual: true, share: .23, layout: 'photoTop' },
  { day: '22-Warangal', photos: 1, visual: true, share: .55, layout: 'photoFirst' }
] as const

export function leadProfile(photos: number, visual: boolean) {
  const distance = (row: typeof examples[number]) =>
    2 * Math.abs(row.photos - Math.min(2, photos)) + Number(row.visual !== visual)
  return examples.reduce((best, row) => distance(row) < distance(best) ? row : best)
}

export class PageBudgetError extends Error {}

export function checkPageBudget(page: number, limit: number) {
  if (page > limit) throw new PageBudgetError(
    `This edition needs at least ${page} pages (limit ${limit}). Increase the limit up to 12 or move stories to another edition`
  )
}
