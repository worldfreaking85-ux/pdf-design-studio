import { defaultSetup, newLayer } from '@/editor/model/defaults'
import { uid } from '@/lib/ids'
import type { Doc, Page, TextBlock, ShapeBlock, Block } from '@/editor/model/types'

// =========================================================================
// 1. ALL INDIAN STATES & UNION TERRITORIES WITH THEIR DISTRICTS (Mandalam ST)
// =========================================================================
export const ALL_INDIAN_STATES: [string, string][] = [
  ['తెలంగాణ', 'ఆదిలాబాద్,కుమురం భీమ్ ఆసిఫాబాద్,మంచిర్యాల,నిర్మల్,నిజామాబాద్,జగిత్యాల,పెద్దపల్లి,కరీంనగర్,రాజన్న సిరిసిల్ల,కామారెడ్డి,మెదక్,సిద్దిపేట,సంగారెడ్డి,వికారాబాద్,రంగారెడ్డి,మేడ్చల్ మల్కాజిగిరి,హైదరాబాద్,నాగర్ కర్నూల్,మహబూబ్ నగర్,వనపర్తి,జోగులాంబ గద్వాల్,నారాయణపేట,నల్గొండ,సూర్యాపేట,యాదాద్రి భువనగిరి,జనగాం,భూపాలపల్లి,వరంగల్,హనుమకొండ,మహబూబాబాద్,ములుగు,ఖమ్మం,భద్రాద్రి కొత్తగూడెం'],
  ['ఆంధ్రప్రదేశ్', 'శ్రీకాకుళం,విజయనగరం,పార్వతీపురం మన్యం,అల్లూరి సీతారామరాజు,విశాఖపట్నం,అనకాపల్లి,కాకినాడ,తూర్పు గోదావరి,కోనసీమ,పశ్చిమ గోదావరి,ఏలూరు,కృష్ణా,విజయవాడ,గుంటూరు,బాపట్ల,పల్నాడు,ప్రకాశం,నెల్లూరు,కర్నూలు,నంద్యాల,అనంతపురం,శ్రీ సత్యసాయి,కడప,అన్నమయ్య,చిత్తూరు,తిరుపతి'],
  ['తమిళనాడు', 'చెన్నై,కోయంబత్తూరు,మదురై,తిరుచిరాపల్లి,సేలం,వెల్లూరు'],
  ['కర్ణాటక', 'బెంగళూరు,మైసూరు,మంగళూరు,హుబ్బళ్లి,బళ్లారి,కలబురగి'],
  ['కేరళ', 'తిరువనంతపురం,కొచ్చి,కోజికోడ్,త్రిస్సూర్'],
  ['మహారాష్ట్ర', 'ముంబై,పుణె,నాగపూర్,నాసిక్,ఔరంగాబాద్'],
  ['గుజరాత్', 'అహ్మదాబాద్,సూరత్,వడోదర,రాజ్ కోట్'],
  ['రాజస్థాన్', 'జైపూర్,జోధ్ పూర్,ఉదయపూర్,కోట'],
  ['మధ్యప్రదేశ్', 'భోపాల్,ఇండోర్,గ్వాలియర్,జబల్ పూర్'],
  ['ఉత్తరప్రదేశ్', 'లక్నో,కాన్పూర్,వారణాసి,ఆగ్రా,ప్రయాగ్ రాజ్'],
  ['బీహార్', 'పట్నా,గయ,భాగల్ పూర్,ముజఫర్ పూర్'],
  ['పశ్చిమ బెంగాల్', 'కోల్ కతా,హౌరా,సిలిగురి,దుర్గాపూర్'],
  ['ఒడిశా', 'భువనేశ్వర్,కటక్,పూరీ,బరంపురం'],
  ['ఛత్తీస్ గఢ్', 'రాయ్ పూర్,బిలాస్ పూర్,బస్తర్'],
  ['జార్ఖండ్', 'రాంచీ,జంషెడ్ పూర్,ధన్ బాద్,బొకారో'],
  ['అస్సాం', 'గువాహటి,డిబ్రూగఢ్,సిల్చార్'],
  ['పంజాబ్', 'లుధియానా,అమృత్ సర్,జలంధర్,పటియాలా'],
  ['హర్యానా', 'గురుగ్రామ్,ఫరీదాబాద్,హిసార్,అంబాలా'],
  ['హిమాచల్ ప్రదేశ్', 'సిమ్లా,కాంగ్డా,మండి'],
  ['ఉత్తరాఖండ్', 'డెహ్రాడూన్,హరిద్వార్,నైనిటాల్'],
  ['గోవా', 'ఉత్తర గోవా,దక్షిణ గోవా'],
  ['అరుణాచల్ ప్రదేశ్', 'ఇటానగర్,తవాంగ్'],
  ['మణిపూర్', 'ఇంఫాల్ తూర్పు,ఇంఫాల్ పశ్చిమ'],
  ['మేఘాలయ', 'షిల్లాంగ్,తురా'],
  ['మిజోరం', 'ఐజ్వాల్,లుంగ్లేయి'],
  ['నాగాలాండ్', 'కోహిమా,దిమాపూర్'],
  ['సిక్కిం', 'గ్యాంగ్ టక్,నామ్చి'],
  ['త్రిపుర', 'అగర్తలా,ఉదయ్ పూర్'],
  ['ఢిల్లీ', 'న్యూఢిల్లీ,సౌత్ ఢిల్లీ,నార్త్ ఢిల్లీ'],
  ['జమ్మూ కాశ్మీర్', 'శ్రీనగర్,జమ్మూ,అనంతనాగ్'],
  ['లద్దాఖ్', 'లేహ్,కార్గిల్'],
  ['చండీగఢ్', 'చండీగఢ్'],
  ['పుదుచ్చేరి', 'పుదుచ్చేరి,కారైకల్,యానాం'],
  ['అండమాన్ నికోబార్', 'పోర్ట్ బ్లెయిర్'],
  ['లక్షద్వీప్', 'కవరత్తి'],
  ['దాద్రా నగర్ హవేలీ - డామన్ డయ్యూ', 'డామన్,డయ్యూ,సిల్వాసా']
]

