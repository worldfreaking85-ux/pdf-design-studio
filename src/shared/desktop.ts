/** API the preload script exposes to the UI as `window.desktop`. */
export interface DesktopApi {
  openFile(): Promise<{ path: string; content: string } | null>
  saveFile(req: SaveRequest): Promise<string | null>
  exportPdf(req: PdfRequest): Promise<string | null>
  /** Screenshot of part of the window, as base64 JPEG. */
  capture(rect: ScreenRect): Promise<string>
  voice: VoiceApi
  ai: AiApi
}

/* ---------- AI server (backend/) ---------- */

export interface AiModelInfo {
  key: string
  label: string
  hint: string
  vision: boolean
  /** API key and model version are set on the server. */
  available: boolean
}

export interface AiStatus {
  online: boolean
  models: AiModelInfo[]
}

export interface AiChatRequest {
  model: string
  mode: 'agent' | 'plan' | 'ask'
  messages: { role: 'user' | 'assistant'; content: string }[]
  /** Facts about the open edition, for the model. */
  context: string
}

export type AiChatEvent =
  | { id: string; text: string }
  | { id: string; done: true; model: string; ms: number }
  | { id: string; error: string }

export interface AiPlanRequest {
  model: string
  news: { id: string; text: string; images: number }[]
}

export interface AiStoryPlan {
  id: string
  /** 1 (filler) to 10 (front-page lead). */
  importance: number
  category: string
  headline: string
  summary: string
  related: string[]
  /** Learned from the reference papers, as fractions of the page. */
  size: { area: number; headline: number; image_share: number } | null
  /** The text without website lines and repeated sentences (older servers: absent). */
  text?: string
  /** Short subheading where the story continues on an inside page. */
  jump_head?: string
  /** The same news pasted again: id of the copy that is kept. */
  repeat_of?: string | null
  /** One line with the main fact, printed in a coloured band under the headline. */
  deck?: string
  /** Bullet points before the lead story's text. */
  highlights?: string[]
  /** Space a front-page story gets; null inside (older servers: absent). */
  clip?: 'large' | 'medium' | 'small' | null
  /** Shorter and longer headlines in the same style; the layout picks the one that fits (older servers: absent). */
  headline_options?: string[]
  /** Outline of the story's photo (older servers: absent). */
  photo_shape?: 'rectangle' | 'rounded' | 'circle'
  accent?: AiAccent
  tag?: string
  /** One line under the story's photo: who, what, where ("" = none). */
  caption?: string
  /** Adaptive composition type: lead, secondary, feature, image_led, brief, sidebar, strip. */
  composition?: 'lead' | 'secondary' | 'feature' | 'image_led' | 'brief' | 'sidebar' | 'strip' | string
  /** Photo treatment: full_width, side_by_side, hero_with_companions, collage_grid, inset_portrait, none. */
  image_treatment?: 'full_width' | 'side_by_side' | 'hero_with_companions' | 'collage_grid' | 'inset_portrait' | 'none' | string
  layout_intent?: string
  columns_recommended?: number | null
}

/** A story's colour: none, its house-colour section label, the label and a colour line over it, or its subtitle on a red strap. */
export type AiAccent = 'none' | 'label' | 'rule' | 'strap'

export interface AiPagePlan {
  lead_id: string
  stories: AiStoryPlan[]
  /** The front page's stories, the lead first; empty = the app decides (older servers: absent). */
  front?: string[]
  /** How the lead is arranged: classic, photo_top, photo_first, photo_side or columns (older servers: absent). */
  layout?: string | null
  /** Adaptive edition composition mode: lead_dominant, image_led, balanced. */
  edition_mode?: 'lead_dominant' | 'image_led' | 'balanced' | string
  intent_notes?: string[]
  model: string
  /** The server has models trained on the reference papers. */
  learned: boolean
}

/** A correction made by the editor, sent to the server so the models learn from it. */
export interface AiFeedback {
  text: string
  category: string
  previous_category?: string
}

/** What the server sees in a photo, for cropping and the print-quality gate. */
export interface AiImageInfo {
  /** Faces as [left, top, right, bottom], fractions of the photo's width and height. */
  faces: [number, number, number, number][]
  /** Point to keep in view (faces, else the most detailed area), as fractions. */
  focus: [number, number]
  /** Laplacian variance: below ~60 the photo looks soft. */
  sharpness: number
  ok: boolean
  warnings: string[]
}

/** A page for the art director to check: its screenshot (base64 JPEG) and the engine's measurements in words. */
export interface AiReviewRequest {
  image: string
  page: string
}

/** Part of the window in CSS pixels. */
export interface ScreenRect {
  x: number
  y: number
  width: number
  height: number
}

