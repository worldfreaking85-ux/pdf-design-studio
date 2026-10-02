import { designNews, validateLayoutGeometry, type DesignResult } from './autoLayout'
import { makeText } from './model/defaults'
import type { Block, NewsItem } from './model/types'
import { textOverflow } from './textMeasure'
import { useDocument } from '@/store/documentStore'
import {
  splitHeadline,
  isApprovedHeadlineFont,
  isApprovedHeadlineColor,
  DAILY_BROADSHEET_PROFILE
} from './paperStyle'
import { sanitizeMemory } from '@/ai/memory'

const LONG_HEADLINE = 'నగరంలో భారీ వర్షాలకు నీరు నిలవకుండా శాశ్వత డ్రైనేజీ పనులకు ప్రత్యేక నిధులు విడుదల చేసిన ప్రభుత్వం'
const PARAGRAPH =
  'జిల్లాలో ప్రజలకు మెరుగైన సేవలు అందించేందుకు అధికారులు కొత్త ప్రణాళిక రూపొందించారు. తొలి విడతలో పలు ప్రాంతాల్లో పనులు ప్రారంభించి, అవసరమైన పరికరాలు మరియు సిబ్బందిని సమకూర్చనున్నారు. ప్రజల నుంచి వచ్చిన సూచనలను పరిశీలించి, పనుల పురోగతిని ప్రతి వారం సమీక్షిస్తామని అధికారులు తెలిపారు. '

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function makeBatch(): NewsItem[] {
  const topics = [
    'సాగునీటి కాలువల ఆధునికీకరణ',
    'గ్రామీణ రహదారుల నిర్మాణం',
    'ప్రభుత్వ పాఠశాలల అభివృద్ధి',
    'ప్రాథమిక ఆరోగ్య కేంద్రాల విస్తరణ',
    'రైతులకు పంటల బీమా సహాయం',
    'నగర ప్రజా రవాణా మెరుగుదల',
    'మహిళా స్వయం సహాయక సంఘాల రుణాలు',
    'యువతకు నైపుణ్య శిక్షణ కార్యక్రమం',
    'చెరువుల పునరుద్ధరణ పనులు',
    'పరిశ్రమల ద్వారా స్థానిక ఉపాధి',
    'పల్లెల్లో తాగునీటి సరఫరా',
    'పర్యావరణ పరిరక్షణ చర్యలు'
  ]
  return Array.from({ length: 12 }, (_, i) => {
    const body = Array.from({ length: i === 0 ? 4 : 2 + (i % 2) }, (_, paragraph) =>
      PARAGRAPH.replace(
        /\./g,
        ` ${topics[i]} పనుల ${paragraph + 1}వ దశలో అధికారులు స్థల పరిశీలన చేసి స్థానిక ప్రజల అభిప్రాయాలను నమోదు చేశారు.`
      )
    ).join('\n\n')
    return { id: `regression-${i + 1}`, n: i + 1, text: `${topics[i]}: ${LONG_HEADLINE} ${i + 1}\n\n${body}`, images: [] }
  })
}

function mockStoryBlock(id: string, x: number, y: number, setup: ReturnType<typeof useDocument.getState>['doc']['setup']): Block {
  const block = makeText('body', setup, { x, y, layerId: 'test-layer' }, 'తెలుగు వార్తా కథనం')
  return { ...block, story: { newsId: id, role: 'body', lead: false, category: 'general' } }
}