// =========================================================================
// 2. PROMINENT DISTRICT COLORS & HUES (Mandalam DISTS)
// =========================================================================
export const PROMINENT_DISTRICTS: [string, string, number][] = [
  ['గుంటూరు', '#c0392b', 5],
  ['కుమురం భీమ్ ఆసిఫాబాద్', '#6a1b9a', 280],
  ['విజయవాడ', '#1565c0', 215],
  ['విశాఖపట్నం', '#00838f', 185],
  ['తిరుపతి', '#e65100', 25],
  ['హైదరాబాద్', '#6a1b9a', 280],
  ['కర్నూలు', '#2e7d32', 130],
  ['నెల్లూరు', '#ad1457', 335],
  ['వరంగల్', '#b8860b', 45]
]

export const getDistrictHue = (s: string): number =>
  [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)

export const hueToHex = (h: number): string => {
  const a = 0.65 * 0.38
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (0.38 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
  }
  return '#' + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('')
}

export const getDistrictColor = (district: string): { color: string; hue: number } => {
  const found = PROMINENT_DISTRICTS.find((p) => p[0] === district)
  if (found) return { color: found[1], hue: found[2] }
  const h = getDistrictHue(district)
  return { color: hueToHex(h), hue: h }
}

// =========================================================================
// 3. MANDALAM PAPER SIZES & LAYOUT PRESETS (SZ & LY)
// =========================================================================
export const SZ: Record<string, { n: string; w: number; h: number; pg: string }> = {
  broad: { n: 'బ్రాడ్‌షీట్ (అతి పెద్దది)', w: 1600, h: 2900, pg: '15in 22.5in' },
  a3: { n: 'A3 (పెద్దది)', w: 1400, h: 2500, pg: 'A3' },
  tab: { n: 'ట్యాబ్లాయిడ్', w: 1200, h: 2200, pg: '11in 17in' },
  a4: { n: 'A4', w: 1100, h: 1900, pg: 'A4' }
}

export type LayoutVariant = 'n' | 'l' | 'b' | 'd' | 'q' | 'u' | 'x'

export interface LayoutPreset {
  id: string
  name: string
  columns: number
  styleFamily: 'classic' | 'bold' | 'mag' | 'card'
  slots: { span: number; variant: LayoutVariant }[]
}

export interface MandalamLYDef {
  n: string
  c: number
  y: 'classic' | 'bold' | 'mag' | 'card'
  p: [number, LayoutVariant][]
}

