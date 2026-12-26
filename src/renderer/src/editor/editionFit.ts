import art from '../../../../backend/app/learning/art.json'
import { designNews, type DesignResult } from './autoLayout'
import { PageBudgetError } from './editionPolicy'
import { useReporters } from '@/store/reportersStore'
import { useDocument } from '@/store/documentStore'

export function fitCost(result: DesignResult): number {
  const gaps = (result.spaceReports ?? []).map(page => {
    const mean = 1 - page.usedHeight / Math.max(1, page.totalHeight)
    const worst = page.slackHeight / Math.max(1, page.totalHeight)
    return Math.max(0, mean - art.footTarget) + .35 * Math.max(0, worst - art.footTarget)
  })
  return (result.faults ?? 0) * 10000 + result.pages.length * 20 +
    gaps.reduce((sum, gap) => sum + gap, 0) + .02 * result.continued
}

// Dry runs share the layout seed. A competing density must improve the measured
// result; a shorter edition never wins over a clean one by clipping its copy.
export async function fitEdition(...args: Parameters<typeof designNews>): Promise<DesignResult> {
  const [news, categories, plan, steps = {}] = args
  if (!news.length || steps.clip || steps.layout || steps.inside || useReporters.getState().orderMode === 'manual')
    return designNews(...args)
  const original = useDocument.getState().doc
  let best: DesignResult | undefined
  let run = steps.run
  let limitError: PageBudgetError | undefined
  const trials: { density: string; pages: number; faults: number; slack: number }[] = []
  for (const density of ['standard', 'compact', 'balanced', 'open', 'large', 'feature'] as const) {
    if (density === 'compact' && best?.pages.length === 1 && !best.faults) continue
    if (density === 'balanced' && best?.density !== 'compact') continue
    if (density === 'feature' && (best?.pages.length !== 1 || (best.spaceReports?.[0]?.emptyPercentage ?? 0) < 12)) break
    if (density === 'large' && best && (best.spaceReports ?? []).every(p => p.emptyPercentage <= 3)) break
    try {
      const attempt = await designNews(news, categories, plan, { ...steps, run, density, dryRun: true })
      run = attempt.run
      trials.push({ density, pages: attempt.pages.length, faults: attempt.faults ?? 0,
        slack: Math.max(0, ...(attempt.spaceReports ?? []).map(p => p.emptyPercentage)) })
      if (!best || fitCost(attempt) < fitCost(best) - .01) best = attempt
      if (density === 'standard' && !attempt.faults && trials[0]!.slack <= 3) break
    } catch (error) {
      if (!(error instanceof PageBudgetError)) throw error
      limitError = error
    }
  }
  if (!best) throw limitError
  if (original !== useDocument.getState().doc) throw new Error('News or pages changed while measuring. Review again.')
  const result = steps.dryRun ? best : await designNews(news, categories, plan, { ...steps, run, density: best.density })
  return { ...result, trials }
}
