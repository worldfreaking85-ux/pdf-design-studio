/**
 * Offline news classifier (Telugu + English keywords). It runs instantly with no
 * network; swap `classifyNews` for a real AI provider call later without touching the UI.
 */
import { tokenize, useAiMemory } from './memory'

export type NewsCategory =
  | 'politics'
  | 'movies'
  | 'sports'
  | 'accidents'
  | 'crime'
  | 'business'
  | 'technology'
  | 'health'
  | 'education'
  | 'agriculture'
  | 'international'
  | 'general'

/** Display order in reports and on the page. */
export const CATEGORIES: readonly NewsCategory[] = [
  'politics',
  'movies',
  'sports',
  'accidents',
  'crime',
  'business',
  'technology',
  'health',
  'education',
  'agriculture',
  'international',
  'general'
]

export const CATEGORY_LABEL: Record<NewsCategory, { en: string; te: string }> = {
  politics: { en: 'Political', te: 'రాజకీయం' },
  movies: { en: 'Movies', te: 'సినిమా' },
  sports: { en: 'Sports', te: 'క్రీడలు' },
  accidents: { en: 'Accidents', te: 'ప్రమాదాలు' },
  crime: { en: 'Crime', te: 'నేరాలు' },
  business: { en: 'Business', te: 'వ్యాపారం' },
  technology: { en: 'Technology', te: 'టెక్నాలజీ' },
  health: { en: 'Health', te: 'ఆరోగ్యం' },
  education: { en: 'Education', te: 'విద్య' },
  agriculture: { en: 'Agriculture & weather', te: 'వ్యవసాయం' },
  international: { en: 'International', te: 'అంతర్జాతీయం' },
  general: { en: 'General', te: 'సాధారణం' }
}