export const LY: Record<string, MandalamLYDef> = {
  classic: { n: 'Classic 3-Column', c: 6, y: 'classic', p: [[6, 'l'], [3, 'n'], [3, 'b'], [2, 'd'], [2, 'n'], [2, 'n']] },
  lead: { n: 'Lead + Sidebars', c: 6, y: 'classic', p: [[4, 'l'], [2, 'd'], [2, 'n'], [2, 'n'], [2, 'b'], [6, 'n']] },
  focus: { n: 'Big Lead Story', c: 6, y: 'bold', p: [[6, 'l'], [2, 'n'], [2, 'n'], [2, 'n'], [3, 'd'], [3, 'n']] },
  mag: { n: 'Magazine Feature', c: 4, y: 'mag', p: [[4, 'l'], [2, 'n'], [2, 'b'], [1, 'n'], [1, 'n'], [1, 'n'], [1, 'd']] },
  photo: { n: 'Photo-led Page', c: 4, y: 'mag', p: [[2, 'l'], [2, 'n'], [2, 'b'], [2, 'n'], [4, 'n']] },
  bold: { n: 'Color Blocks', c: 3, y: 'bold', p: [[3, 'l'], [1, 'n'], [1, 'd'], [1, 'n'], [2, 'n'], [1, 'b']] },
  card: { n: 'Compact News Grid', c: 3, y: 'card', p: [[1, 'n'], [1, 'n'], [1, 'n'], [1, 'n'], [1, 'n'], [1, 'n']] },
  two: { n: '2-Column Broadsheet', c: 2, y: 'card', p: [[2, 'l'], [1, 'n'], [1, 'n'], [1, 'b'], [1, 'n']] },
  banner: { n: 'Full-width Banner + Grid', c: 6, y: 'classic', p: [[6, 'l'], [2, 'n'], [2, 'n'], [2, 'b'], [3, 'd'], [3, 'n']] },
  sidebar: { n: 'Narrow Sidebar + Lead', c: 6, y: 'classic', p: [[1, 'b'], [5, 'l'], [1, 'n'], [1, 'n'], [1, 'd'], [1, 'n'], [1, 'n']] },
  mosaic: { n: 'Mosaic Mixed Blocks', c: 6, y: 'bold', p: [[3, 'l'], [3, 'd'], [2, 'n'], [2, 'b'], [1, 'n'], [1, 'n'], [2, 'n']] },
  split: { n: 'Image + Text Split', c: 4, y: 'mag', p: [[2, 'l'], [2, 'n'], [2, 'b'], [2, 'n'], [4, 'd']] },
  uframe: { n: 'U-Frame Editorial', c: 4, y: 'mag', p: [[4, 'u'], [2, 'n'], [2, 'b'], [2, 'u'], [2, 'n']] },
  lframe: { n: 'L-Corner Editorial', c: 4, y: 'mag', p: [[4, 'x'], [2, 'n'], [2, 'd'], [2, 'b'], [2, 'x']] },
  adsplit: { n: 'News + Advertisement Split', c: 6, y: 'classic', p: [[4, 'l'], [2, 'd'], [2, 'n'], [2, 'b'], [2, 'n'], [2, 'n']] },
  compact: { n: 'Dense Local News Page', c: 6, y: 'classic', p: [[2, 'l'], [2, 'n'], [2, 'n'], [2, 'b'], [2, 'd'], [2, 'n'], [2, 'n'], [2, 'n']] }
}

export const LAYOUT_PRESETS: Record<string, LayoutPreset> = Object.fromEntries(
  Object.entries(LY).map(([k, v]) => [
    k,
    {
      id: k,
      name: v.n,
      columns: v.c,
      styleFamily: v.y,
      slots: v.p.map(([span, variant]) => ({ span, variant }))
    }
  ])
)

// =========================================================================
// 4. STYLE PACKS (Mandalam STY) & SECTIONS
// =========================================================================
export const TEMPLATE_STYLES: [string, string[], number][] = [
  ['డైలీ Classic', ['classic', 'lead', 'two', 'card', 'bold', 'mag'], 0],
  ['Magazine కలర్', ['mag', 'focus', 'photo', 'bold', 'card', 'lead'], 3]
]
export const STY = TEMPLATE_STYLES

export const SECTIONS: string[] = ['', 'స్థానిక వార్తలు', 'రాష్ట్రం', 'క్రైమ్', 'క్రీడలు', 'విద్య - ఉద్యోగాలు']
export const SEC = SECTIONS

export const HEADLINES: string[][] = [
  ['కొత్త ఫ్లైఓవర్ ప్రారంభం', 'అభివృద్ధి పనులకు శ్రీకారం', 'రికార్డు స్థాయి పంట దిగుబడి', 'భారీ వర్షాలు, అప్రమత్తం', 'ఉచిత ఆరోగ్య శిబిరం', 'కొత్త బస్ స్టేషన్ సిద్ధం', 'పండుగకు ప్రత్యేక ఏర్పాట్లు'],
  ['రహదారుల మరమ్మతులు మొదలు', 'తాగునీటి సమస్యకు పరిష్కారం', 'శుభ్రత కార్యక్రమంలో వేలాది మంది', 'మార్కెట్ యార్డుకు రికార్డు రాక', 'పార్కుల అభివృద్ధికి నిధులు', 'ట్రాఫిక్ నియంత్రణకు కొత్త చర్యలు', 'వృద్ధులకు ప్రత్యేక శిబిరం'],
  ['రాష్ట్ర బడ్జెట్‌పై చర్చ', 'కొత్త పథకానికి శ్రీకారం', 'సాగునీటి ప్రాజెక్టుల పురోగతి', 'ముఖ్యమంత్రి సమీక్ష సమావేశం', 'రైతులకు నిధుల విడుదల', 'పెట్టుబడుల సదస్సు ప్రారంభం', 'కొత్త పరిశ్రమలకు అనుమతులు'],
  ['దొంగల ముఠా అరెస్టు', 'రోడ్డు ప్రమాదంలో ఇద్దరికి గాయాలు', 'సైబర్ మోసాలపై అవగాహన', 'నకిలీ నోట్ల ముఠా గుట్టురట్టు', 'పోలీసుల ప్రత్యేక తనిఖీలు', 'అక్రమ రవాణా అడ్డగింత', 'గంజాయి స్వాధీనం'],
  ['రంజీ ట్రోఫీలో ఘన విజయం', 'కబడ్డీ పోటీల్లో జిల్లా జట్టు', 'యువ క్రీడాకారులకు సన్మానం', 'క్రికెట్ టోర్నీ ఫైనల్‌కు', 'అథ్లెటిక్స్‌లో రికార్డు', 'బ్యాడ్మింటన్ పోటీలు ప్రారంభం', 'క్రీడా మైదానం అభివృద్ధి'],
  ['పరీక్షల షెడ్యూల్ విడుదల', 'ఉద్యోగ మేళా రేపు', 'ఉపకార వేతనాలకు దరఖాస్తులు', 'కొత్త కోర్సులు ప్రారంభం', 'విద్యార్థులకు ఉచిత శిక్షణ', 'నైపుణ్య శిబిరం ఏర్పాటు', 'ప్రతిభావంతులకు బహుమతులు']
]
export const HD = HEADLINES