/** Changes the art director asks for; the layout engine makes them by designing again. */
export interface AiReviewFixes {
  lead_id: string | null
  lead_layout: string | null
  drop_highlights: boolean
  importance: Record<string, number>
  headline: Record<string, string>
  accent?: Record<string, AiAccent>
  /** A photo caption that doesn't match the photo, rewritten ("" removes it). */
  caption?: Record<string, string>
}

export interface AiReview {
  score: number
  issues: { kind: string; message: string; severity: 'low' | 'medium' | 'high'; box: number[] | null }[]
  model: string
  fixes: AiReviewFixes
}

export interface AiApi {
  status(): Promise<AiStatus>
  /** Faces, focus point and sharpness of a photo (a data: URL). */
  analyzeImage(dataUrl: string): Promise<AiImageInfo>
  /** Starts a streamed reply; its pieces arrive through `onChat` tagged with `id`. */
  chat(id: string, req: AiChatRequest): Promise<void>
  cancel(id: string): Promise<void>
  onChat(cb: (e: AiChatEvent) => void): () => void
  /** Importance, category, headline and size for each story. */
  plan(req: AiPlanRequest): Promise<AiPagePlan>
  /** The art director looks at the page and says what to fix. */
  review(req: AiReviewRequest): Promise<AiReview>
  feedback(item: AiFeedback): Promise<void>
}

/* ---------- Voice typing (local Whisper speech-to-text) ---------- */

export type VoiceQuality = 'fast' | 'balanced' | 'best'

/** Whisper language codes offered in the UI; `null` = detect automatically. */
export const VOICE_LANGUAGES = {
  te: 'Telugu',
  en: 'English',
  hi: 'Hindi',
  ta: 'Tamil',
  kn: 'Kannada',
  ml: 'Malayalam',
  mr: 'Marathi',
  bn: 'Bengali',
  gu: 'Gujarati',
  pa: 'Punjabi',
  ur: 'Urdu'
} as const
export type VoiceLanguage = keyof typeof VOICE_LANGUAGES

export const VOICE_SAMPLE_RATE = 16000
/** Longest recording accepted (seconds). */
export const VOICE_MAX_SECONDS = 300

export interface TranscribeRequest {
  /** Mono PCM at VOICE_SAMPLE_RATE. */
  audio: Float32Array
  quality: VoiceQuality
  language: VoiceLanguage | null
}

export type VoiceProgress =
  | { stage: 'download'; percent: number }
  | { stage: 'loading' }
  | { stage: 'transcribing' }
  | { stage: 'ready' }

export interface VoiceApi {
  /** Starts loading (and on first use downloading) the model, so it is ready when recording stops. */
  prepare(quality: VoiceQuality): Promise<void>
  transcribe(req: TranscribeRequest): Promise<string>
  onProgress(cb: (p: VoiceProgress) => void): () => void
}

export interface SaveRequest {
  /** Previously opened/saved path; `null` shows the Save dialog. */
  path: string | null
  content: string
  suggestedName: string
}

export interface PdfRequest {
  /** Page size in CSS px (96 per inch). */
  width: number
  height: number
  suggestedName: string
}

export const FILE_EXTENSION = 'newsdesk'

export const IPC = {
  open: 'file:open',
  save: 'file:save',
  exportPdf: 'file:export-pdf',
  capture: 'window:capture',
  voicePrepare: 'voice:prepare',
  voiceTranscribe: 'voice:transcribe',
  voiceProgress: 'voice:progress',
  aiStatus: 'ai:status',
  aiChat: 'ai:chat',
  aiCancel: 'ai:cancel',
  aiChatEvent: 'ai:chat-event',
  aiPlan: 'ai:plan',
  aiFeedback: 'ai:feedback',
  aiImage: 'ai:image',
  aiReview: 'ai:review'
} as const

/* ---------- Step 2: Intelligent Design Blueprint ---------- */

export interface BlueprintRect {
  x: number
  y: number
  width: number
  height: number
  unit: string
}

export interface StoryBlueprint {
  storyId: string
  role: 'lead' | 'major' | 'standard' | 'brief' | 'sidebar_box'
  priorityScore: number
  composition: string
  fallbackApplied?: string | null
  gridPlacement: { colStart: number; colSpan: number; rowStart: number }
  geometry: BlueprintRect
  headline: {
    text: string
    fontSizePt: number
    fontWeight: string
    fontFamily: string
    linesEstimated: number
    alignment: string
    strapText?: string | null
    geometry: BlueprintRect
  }
  image?: {
    assetId: string
    geometry: BlueprintRect
    naturalAspectRatio: number
    frameAspectRatio: number
    fitMode: 'contain' | 'cover'
    focalPoint: [number, number]
    caption?: string | null
    captionHeightPt: number
  } | null
  body: {
    text: string
    fontSizePt: number
    fontFamily: string
    flowMode: 'columns' | 'l_wrap' | 'u_wrap' | 'single'
    columns: number
    columnGapPt: number
    estimatedLines: number
    geometry: BlueprintRect
  }
  sidebar?: {
    title: string
    items: string[]
    geometry: BlueprintRect
  } | null
  bottomDivider: boolean
  rightDivider: boolean
}