/** Telugu terms match as substrings (Telugu words take suffixes); English terms match whole words. */
const KEYWORDS: Record<Exclude<NewsCategory, 'general'>, { te: string[]; en: string[] }> = {
  politics: {
    te: ['ముఖ్యమంత్రి', 'మంత్రి', 'ఎమ్మెల్యే', 'ఎంపీ', 'ఎన్నిక', 'పార్టీ', 'ప్రభుత్వ', 'అసెంబ్లీ', 'ప్రధాని', 'కాంగ్రెస్', 'బీజేపీ', 'టీడీపీ', 'వైసీపీ', 'బీఆర్ఎస్', 'జనసేన', 'ప్రతిపక్ష', 'ఓటు', 'రాజకీయ', 'సీఎం', 'గవర్నర్'],
    en: ['cm', 'chief minister', 'minister', 'mla', 'mp', 'election', 'elections', 'party', 'government', 'assembly', 'parliament', 'congress', 'bjp', 'tdp', 'ysrcp', 'brs', 'janasena', 'opposition', 'vote', 'votes', 'politics', 'political', 'governor']
  },
  movies: {
    te: ['సినిమా', 'చిత్రం', 'హీరో', 'హీరోయిన్', 'దర్శకుడు', 'దర్శకత్వ', 'నటుడు', 'నటి', 'టీజర్', 'ట్రైలర్', 'బాక్సాఫీస్', 'షూటింగ్', 'నిర్మాత', 'టాలీవుడ్'],
    en: ['movie', 'movies', 'film', 'films', 'cinema', 'actor', 'actress', 'hero', 'heroine', 'director', 'teaser', 'trailer', 'box office', 'shooting', 'release', 'tollywood', 'bollywood', 'producer']
  },
  sports: {
    te: ['క్రికెట్', 'మ్యాచ్', 'ఆటగా', 'టోర్నీ', 'టోర్నమెంట్', 'ఒలింపిక్', 'కబడ్డీ', 'ఫుట్‌బాల్', 'హాకీ', 'బ్యాడ్మింటన్', 'టెన్నిస్', 'క్రీడ', 'పతకం', 'సెంచరీ', 'వికెట్'],
    en: ['cricket', 'match', 'player', 'players', 'tournament', 'olympic', 'olympics', 'kabaddi', 'football', 'hockey', 'badminton', 'tennis', 'ipl', 'medal', 'century', 'wicket', 'team india']
  },
  accidents: {
    te: ['ప్రమాద', 'ఢీకొ', 'ఢీ కొ', 'బోల్తా', 'దుర్మరణ', 'అగ్నిప్రమాద', 'మంటలు', 'విద్యుదాఘాత', 'కరెంట్ షాక్', 'నీట మునిగి', 'గల్లంతు', 'క్షతగాత్రు', 'తీవ్ర గాయాల'],
    en: ['accident', 'accidents', 'collision', 'collided', 'overturned', 'crash', 'crashed', 'mishap', 'blaze', 'fire accident', 'electrocuted', 'drowned', 'injured', 'killed on the spot']
  },
  crime: {
    te: ['పోలీసు', 'పోలీస్', 'అరెస్టు', 'అరెస్ట్', 'హత్య', 'దొంగ', 'కేసు', 'నిందితు', 'మోసం', 'దాడి', 'కోర్టు', 'జైలు', 'లంచం'],
    en: ['police', 'arrest', 'arrested', 'murder', 'theft', 'robbery', 'case', 'accused', 'fraud', 'attack', 'court', 'jail', 'bribe', 'crime']
  },
  business: {
    te: ['మార్కెట్', 'షేర్', 'బ్యాంకు', 'బ్యాంక్', 'ధర', 'రూపాయి', 'వ్యాపార', 'కంపెనీ', 'జీఎస్టీ', 'పెట్టుబడి', 'బంగారం', 'పెట్రోల్', 'ఆర్థిక'],
    en: ['market', 'stock', 'stocks', 'share', 'shares', 'bank', 'price', 'prices', 'rupee', 'business', 'company', 'gst', 'investment', 'gold', 'petrol', 'economy', 'sensex', 'nifty']
  },
  technology: {
    te: ['టెక్', 'స్మార్ట్‌ఫోన్', 'ఫోన్', 'ఏఐ', 'కృత్రిమ మేధ', 'ఇంటర్నెట్', 'యాప్', 'సాఫ్ట్‌వేర్', 'శాటిలైట్', 'ఇస్రో', 'సైబర్'],
    en: ['technology', 'tech', 'smartphone', 'phone', 'ai', 'internet', 'app', 'software', 'satellite', 'isro', 'cyber', 'startup', 'google', 'apple']
  },
  health: {
    te: ['ఆరోగ్య', 'ఆసుపత్రి', 'ఆస్పత్రి', 'వైద్య', 'డాక్టర్', 'వ్యాధి', 'జ్వరం', 'టీకా', 'చికిత్స', 'రోగు'],
    en: ['health', 'hospital', 'doctor', 'doctors', 'disease', 'fever', 'vaccine', 'treatment', 'patients', 'medical']
  },
  education: {
    te: ['విద్య', 'పరీక్ష', 'విద్యార్థు', 'విద్యార్థి', 'పాఠశాల', 'స్కూల్', 'కళాశాల', 'ఫలితాలు', 'విశ్వవిద్యాలయ', 'ఉపాధ్యాయ'],
    en: ['education', 'exam', 'exams', 'student', 'students', 'school', 'schools', 'college', 'results', 'university', 'teacher', 'teachers']
  },
  agriculture: {
    te: ['రైతు', 'పంట', 'వర్షం', 'వర్షాలు', 'వాతావరణ', 'సాగు', 'నీటిపారుదల', 'ఎరువు', 'తుఫాను', 'వరద'],
    en: ['farmer', 'farmers', 'crop', 'crops', 'rain', 'rains', 'weather', 'irrigation', 'fertiliser', 'fertilizer', 'cyclone', 'flood', 'floods', 'monsoon']
  },
  international: {
    te: ['అమెరికా', 'చైనా', 'పాకిస్తాన్', 'రష్యా', 'ఉక్రెయిన్', 'ఐక్యరాజ్య', 'విదేశ', 'బ్రిటన్', 'ఇజ్రాయెల్'],
    en: ['america', 'usa', 'china', 'pakistan', 'russia', 'ukraine', 'united nations', 'foreign', 'britain', 'israel', 'international', 'global']
  }
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const MATCHERS = (Object.keys(KEYWORDS) as (keyof typeof KEYWORDS)[]).map((category) => {
  const { te, en } = KEYWORDS[category]
  return {
    category,
    te: new RegExp(te.map(escape).join('|'), 'g'),
    en: new RegExp(`\\b(?:${en.map(escape).join('|')})\\b`, 'gi')
  }
})

/** Each word learned from a user correction counts as half a keyword hit. */
const LEARNED_WEIGHT = 0.5

/**
 * Picks the category with the highest score (built-in keyword hits + words learned
 * from the user's corrections). Ties go to the earlier category; no score → general.
 */
export function classifyNews(text: string): NewsCategory {
  const scores = new Map<NewsCategory, number>()
  for (const m of MATCHERS) scores.set(m.category, (text.match(m.te)?.length ?? 0) + (text.match(m.en)?.length ?? 0))

  const { words } = useAiMemory.getState()
  for (const w of tokenize(text)) {
    const weights = words[w]
    if (!weights) continue
    for (const [category, weight] of Object.entries(weights) as [NewsCategory, number][]) {
      scores.set(category, (scores.get(category) ?? 0) + weight * LEARNED_WEIGHT)
    }
  }

  let best: NewsCategory = 'general'
  let bestScore = 0
  for (const category of CATEGORIES) {
    const score = scores.get(category) ?? 0
    if (score > bestScore) {
      best = category
      bestScore = score
    }
  }
  return best
}
