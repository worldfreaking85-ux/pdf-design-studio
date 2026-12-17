/**
 * Newspaper Header & Masthead Configuration Types
 * Designed for authentic Telugu broadsheet newspapers (Eenadu, Sakshi, Namasthe Telangana).
 */

export interface NewspaperHeaderConfig {
  /** Newspaper main brand name (e.g. "మహేష్ న్యూస్", "ప్రజావార్త", "ఈనాడు") */
  name: string
  /** Sub-title / Tagline (e.g. "తెలుగు దినపత్రిక", "సత్యమేవ జయతే") */
  tagline: string
  /** Publishing City / Edition center (e.g. "హైదరాబాద్", "విజయవాడ", "వరంగల్") */
  edition: string
  /** Publication date formatted in Telugu (e.g. "శనివారం, 24 అక్టోబర్ 2026") */
  date: string
  /** Volume / సంపుటి (e.g. "సంపుటి 1") */
  volume: string
  /** Issue / సంచిక (e.g. "సంచిక 1") */
  issue: string
  /** Brand color for title (Eenadu red: #d32f2f, Sakshi blue: #0284c7, Classic ink: #111111) */
  color: string
  /** Whether the header / masthead is enabled */
  enabled: boolean
  /** Whether to show left/right ear promo panels around the masthead */
  showEarPanels: boolean
  /** Left ear panel text / highlight */
  leftEarText: string
  /** Right ear panel text / highlight */
  rightEarText: string
  /** Optional newspaper logo image (data URL) */
  logoDataUrl?: string | null
  /** Logo natural width */
  logoWidth?: number
  /** Logo natural height */
  logoHeight?: number
  /** Logo placement in the masthead */
  logoPosition?: 'left' | 'center'
}