export interface HardConstraintsValidation {
  allPassed: boolean
  overlapsDetected: number
  boundsViolations: number
  missingStories: number
  truncationViolations: number
  invalidAssets: number
  violationsDetail: string[]
}

export interface OptimizationScore {
  totalScore: number
  hierarchyScore: number
  alignmentScore: number
  readabilityScore: number
  balanceScore: number
  imageSuitabilityScore: number
  visualVarietyScore: number
  decisionNotes: string[]
}

export interface DesignBlueprint {
  schemaVersion: '1.0'
  blueprintId: string
  generatedAt: string
  editionTarget: string
  page: {
    preset: string
    width: number
    height: number
    unit: string
    columns: number
    gutter: number
    margins: { top: number; right: number; bottom: number; left: number }
    contentWidth: number
    contentHeight: number
    columnWidth: number
  }
  designTokens: {
    fontFamilyHeadline: string
    fontFamilyBody: string
    baseBodyFontSizePt: number
    headlineSizesPt: Record<string, number>
    colors: Record<string, string>
  }
  stories: StoryBlueprint[]
  hardConstraintsValidation: HardConstraintsValidation
  optimizationScore: OptimizationScore
  alternativeCandidates: {
    candidateId: string
    compositionStrategy: string
    totalScore: number
    hardConstraintsPassed: boolean
    rejectionReason?: string | null
  }[]
}

/* ---------- Step 3: Professional Telugu Composition & Rendered Edition ---------- */

export interface RenderedTextBlock {
  id: string
  role: string
  text: string
  fontFamily: string
  fontSizePt: number
  fontWeight: string
  color: string
  backgroundColor?: string | null
  lineHeightRatio: number
  alignment: string
  columns: number
  columnGapPt: number
  geometry: BlueprintRect
  linesRendered: string[]
  linesCount: number
}

export interface RenderedImageBlock {
  id: string
  assetId: string
  geometry: BlueprintRect
  naturalWidthPx: number
  naturalHeightPx: number
  effectiveDpi: number
  aspectRatio: number
  fitMode: 'contain' | 'cover'
  focalPoint: [number, number]
  captionText?: string | null
  captionGeometry?: BlueprintRect | null
  isLowResolution: boolean
}

export interface RenderedStoryComposition {
  storyId: string
  role: string
  compositionType: string
  pageIndex: number
  geometry: BlueprintRect
  headlineBlock: RenderedTextBlock
  strapBlock?: RenderedTextBlock | null
  imageBlock?: RenderedImageBlock | null
  captionBlock?: RenderedTextBlock | null
  bodyBlocks: RenderedTextBlock[]
  jumpBlock?: RenderedTextBlock | null
  wrapModeApplied: string
  isContinued: boolean
  continuedToPage?: number | null
  continuedFromPage?: number | null
}

export interface RenderDiagnosticsReport {
  editionId: string
  totalPages: number
  totalStoriesPlaced: number
  totalStoriesExpected: number
  allStoriesPlaced: boolean
  overlapsCount: number
  boundsViolationsCount: number
  overflowsCount: number
  lowResImagesCount: number
  missingGlyphsCount: number
  warnings: string[]
  allPassed: boolean
  rendererVersion: string
}

export interface RenderedPage {
  pageIndex: number
  pageNumberLabel: string
  sectionName: string
  pagePreset: string
  widthPt: number
  heightPt: number
  stories: RenderedStoryComposition[]
}

export interface RenderedEdition {
  editionId: string
  publicationName: string
  editionDate: string
  pages: RenderedPage[]
  diagnostics: RenderDiagnosticsReport
}

/* ---------- Step 4: Visual Critic and Design Refinement ---------- */

export type DefectSeverity = 'critical' | 'high' | 'medium' | 'low'
export type DefectCategory =
  | 'content_completeness'
  | 'clipping_overflow'
  | 'collision_overlap'
  | 'typography_readability'
  | 'image_caption_association'
  | 'editorial_hierarchy'
  | 'page_balance_whitespace'
  | 'grid_alignment'
  | 'color_style_consistency'
  | 'pagination_continuation'

export interface DesignDefect {
  defectId: string
  pageIndex: number
  storyId?: string | null
  assetId?: string | null
  category: DefectCategory
  severity: DefectSeverity
  coordinates?: BlueprintRect | null
  evidence: string
  confidence: number
  detectionMethod: string
  suggestedCorrection: string
  responsibleComponent: 'step2_design' | 'step3_render' | 'publication_config'
  requiresRerender: boolean
  resolved: boolean
}

