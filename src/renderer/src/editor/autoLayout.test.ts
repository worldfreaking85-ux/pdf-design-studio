import { fitEdition, fitCost } from './editionFit'
import { useReporters } from '@/store/reportersStore'
import { recordLead, fitPreferences, newsValue, leadProfile, checkPageBudget, PageBudgetError } from './editionPolicy'
import { designNews, validateLayoutGeometry, getStoryWrapMode, type DesignResult } from './autoLayout'
import { makeText } from './model/defaults'
import type { Block, NewsItem, ShapeBlock } from './model/types'
import { textOverflow } from './textMeasure'
import { useDocument } from '@/store/documentStore'
import {
  splitHeadline,
  condenseHeadline,
  isApprovedHeadlineFont,
  isApprovedHeadlineColor,
  DAILY_BROADSHEET_PROFILE,
  NEWSPAPER_PASTEL_TINTS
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
  assert(newsValue('రాష్ట్రవ్యాప్తంగా వరద హెచ్చరిక', '') > newsValue('సన్మాన సభ', 'సభ '.repeat(800)), 'Urgent alerts outrank long routine reports')
  assert(leadProfile(0, true).layout === 'columns', 'Text-only leads must not reserve a photo')
  assert(leadProfile(2, true).layout !== leadProfile(2, false).layout, 'Visual leads need a distinct treatment')
  const publicNews = { id: 'public', text: 'తాగునీటి సరఫరా', images: ['photo'] }
  const sports = { id: 'sports', text: 'జాతీయ పోటీల్లో స్వర్ణం', images: [] }
  const saved = recordLead([], [publicNews, sports], 'photoSide')
  const nextPublic = { id: 'new', text: 'రైతుల సమస్యలపై చర్చ', images: [] }
  const nextSports = { id: 'other', text: 'ప్రపంచకప్ పోటీలు', images: [] }
  const trained = fitPreferences(saved)
  assert(newsValue('', nextPublic.text) === newsValue('', nextSports.text), 'Fixture needs a baseline tie')
  assert(trained.boost(nextPublic) > trained.boost(nextSports), 'New public service report should win the tie')
  assert(trained.layout(1) === 'photoSide' && !trained.layout(2), 'Photo preference respects image count')
  assert(!JSON.stringify(saved).includes(publicNews.text), 'Do not save the story text')
  const revised = recordLead(saved, [sports, publicNews], 'auto')
  assert(revised.length === 1 && fitPreferences(revised).boost(nextSports) > 0, 'Corrections replace the same batch')
  assert(fitPreferences(revised.slice(0, -1)).boost(nextSports) === 0, 'Removing training restores baseline')
  checkPageBudget(12, 12)
  let blocked = false
  try { checkPageBudget(13, 12) } catch (error) { blocked = error instanceof PageBudgetError }
  assert(blocked, 'Overflow beyond twelve pages must require an editorial decision')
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

  // Pastel Background Tints Check
  assert(NEWSPAPER_PASTEL_TINTS.lightBlue === '#eaf2f8', 'Page 1/3 primary pastel tint must be Light Blue #eaf2f8')
  assert(NEWSPAPER_PASTEL_TINTS.lightGreen === '#edf7ee', 'Page 1/3 secondary pastel tint must be Light Green #edf7ee')
  assert(NEWSPAPER_PASTEL_TINTS.lightCream === '#faf2e6', 'Page 2/4 primary pastel tint must be Light Cream #faf2e6')
  assert(NEWSPAPER_PASTEL_TINTS.lightPink === '#fdf0f2', 'Page 2/4 secondary pastel tint must be Light Pink #fdf0f2')

  // Wrap Mode Rules across Pages Check
  const testStory = (intent: 'u_shape' | 'l_shape' | 'standard'): Parameters<typeof getStoryWrapMode>[0] => ({
    item: { id: 'wrap-test', n: 1, text: 'text', images: ['img-1'] },
    category: 'general' as const,
    headline: 'test',
    eyebrow: '',
    main: 'test',
    body: 'long body text for wrap test',
    importance: 8,
    area: null,
    deck: '',
    highlights: [],
    shape: 'rectangle' as const,
    layoutIntent: intent,
    columnsRecommended: 3,
    tier: 3,
    photoFirst: false,
    options: [],
    clip: 'medium',
    jumpHead: '',
    accent: 'none',
    tag: '',
    caption: '',
    composition: 'feature' as const,
    imageTreatment: 'none' as const
  })

  const testStoryNoImg = (intent: 'u_shape' | 'l_shape' | 'standard'): Parameters<typeof getStoryWrapMode>[0] => ({
    ...testStory(intent),
    item: { id: 'wrap-no-img', n: 2, text: 'text', images: [] }
  })

  // Page 1: BOTH U-shape and L-shape allowed (L-shape allowed with or without image)
  assert(getStoryWrapMode(testStory('u_shape'), 3, false, 1) === 'u_shape', 'Page 1 must allow U-shape')
  assert(getStoryWrapMode(testStory('l_shape'), 2, false, 1) === 'l_shape', 'Page 1 must allow L-shape with image')
  assert(getStoryWrapMode(testStoryNoImg('l_shape'), 2, false, 1) === 'l_shape', 'Page 1 must allow L-shape without image')

  // Page 2: ONLY U-shape allowed, L-shape strictly blocked
  assert(getStoryWrapMode(testStory('u_shape'), 3, false, 2) === 'u_shape', 'Page 2 must allow U-shape')
  assert(getStoryWrapMode(testStory('l_shape'), 2, false, 2) === 'none', 'Page 2 must strictly BLOCK L-shape')
  assert(getStoryWrapMode(testStoryNoImg('l_shape'), 2, false, 2) === 'none', 'Page 2 must strictly BLOCK L-shape without image')

  // Page 3: ONLY L-shape allowed, U-shape strictly blocked (L-shape allowed with or without image)
  assert(getStoryWrapMode(testStory('l_shape'), 2, false, 3) === 'l_shape', 'Page 3 must allow L-shape with image')
  assert(getStoryWrapMode(testStoryNoImg('l_shape'), 2, false, 3) === 'l_shape', 'Page 3 must allow L-shape without image')
  assert(getStoryWrapMode(testStory('u_shape'), 3, false, 3) === 'none', 'Page 3 must strictly BLOCK U-shape')

  // Page 4: ONLY U-shape allowed, L-shape strictly blocked
  assert(getStoryWrapMode(testStory('u_shape'), 3, false, 4) === 'u_shape', 'Page 4 must allow U-shape')
  assert(getStoryWrapMode(testStory('l_shape'), 2, false, 4) === 'none', 'Page 4 must strictly BLOCK L-shape')

  // Page 5: ONLY L-shape allowed, U-shape strictly blocked
  assert(getStoryWrapMode(testStory('l_shape'), 2, false, 5) === 'l_shape', 'Page 5 must allow L-shape')
  assert(getStoryWrapMode(testStoryNoImg('l_shape'), 2, false, 5) === 'l_shape', 'Page 5 must allow L-shape without image')
  assert(getStoryWrapMode(testStory('u_shape'), 3, false, 5) === 'none', 'Page 5 must strictly BLOCK U-shape')

  // Strict Shape Cap Per Page checks:
  assert(getStoryWrapMode(testStory('u_shape'), 3, false, 2, { uCount: 1, lCount: 0 }) === 'none', 'Page 2 must cap U-shapes to at most 1 per page')
  assert(getStoryWrapMode(testStory('l_shape'), 2, false, 3, { uCount: 0, lCount: 1 }) === 'none', 'Page 3 must cap L-shapes to at most 1 per page')
  assert(getStoryWrapMode(testStory('u_shape'), 3, false, 1, { uCount: 1, lCount: 0 }) === 'none', 'Page 1 must cap U-shapes to at most 1')
  assert(getStoryWrapMode(testStory('l_shape'), 2, false, 1, { uCount: 0, lCount: 1 }) === 'none', 'Page 1 must cap L-shapes to at most 1')

  // splitHeadline anti-repetition check
  const splitKicker = splitHeadline('ఆసియా పారా గేమ్స్: దీప్తికి స్వర్ణం')
  assert(splitKicker.eyebrow === 'ఆసియా పారా గేమ్స్' && splitKicker.main === 'దీప్తికి స్వర్ణం', 'Kicker with colon must be cleanly separated')

  const splitRepetitive = splitHeadline('ఆసియా పారా గేమ్స్‌లో స్వర్ణం.. ఆసియా పారా గేమ్స్‌లో స్వర్ణం సాధించిన దీప్తి')
  assert(splitRepetitive.eyebrow === '', 'Repetitive split must be suppressed to avoid duplicate phrasing')

  const splitUnified = splitHeadline('సంక్షేమం, అభివృద్ధి.. సరిజోడుగా')
  assert(splitUnified.eyebrow === '' && splitUnified.main === 'సంక్షేమం, అభివృద్ధి.. సరిజోడుగా', 'Unified rhetorical headline must be kept intact')

  // Medium-short impressive headline checks
  const flightHead = condenseHeadline('టేకాఫ్ అయిన ఐదు నిమిషాలకే విమానంలో సాంకేతిక సమస్య తలెత్తినట్టు తెలుస్తోంది')
  assert(flightHead === 'టేకాఫ్ అయిన ఐదు నిమిషాలకే విమానంలో సాంకేతిక సమస్య', `Expected trimmed flight headline, got: ${flightHead}`)
  assert(flightHead.split(/\s+/).length <= 7, 'Headline must be at most 7 words')

  const crimeHead = condenseHeadline('చిత్తూరు జిల్లా కుప్పంలో దారుణ ఘటన వెలుగులోకి వచ్చింది')
  assert(crimeHead === 'చిత్తూరు జిల్లా కుప్పంలో దారుణ ఘటన', `Expected trimmed crime headline, got: ${crimeHead}`)
  assert(crimeHead.split(/\s+/).length <= 7, 'Crime headline must be at most 7 words')

  const accidentHead = condenseHeadline('హైదరాబాద్ శివారులో ఘోర రోడ్డు ప్రమాదం చోటు చేసుకుంది')
  assert(accidentHead === 'హైదరాబాద్ శివారులో ఘోర రోడ్డు ప్రమాదం', `Expected preserved accident headline, got: ${accidentHead}`)

  // 2-column wrap check: Page 1 and Page 2 must allow U-shape on 2-col span
  assert(getStoryWrapMode(testStory('u_shape'), 2, false, 1) === 'u_shape', 'Page 1 must allow U-shape on 2 cols')
  assert(getStoryWrapMode(testStory('u_shape'), 2, false, 2) === 'u_shape', 'Page 2 must allow U-shape on 2 cols')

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
  const originalLimit = useReporters.getState().pageLimit
  let result: DesignResult
  try {
    const before = useDocument.getState().doc
    useReporters.getState().setPageLimit(1)
    let rejected = false
    try {
      await designNews(news, {}, plan, { run: 1 })
    } catch (error) {
      if (!(error instanceof PageBudgetError)) throw error
      rejected = true
    }
    assert(rejected && useDocument.getState().doc === before, 'Page limit must stop replacement before commit')
    useReporters.getState().setPageLimit(12)
    result = await fitEdition(
      news,
      Object.fromEntries(news.map((item) => [item.id, 'general' as const])),
      plan,
      { dryRun: false, run: 1 }
    )
    assert(result.trials?.length, 'Expected measured edition trials')
    assert(fitCost(result) < fitCost({ ...result, pages: [1], faults: 1 }), 'Never trade overflow for fewer pages')
    assert(!result.faults, 'Chosen edition must pass geometry checks')
    const designedDoc = useDocument.getState().doc
    for (const page of designedDoc.pages) {
      const pageN = designedDoc.pages.indexOf(page) + 1
      const panelBlocks = page.blocks.filter((b): b is ShapeBlock => b.type === 'shape' && b.story?.role === 'panel')
      assert(panelBlocks.length <= 2, `Page ${pageN} must have at most 2 colored panel blocks, found ${panelBlocks.length}`)
      if (pageN % 2 === 1) {
        for (const p of panelBlocks) {
          assert(
            p.fill === NEWSPAPER_PASTEL_TINTS.lightBlue || p.fill === NEWSPAPER_PASTEL_TINTS.lightGreen,
            `Odd Page ${pageN} must only have Light Blue or Light Green pastel fill, got ${p.fill}`
          )
        }
      } else {
        for (const p of panelBlocks) {
          assert(
            p.fill === NEWSPAPER_PASTEL_TINTS.lightCream || p.fill === NEWSPAPER_PASTEL_TINTS.lightPink,
            `Even Page ${pageN} must only have Light Cream or Light Pink pastel fill, got ${p.fill}`
          )
        }
      }
      const headlines = page.blocks.filter((b) => b.type === 'text' && (b.story?.role === 'headline' || b.story?.role === 'eyebrow'))
      for (const h of headlines) {
        if (h.type === 'text' && !(h.style.fill && h.style.color === '#ffffff')) {
          assert(h.style.color === '#111111', `Headline must be black ink #111111, got ${h.style.color}`)
          assert(!h.style.fill, `Headline must have null fill, got ${h.style.fill}`)
        }
      }

      // Assert that continuation stories NEVER have duplicate images:
      const jumpBlocks = page.blocks.filter((b) => b.type === 'text' && b.story?.role === 'jump' && b.text.includes('తరువాయి'))
      for (const jb of jumpBlocks) {
        const contNewsId = jb.story?.newsId
        const imageForCont = page.blocks.filter((b) => b.type === 'image' && b.story?.newsId === contNewsId)
        assert(imageForCont.length === 0, `Continuation story ${contNewsId} on page ${pageN} must NOT have duplicate image blocks`)
      }

      // Assert that body blocks have justified alignment for broadsheet columns:
      const bodyBlocks = page.blocks.filter((b) => b.type === 'text' && b.story?.role === 'body')
      for (const bb of bodyBlocks) {
        if (bb.type === 'text') {
          assert(bb.style.align === 'justify', `Body text must be justified for authentic newspaper columns, got ${bb.style.align}`)
        }
      }
    }
  } finally {
    useReporters.getState().setPageLimit(originalLimit)
    useDocument.getState().load(snapshot)
  }
  assert(result.stories === news.length, `Expected ${news.length} unique stories in the layout, got ${result.stories}`)
  assert(result.pages.length > 1, 'Long 12-story batch should paginate to multiple pages')
  assert(!result.notes.some((note) => /text .* exceeds its frame|overlapping blocks|extend beyond the page edge|no placed blocks/i.test(note)), 'Generated pages must have no detected text clipping, overlap, out-of-page blocks, or missing stories')

  return {
    tests: ['long Telugu headline/body', 'fixed-frame text overflow', 'page bounds', 'inter-story overlap', 'multi-page story retention'],
    pages: result.pages.length,
    continued: result.continued,
    notes: [...result.notes, JSON.stringify(result.trials)]
  }
}