export const SUBTITLES: string[] = ['అధికారుల ప్రకటన', 'ప్రజల్లో హర్షం', 'జాగ్రత్తలు పాటించాలని సూచన', 'పూర్తి వివరాలు లోపల']
export const SB = SUBTITLES

export const getTeluguBody = (district: string): string =>
  `${district} ప్రాంతంలో ప్రజలకు ఉపయోగపడేలా చేపట్టిన అభివృద్ధి కార్యక్రమంపై అధికారులు సమీక్ష నిర్వహించారు. పనుల పురోగతి, నిధుల వినియోగం, ప్రజలకు కలిగే ప్రయోజనాలపై సంబంధిత శాఖల సిబ్బందితో చర్చించారు. నిర్ణయించిన గడువులో పనులు పూర్తి చేయాలని సూచించారు.\n\nస్థానిక ప్రజలు ఎదుర్కొంటున్న సమస్యలను గుర్తించి ప్రాధాన్యత క్రమంలో పరిష్కరించేందుకు చర్యలు తీసుకుంటున్నట్లు అధికారులు తెలిపారు. అవసరమైన చోట క్షేత్రస్థాయిలో పరిశీలనలు నిర్వహించి, ప్రజల నుంచి అభిప్రాయాలు సేకరించాలని సిబ్బందికి సూచించారు. పనుల నాణ్యత విషయంలో రాజీ పడకూడదని స్పష్టం చేశారు.\n\nఈ కార్యక్రమంలో ప్రజాప్రతినిధులు, శాఖల అధికారులు, స్థానిక నాయకులు పాల్గొన్నారు. సంబంధిత అంశాలపై ప్రజలకు ఎప్పటికప్పుడు సమాచారం అందించాలని నిర్ణయించారు. మరిన్ని వివరాలు, అధికారిక ప్రకటనలు అందిన తర్వాత ఈ వార్తను నవీకరించండి.`

export const BODY = getTeluguBody

export const PHOTO_URLS = [
  'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=1200&q=85'
]
export const PHOTO = PHOTO_URLS

const photoMemo: Record<number, string> = {}
export const ph = (h: number): string =>
  photoMemo[h] || (photoMemo[h] = PHOTO[Math.abs(Math.floor(+h / 23)) % PHOTO.length]!)

export const isrc = (s: string): string =>
  s.startsWith('ph:') ? ph(+s.slice(3)) : s

export const esc = (s: string | number | undefined | null): string =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c))