export interface VisualCategoryScores {
  editorialHierarchy: number
  typographyReadability: number
  gridAlignment: number
  balanceWhitespace: number
  imageCaptionQuality: number
  colorConsistency: number
  compositionVariety: number
}

export interface QualityScoreBreakdown {
  baseScore: number
  categoryScores: VisualCategoryScores
  defectPenaltyTotal: number
  finalScore: number
  isApproved: boolean
  disqualificationReason?: string | null
}

export interface RefinementIterationSummary {
  iteration: number
  candidateId: string
  finalScore: number
  criticalDefectsCount: number
  highDefectsCount: number
  mediumDefectsCount: number
  wasAccepted: boolean
  rejectionReason?: string | null
}

export interface StatisticalMetrics {
  defectPrecision: number
  defectRecall: number
  falseNegativeRate: number
  repairSuccessRate: number
  regressionRate: number
}

export interface ReviewInterfacePayload {
  editionId: string
  evaluatedAt: string
  currentBestScore: number
  isApproved: boolean
  requiresHumanReview: boolean
  totalPages: number
  defects: DesignDefect[]
  iterations: RefinementIterationSummary[]
  statisticalMetrics: StatisticalMetrics
  scoreBreakdown: QualityScoreBreakdown
}

export interface QualityEvaluationReport {
  evaluationId: string
  editionId: string
  edition: RenderedEdition
  blueprint: DesignBlueprint
  review: ReviewInterfacePayload
}

/* ---------- Step 5: Final Preflight, Export and Delivery ---------- */

export type PrepressTarget =
  | 'print_web_offset'
  | 'print_high_res'
  | 'digital_epaper'
  | 'hybrid_archive'

export type DeliveryStatus =
  | 'APPROVED_FOR_PRINT'
  | 'APPROVED_DIGITAL_ONLY'
  | 'REJECTED'

export type PreflightSeverity = 'mandatory' | 'recommended'

export interface PreflightCheckResult {
  ruleId: string
  name: string
  category: 'content' | 'geometry' | 'typography' | 'images' | 'furniture' | 'prepress'
  severity: PreflightSeverity
  status: 'PASSED' | 'WARNING' | 'FAILED'
  measuredValue: string
  requiredThreshold: string
  details: string
  responsibleStage: 'step1_news' | 'step2_blueprint' | 'step3_render' | 'step4_critic' | 'export_config'
  suggestedRemediation: string
}

export interface ProductionManifest {
  snapshotId: string
  editionId: string
  blueprintId: string
  evaluationId: string
  publicationName: string
  publicationDate: string
  createdAt: string
  contentHashSha256: string
  layoutHashSha256: string
  manifestHashSha256: string
  totalStories: number
  totalPages: number
  prepressTarget: string
  bleedPt: number
  trimBoxPt: [number, number, number, number]
  iccProfileOrIntent: string
}

export interface ProductionSnapshot {
  manifest: ProductionManifest
  edition: RenderedEdition
  blueprint: DesignBlueprint
  sourceAnalysis?: Record<string, unknown> | null
  isFrozen: boolean
}

export interface DeliverableAsset {
  fileType: 'print_pdf' | 'digital_pdf' | 'page_image' | 'epaper_manifest'
  fileName: string
  filePath: string
  fileSizeBytes: number
  checksumSha256: string
  pageCount: number
  dpi: number
  colorSpace: 'CMYK' | 'RGB' | 'Grayscale'
  downloadUrl?: string | null
}

export interface ExportInspectionReport {
  pdfPageCount: number
  mediaBoxMatches: boolean
  trimBoxMatches: boolean
  bleedBoxMatches: boolean
  embeddedFonts: string[]
  unembeddedFontsCount: number
  textFidelityScore: number
  imageCount: number
  minImageDpiFound: number
  rasterMaeVsStep4: number
  fidelityVerified: boolean
  discrepancies: string[]
}

export interface ErrorRoutingDirective {
  isRerouteRequired: boolean
  targetStage?: 'step1_news' | 'step2_blueprint' | 'step3_render' | 'step4_critic' | 'export_config' | null
  priorityAction?: string | null
  actionableParameters: Record<string, unknown>
  contentPreservationGuarantee: boolean
}

export interface ProductionDeliveryReport {
  reportId: string
  snapshotId: string
  editionId: string
  deliveryStatus: DeliveryStatus
  isDeliveryApproved: boolean
  hardGateProduct: number
  productionQualityScore: number
  manifest: ProductionManifest
  preflightChecks: PreflightCheckResult[]
  deliverables: DeliverableAsset[]
  exportInspection?: ExportInspectionReport | null
  errorRouting: ErrorRoutingDirective
  generatedAt: string
  summaryMessage: string
}




