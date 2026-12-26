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

type Input = { id: string; headline?: string; text: string; images: readonly string[] }
export type PhotoLayout = 'auto' | 'classic' | 'photoTop' | 'photoSide' | 'photoFirst'
type Example = { batch: string; delta: number[]; photos: number; layout: PhotoLayout }
const key = 'newsdesk.editorPreferences.v1'
const layouts = ['auto', 'classic', 'photoTop', 'photoSide', 'photoFirst']

// Use the same feature vocabulary as the base model. No raw copy or images are saved.
function vector(item: Input) {
  const text = ((item.headline ?? '') + ' ' + item.text.slice(0, 360)).normalize('NFC')
  return features.map(f => Number(f.match.test(text)))
}

export function readExamples(): Example[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) ?? '[]')
    return rows.filter((r: Example) => typeof r?.batch === 'string' && layouts.includes(r.layout) &&
      [0, 1, 2].includes(r.photos) && Array.isArray(r.delta) && r.delta.length === features.length &&
      r.delta.every(n => Number.isFinite(n) && Math.abs(n) <= 1)).slice(-100)
  } catch {
    return []
  }
}

export function recordLead(rows: Example[], news: readonly Input[], layout: PhotoLayout): Example[] {
  const [lead, ...others] = news
  if (!lead || !others.length) throw new Error('Add at least two stories')
  const batch = JSON.stringify(news.map(n => n.id).sort())
  const rest = others.map(vector)
  const delta = vector(lead).map((v, i) => v - rest.reduce((sum, x) => sum + x[i]!, 0) / rest.length)
  const photos = Math.min(2, lead.images.length)
  if (delta.every(v => v === 0) && (!photos || layout === 'auto'))
    throw new Error('No distinct topic signal. Choose a photo style or train with different topics.')
  return [...rows.filter(r => r.batch !== batch), { batch, delta, photos, layout: photos ? layout : ('auto' as const) }].slice(-100)
}

export function saveExamples(rows: Example[]) {
  localStorage.setItem(key, JSON.stringify(rows))
}

// Pairwise logistic updates compare each approved lead with the mean competing story.
// Replaying the bounded history lets editors remove a mistake without residual weights.
export function fitPreferences(rows: Example[]) {
  const weights = features.map(() => 0)
  for (const { delta } of rows) {
    const margin = delta.reduce((sum, d, i) => sum + d * weights[i]!, 0)
    weights.forEach((w, i) => { weights[i] = w * .98 + .8 * delta[i]! / (1 + Math.exp(margin)) })
  }
  return {
    boost(item: Input) {
      const score = vector(item).reduce((sum, v, i) => sum + v * weights[i]!, 0)
      return Math.max(-1.5, Math.min(1.5, score))
    },
    layout(photos: number): Exclude<PhotoLayout, 'auto'> | undefined {
      const votes = new Map<Exclude<PhotoLayout, 'auto'>, number>()
      for (const row of rows) {
        if (row.photos === Math.min(2, photos) && row.layout !== 'auto')
          votes.set(row.layout, (votes.get(row.layout) ?? 0) + 1)
      }
      const [first, second] = [...votes].sort((a,b) => b[1] - a[1])
      return first && first[1] > (second?.[1] ?? 0) ? first[0] : undefined
    }
  }
}