export const today = (): string => {
  const n = new Date()
  try {
    return n.toLocaleDateString('te-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  } catch {
    return n.toDateString()
  }
}

// =========================================================================
// 5. MANDALAM DATA STRUCTURES & PAGE GENERATOR
// =========================================================================
export interface MandalamArticle {
  id: string
  t: string
  s: string
  by: string
  b: string
  w: number
  v: LayoutVariant
  k: number
  img: string
}

export interface MandalamPage {
  id: string
  tpl: string
  name: string
  col: string
  arts: MandalamArticle[]
}

export interface MandalamDoc {
  id: string
  name: string
  date: string
  size: 'broad' | 'a3' | 'tab' | 'a4'
  z: number | 'fit'
  tn: string
  lockLayout: boolean
  t: number
  pages: MandalamPage[]
  cp: string
}

export const mk = (t?: string, s?: string, b?: string): MandalamArticle => ({
  id: uid('art'),
  t: t || '',
  s: s || '',
  by: '',
  b: b || '',
  w: 1,
  v: 'n',
  k: 1,
  img: ''
})

export function preset(p: MandalamPage): void {
  const l = LY[p.tpl] || LY.classic!
  p.arts.forEach((a, i) => {
    const q = l.p[i]
    a.w = q ? q[0] : Math.max(1, Math.round(l.c / 3))
    a.v = q ? q[1] : 'n'
  })
}

export const mkpg = (tpl: string, name: string, col: string): MandalamPage => {
  const l = LY[tpl] || LY.classic!
  const p: MandalamPage = {
    id: uid('pg'),
    tpl,
    name,
    col,
    arts: l.p.map(() => mk())
  }
  preset(p)
  return p
}

export function build(d: string, c: string, h: number, lys: string[], off: number): MandalamPage[] {
  return lys.map((k, s) => {
    const p = mkpg(k, s ? SECTIONS[s] || 'సంచిక' : d, c)
    p.arts.forEach((a, i) => {
      const hdList = HEADLINES[s] || HEADLINES[0]!
      a.t = (i ? '' : d + ': ') + hdList[(i + off) % hdList.length]
      a.s = SUBTITLES[(i + s) % SUBTITLES.length]!
      a.b = getTeluguBody(d)
      a.by = d + ' ప్రతినిధి'
      a.img = i === 0 || i % 3 === 1 ? 'ph:' + ((h + i * 23 + s * 40) % 360) : ''
    })
    return p
  })
}

export interface MandalamTemplateItem {
  id: string
  dist: string
  name: string
  label: string
  pages: MandalamPage[]
  d: MandalamDoc
}

export const TC_CACHE: Record<string, MandalamTemplateItem> = {}

export function tplsFor(d: string): MandalamTemplateItem[] {
  const { color, hue } = getDistrictColor(d)
  const TD = today()

  // 1. Two main flagship packs: 'డైలీ Classic' and 'Magazine కలర్'
  const mainPacks = STY.map(([n, l, o]) => {
    const id = d + '|' + n
    if (TC_CACHE[id]) return TC_CACHE[id]!
    const pages = build(d, color, hue, l, o)
    const doc: MandalamDoc = {
      id: uid('doc'),
      name: 'Mandalam',
      date: TD,
      size: 'a3',
      z: 'fit',
      tn: d + ' · ' + n,
      lockLayout: true,
      t: Date.now(),
      pages,
      cp: pages[0]!.id
    }
    return (TC_CACHE[id] = { id, dist: d, name: n, label: d + ' · ' + n, pages, d: doc })
  })

  // 2. All 16 layout presets with district branding and 6 pages each
  const presetPacks = Object.keys(LY).map((layoutKey) => {
    const presetObj = LY[layoutKey]!
    const id = d + '|' + presetObj.n
    if (TC_CACHE[id]) return TC_CACHE[id]!
    const lys = [layoutKey, 'classic', 'lead', 'two', 'card', 'mag']
    const pages = build(d, color, hue, lys, 1)
    const doc: MandalamDoc = {
      id: uid('doc'),
      name: 'Mandalam',
      date: TD,
      size: 'a3',
      z: 'fit',
      tn: d + ' · ' + presetObj.n,
      lockLayout: true,
      t: Date.now(),
      pages,
      cp: pages[0]!.id
    }
    return (TC_CACHE[id] = { id, dist: d, name: presetObj.n, label: d + ' · ' + presetObj.n, pages, d: doc })
  })

  return [...mainPacks, ...presetPacks]
}

export function cleanD(d: Partial<MandalamDoc> | null, keep?: boolean): MandalamDoc | null {
  if (!d || !Array.isArray(d.pages) || !d.pages.length) return null
  const hx = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#c0392b')
  const pages: MandalamPage[] = d.pages.slice(0, 100).map((p) => ({
    id: p.id || uid('pg'),
    tpl: LY[p.tpl] ? p.tpl : 'classic',
    name: String(p.name || '').slice(0, 60),
    col: hx(p.col || '#c0392b'),
    arts: (Array.isArray(p.arts) ? p.arts : []).slice(0, 60).map((a) => ({
      id: a.id || uid('art'),
      t: String(a.t || ''),
      s: String(a.s || ''),
      by: String(a.by || ''),
      b: String(a.b || ''),
      w: Math.max(1, Math.min(6, +a.w || 1)),
      v: (/^[nlbdqux]$/.test(a.v) ? a.v : 'n') as LayoutVariant,
      k: Math.max(0.5, Math.min(2.5, +a.k || 1)),
      img: String(a.img || '')
    }))
  }))
  return {
    id: d.id || uid('doc'),
    name: String(d.name || 'Mandalam').slice(0, 80),
    date: String(d.date || today()).slice(0, 80),
    size: (SZ[d.size as string] ? d.size : 'a3') as MandalamDoc['size'],
    z: d.z || 'fit',
    tn: String(d.tn || '').slice(0, 80),
    lockLayout: !!d.lockLayout,
    t: keep ? +d.t! || Date.now() : Date.now(),
    pages,
    cp: pages[0]!.id
  }
}

export const fromTpl = (t: MandalamTemplateItem): MandalamDoc => {
  const pages: MandalamPage[] = t.pages.map((p, i) => ({
    ...p,
    id: uid('pg'),
    name: `Page ${i + 1}`,
    arts: p.arts.map((a) => ({
      ...a,
      id: uid('art'),
      t: '',
      s: '',
      by: '',
      b: '',
      img: '',
      k: 1
    }))
  }))
  return cleanD({
    name: 'Mandalam',
    date: today(),
    size: 'a3',
    tn: t.label,
    lockLayout: true,
    pages
  })!
}

// Full page renderer matching user's exact specification
export function pageHTML(d: MandalamDoc, p: MandalamPage, ro: boolean, z?: number): string {
  const l = LY[p.tpl] || LY.classic!
  const s = SZ[d.size] || SZ.a3!
  const n = d.pages.indexOf(p) + 1
  const col = p.col || '#c0392b'
  let used = 0
  let rows = 1
  p.arts.forEach((a) => {
    const span = Math.min(a.w, l.c)
    if (used + span > l.c) {
      rows++
      used = 0
    }
    used += span
  })

  const F = (tag: string, f: 't' | 's' | 'by' | 'b', h: string, a: MandalamArticle, cls?: string) =>
    `<${tag}${cls ? ` class="${cls}"` : ''} data-f="${f}"${ro ? '' : ` contenteditable="true" data-ph="${h}"`}>${a[f] || ''}</${tag}>`

  return `<div class="sheet tpl-${l.y}${ro ? ' ro' : ''}" style="width:${s.w}px;height:${s.h}px;min-height:${s.h}px;--ac:${col};${z ? 'zoom:' + z + ';' : ''}"><div class="mh"><div class="pn">Page ${n}</div><div class="ct">${esc(p.name)}</div><div class="dt"><b>${esc(d.name)}</b><span>${esc(d.date)}</span></div></div><div class="grid" style="--n:${l.c};--rows:${rows}">${p.arts
    .map((a) => {
      const w = Math.min(a.w, l.c)
      const cc = Math.max(1, Math.round((w * 3) / l.c))
      return `<div class="art v-${a.v}" data-id="${a.id}" style="grid-column:span ${w};--cc:${cc};--k:${a.k || 1}">${
        a.img
          ? `<div class="photo-frame"><img src="${isrc(a.img)}" alt="News photo"></div>`
          : ro
          ? ''
          : `<div class="photo-frame"><div class="photo-slot" role="button" tabindex="0" data-photo-slot="${a.id}">PASTE IMAGE HERE · Ctrl + V<br>or click to choose a photo</div></div>`
      }${F('h2', 't', 'Headline — paste or type your title', a, 'slot-title')}${F(
        'h4',
        's',
        'Subtitle — paste or type a subtitle',
        a,
        'slot-subtitle'
      )}${F('div', 'by', 'Reporter / Byline', a, 'by slot-byline')}${F(
        'div',
        'b',
        'Paragraph — paste or write your news here…',
        a,
        'bd slot-body'
      )}${
        ro
          ? ''
          : `<button class="read-more" data-readmore="${a.id}" hidden>Read More <span>→</span></button>`
      }</div>`
    })
    .join('')}</div><div class="foot"><span>${esc(d.name)} · ${esc(p.name)}</span><span>Page ${n}</span></div></div>`
}

// =========================================================================
// 6. COMPATIBILITY INTERFACES & CANVAS DOC BRIDGE
// =========================================================================
export interface NewspaperTemplate {
  id: string
  title: string
  subtitle: string
  category: 'main' | 'district'
  format: 'Main Broadsheet' | 'District Edition'
  columns: number
  headline: string
  kicker?: string
  excerpt: string
  accentColor: string
  headerBg?: string
  photoMask?: 'circle' | 'rect' | 'arch' | 'banner'
  badge?: string
  date: string
  districtName?: string
  tagline?: string
  styleName: string
  pageLayoutKeys: string[]
  totalPages: number
}

export const TEMPLATE_PAGE_NAMES: { name: string; telugu: string; role: string }[] = [
  { name: 'Front Page', telugu: 'ముఖచిత్రం / ప్రధాన సంచిక', role: 'Main Lead, Banner & Index' },
  { name: 'Local News', telugu: 'స్థానిక వార్తలు', role: 'District & Governance Updates' },
  { name: 'State News', telugu: 'రాష్ట్రం', role: 'Statewide Assembly & Policy Analysis' },
  { name: 'Crime & Law', telugu: 'క్రైమ్ & న్యాయం', role: 'Security, Traffic & Public Safety' },
  { name: 'Sports Arena', telugu: 'క్రీడలు', role: 'Tournaments, Scores & Player Profiles' },
  { name: 'Education & Jobs', telugu: 'విద్య - ఉద్యోగాలు', role: 'Notifications, Exams & Opportunities' }
]

export function getTemplatesForDistrict(districtName: string): NewspaperTemplate[] {
  const { color } = getDistrictColor(districtName)
  const todayStr = 'DAILY MORNING · ₹5.00'

  return TEMPLATE_STYLES.map(([styleName, layoutKeys, offset]) => {
    const id = `tmpl_${districtName}_${styleName === 'డైలీ Classic' ? 'classic' : 'color'}`
    const sampleHead = HEADLINES[0]?.[offset % 7] || 'తాజా వార్తలు'
    const headline = `${districtName}: ${sampleHead}`
    const excerpt = getTeluguBody(districtName).slice(0, 180) + '...'

    return {
      id,
      title: districtName,
      subtitle: `${styleName} · 6 పేజీల సమగ్ర సంచిక`,
      category: 'district',
      format: 'District Edition',
      columns: 6,
      headline,
      kicker: `${districtName} జిల్లా ప్రత్యేక సంచిక`,
      excerpt,
      accentColor: color,
      headerBg: '#fffdf6',
      photoMask: styleName === 'డైలీ Classic' ? 'rect' : 'arch',
      badge: styleName,
      date: todayStr,
      districtName,
      tagline: `${districtName} ప్రజల దినసరి ప్రభాత వార్తా తరంగం`,
      styleName,
      pageLayoutKeys: layoutKeys,
      totalPages: 6
    }
  })
}

export function buildMultiPageTemplateDoc(tmpl: NewspaperTemplate | MandalamTemplateItem): Doc {
  const setup = defaultSetup()
  const pageW = setup.width
  const pageH = setup.height
  const marginX = 48
  const marginTop = 40
  const marginBottom = 48
  const contentW = pageW - marginX * 2
  const layer = newLayer('Template Layout')

  const sansFont = '"Noto Sans Telugu", sans-serif'
  const bodyFont = '"Noto Serif Telugu", serif'

  const makeText = (
    role: TextBlock['role'],
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    fontFamily: string,
    fontSize: number,
    bold: boolean,
    color: string,
    columns = 1,
    align: TextBlock['style']['align'] = 'left',
    fill: string | null = null,
    dropCap = false
  ): TextBlock => ({
    id: uid('b'),
    type: 'text',
    role,
    layerId: layer.id,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    locked: false,
    groupId: null,
    autoHeight: false,
    text,
    style: {
      fontFamily,
      fontSize,
      bold,
      italic: false,
      underline: false,
      strike: false,
      color,
      highlight: null,
      fill,
      align,
      valign: 'top',
      lineHeight: 1.25,
      letterSpacing: 0,
      wordSpacing: 0,
      paragraphSpacing: 6,
      indent: dropCap ? 12 : 0,
      dropCap,
      columns,
      columnGap: 14,
      padding: 4
    }
  })

  const makeShape = (
    shape: ShapeBlock['shape'],
    x: number,
    y: number,
    w: number,
    h: number,
    stroke: string,
    fill: string,
    strokeWidth = 2
  ): ShapeBlock => ({
    id: uid('b'),
    type: 'shape',
    shape,
    layerId: layer.id,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 0.95,
    locked: false,
    groupId: null,
    stroke,
    strokeWidth,
    fill,
    radius: 4,
    sides: 4
  })

  const pages: Page[] = []
  const tmplTitle = 'title' in tmpl ? tmpl.title : tmpl.dist
  const tmplSub = 'subtitle' in tmpl ? tmpl.subtitle : tmpl.label
  const tmplDate = 'date' in tmpl ? tmpl.date : today()
  const accentColor = 'accentColor' in tmpl ? tmpl.accentColor : getDistrictColor(tmplTitle).color
  const layoutKeys = 'pageLayoutKeys' in tmpl ? tmpl.pageLayoutKeys : ['classic', 'lead', 'two', 'card', 'bold', 'mag']

  for (let pageIdx = 0; pageIdx < 6; pageIdx++) {
    const layoutKey = layoutKeys[pageIdx] || 'classic'
    const presetObj: LayoutPreset = LAYOUT_PRESETS[layoutKey] ?? LAYOUT_PRESETS.classic!
    const pageTitle = pageIdx === 0 ? tmplTitle : SECTIONS[pageIdx] || 'సంచిక'
    const pBlocks: Block[] = []

    let gridY = marginTop
    let headerHeight = 0

    if (pageIdx === 0) {
      headerHeight = 120
      pBlocks.push(makeShape('rect', marginX, marginTop, contentW, 6, accentColor, accentColor))
      pBlocks.push(
        makeText('headline', marginX, marginTop + 10, contentW, 68, tmplTitle.toUpperCase(), sansFont, 56, true, accentColor, 1, 'center')
      )
      pBlocks.push(
        makeText(
          'subtitle',
          marginX,
          marginTop + 84,
          contentW,
          26,
          `సంచిక 1 • ${tmplSub.toUpperCase()} • ${tmplDate} • ₹5.00`,
          sansFont,
          11,
          true,
          '#475569',
          1,
          'center',
          '#f8fafc'
        )
      )
      pBlocks.push(makeShape('rect', marginX, marginTop + 116, contentW, 2, '#0f172a', '#0f172a'))
      gridY = marginTop + headerHeight + 14
    } else {
      headerHeight = 36
      pBlocks.push(
        makeText(
          'subtitle',
          marginX,
          marginTop,
          contentW,
          28,
          `PAGE ${pageIdx + 1} • ${tmplTitle} • ${pageTitle.toUpperCase()} • ${tmplDate}`,
          sansFont,
          11,
          true,
          '#334155',
          1,
          'left'
        )
      )
      pBlocks.push(makeShape('rect', marginX, marginTop + 32, contentW, 2, accentColor, accentColor))
      gridY = marginTop + headerHeight + 10
    }

    const availableH = pageH - gridY - marginBottom - 24
    const cols = presetObj.columns
    const colGap = 16
    const totalGap = (cols - 1) * colGap
    const singleColW = (contentW - totalGap) / cols

    let currentSlotRow = 0
    let currentSlotCol = 0
    let currentRowSlots: { span: number; variant: LayoutVariant }[] = []

    presetObj.slots.forEach((slot) => {
      if (currentSlotCol + slot.span > cols && currentRowSlots.length > 0) {
        currentSlotRow++
        currentSlotCol = 0
        currentRowSlots = []
      }
      currentSlotCol += slot.span
      currentRowSlots.push(slot)
    })
    const totalRowsCount = currentSlotRow + 1
    const rowH = (availableH - (totalRowsCount - 1) * 20) / totalRowsCount

    let curCol = 0
    let curRow = 0

    presetObj.slots.forEach((slot, slotIdx) => {
      const span = slot.span
      if (curCol + span > cols) {
        curRow++
        curCol = 0
      }

      const slotX = marginX + curCol * (singleColW + colGap)
      const slotY = gridY + curRow * (rowH + 20)
      const slotW = span * singleColW + (span - 1) * colGap
      const slotH = rowH

      curCol += span

      const isLead = slot.variant === 'l'
      const isBox = slot.variant === 'b'
      const isDark = slot.variant === 'd'
      const isQuote = slot.variant === 'q'

      let bgFill = '#ffffff'
      let strokeCol = '#e2e8f0'
      if (isLead) {
        strokeCol = accentColor
        bgFill = '#fffdfa'
      } else if (isBox) {
        strokeCol = accentColor
        bgFill = '#f8fafc'
      } else if (isDark) {
        bgFill = '#0f172a'
        strokeCol = '#0f172a'
      } else if (isQuote) {
        bgFill = '#fefce8'
        strokeCol = '#eab308'
      }

      pBlocks.push(makeShape('rect', slotX, slotY, slotW, slotH, strokeCol, bgFill, isLead ? 3 : 1))

      const pad = 12
      const headlineText = `${tmplTitle}: ${HEADLINES[pageIdx % 6]?.[slotIdx % 7] || 'సమగ్ర సమాచారం'}`
      const headFontSize = isLead ? (span >= 4 ? 26 : 21) : span >= 3 ? 18 : 14.5
      const headH = Math.min(Math.round(slotH * 0.28), 65)

      pBlocks.push(
        makeText(
          'headline',
          slotX + pad,
          slotY + 10,
          slotW - pad * 2,
          headH,
          headlineText,
          sansFont,
          headFontSize,
          true,
          isDark ? accentColor : '#0f172a',
          1
        )
      )

      const subText = SUBTITLES[(slotIdx + pageIdx) % 4]
      const bylineText = `${tmplTitle} ప్రతినిధి`
      const subH = 22
      pBlocks.push(
        makeText(
          'subtitle',
          slotX + pad,
          slotY + 10 + headH + 2,
          slotW - pad * 2,
          subH,
          `${subText} • ${bylineText}`,
          sansFont,
          10.5,
          true,
          '#64748b',
          1
        )
      )

      let currentInnerY = slotY + 10 + headH + subH + 6

      if ((isLead || slotIdx === 0 || span >= 3) && slotH > 220) {
        const photoH = Math.min(Math.round(slotH * 0.32), 160)
        pBlocks.push(makeShape('rect', slotX + pad, currentInnerY, slotW - pad * 2, photoH, '#cbd5e1', '#f1f5f9'))
        currentInnerY += photoH + 8
      }

      const bodyH = Math.max(60, slotH - (currentInnerY - slotY) - pad)
      const bodyCols = Math.max(1, Math.round((span * 3) / cols))
      const bodyContent = getTeluguBody(tmplTitle)

      pBlocks.push(
        makeText(
          'body',
          slotX + pad,
          currentInnerY,
          slotW - pad * 2,
          bodyH,
          bodyContent,
          bodyFont,
          12.5,
          false,
          '#1e293b',
          bodyCols,
          'justify',
          null,
          isLead
        )
      )
    })

    pBlocks.push(
      makeText(
        'subtitle',
        marginX,
        pageH - marginBottom - 24,
        contentW,
        22,
        `${tmplTitle} • ${pageTitle} • Page ${pageIdx + 1} of 6`,
        sansFont,
        10.5,
        true,
        '#64748b',
        1,
        'center'
      )
    )

    pages.push({ id: uid('p'), blocks: pBlocks })
  }

  return {
    setup,
    pages,
    layers: [layer],
    news: [],
    newsSeq: 0,
    designedNews: []
  }
}