/** Runs browser-backed layout regressions; uses real DOM text metrics from textMeasure.ts. */
export async function runAutoLayoutRegressionTests(): Promise<{ tests: string[]; pages: number; continued: number; notes: string[] }> {
  const store = useDocument.getState()
  const snapshot = { doc: store.doc, assets: store.assets, versions: store.versions, filePath: store.filePath }
  const doc = snapshot.doc
  const setup = doc.setup
  const first = mockStoryBlock('first', setup.margins.left, setup.margins.top, setup)
  const colliding = mockStoryBlock('second', first.x, first.y, setup)
  const outside = mockStoryBlock('outside', setup.width + 5, setup.height + 5, setup)
  const geometry = validateLayoutGeometry([first, colliding, outside], setup.width, setup.height)
  assert(geometry.overlaps.length === 1, 'Expected intersecting story blocks to be reported')
  assert(geometry.outOfBounds.includes(outside), 'Expected a story block beyond the page to be reported')

  const textStyle = first.type === 'text' ? first.style : undefined
  assert(textStyle, 'Test fixture must be a text block')
  const overflow = textOverflow(`${PARAGRAPH.repeat(20)}`, { ...textStyle, columns: 1 }, 100, 28)
  assert(overflow.vertical > 1 || overflow.horizontal > 1, 'Expected long Telugu text in a short fixed frame to overflow')

  // Headline Typography Profile & Anti-Repetition Regression Checks
  assert(DAILY_BROADSHEET_PROFILE.leadHeadline.fontFamily.includes('Anek Telugu'), 'Daily profile lead headline must use Anek Telugu')
  assert(isApprovedHeadlineFont('Anek Telugu'), 'Anek Telugu must be an approved headline font')
  assert(isApprovedHeadlineFont('Ramabhadra'), 'Ramabhadra must be an approved headline font')
  assert(!isApprovedHeadlineFont('Suranna'), 'Suranna must NOT be approved as a headline font')
  assert(isApprovedHeadlineColor('#111111'), '#111111 black ink must be approved')
  assert(!isApprovedHeadlineColor('#0e7c86'), 'Teal/quote color must NOT be approved for general headlines')

  // splitHeadline anti-repetition check
  const splitKicker = splitHeadline('ఆసియా పారా గేమ్స్: దీప్తికి స్వర్ణం')
  assert(splitKicker.eyebrow === 'ఆసియా పారా గేమ్స్' && splitKicker.main === 'దీప్తికి స్వర్ణం', 'Kicker with colon must be cleanly separated')

  const splitRepetitive = splitHeadline('ఆసియా పారా గేమ్స్‌లో స్వర్ణం.. ఆసియా పారా గేమ్స్‌లో స్వర్ణం సాధించిన దీప్తి')
  assert(splitRepetitive.eyebrow === '', 'Repetitive split must be suppressed to avoid duplicate phrasing')

  const splitUnified = splitHeadline('సంక్షేమం, అభివృద్ధి.. సరిజోడుగా')
  assert(splitUnified.eyebrow === '' && splitUnified.main === 'సంక్షేమం, అభివృద్ధి.. సరిజోడుగా', 'Unified rhetorical headline must be kept intact')

  // Memory sanitization guard check
  const dirtyMemory = {
    styles: {
      headline: { fontFamily: "'Suranna', serif", color: '#0e7c86', fontSize: 32 }
    },
    imageRatio: {},
    showKicker: true,
    words: {},
    lessons: 1
  }
  const cleanMem = sanitizeMemory(dirtyMemory)
  assert(!cleanMem.styles.headline?.fontFamily, 'Suranna must be purged from headline memory')
  assert(!cleanMem.styles.headline?.color, 'Unapproved accent color must be purged from headline memory')
  assert(cleanMem.styles.headline?.fontSize === 32, 'Valid font size must be retained in memory')

  const news = makeBatch()
  const plan = {
    leadId: news[0]!.id,
    front: [],
    stories: Object.fromEntries(
      news.map((item, i) => [
        item.id,
        { importance: i === 0 ? 10 : 5, headline: `${LONG_HEADLINE} ${i + 1}`, area: null }
      ])
    )
  }
  store.load({ doc: { ...doc, pages: [{ id: 'layout-regression-page', blocks: [] }], news, newsSeq: news.length }, assets: {}, versions: [], filePath: null })
  let result: DesignResult
  try {
    result = await designNews(
      news,
      Object.fromEntries(news.map((item) => [item.id, 'general' as const])),
      plan,
      { dryRun: true, run: 1 }
    )
  } finally {
    useDocument.getState().load(snapshot)
  }
  assert(result.stories === news.length, `Expected ${news.length} unique stories in the layout, got ${result.stories}`)
  assert(result.pages.length > 1, 'Long 12-story batch should paginate to multiple pages')
  assert(!result.notes.some((note) => /text .* exceeds its frame|overlapping blocks|extend beyond the page edge|no placed blocks/i.test(note)), 'Generated pages must have no detected text clipping, overlap, out-of-page blocks, or missing stories')

  return {
    tests: ['long Telugu headline/body', 'fixed-frame text overflow', 'page bounds', 'inter-story overlap', 'multi-page story retention'],
    pages: result.pages.length,
    continued: result.continued,
    notes: result.notes
  }
}
