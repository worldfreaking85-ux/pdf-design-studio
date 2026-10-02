import type { GuideSettings } from '@/store/viewStore'

export type ViewGuideKey = Exclude<keyof GuideSettings, 'gridSize'>

export type ViewCommandId =
  | 'view.zoomIn'
  | 'view.zoomOut'
  | 'view.fitPage'
  | 'view.fitWidth'
  | 'view.margins'
  | 'view.columns'
  | 'view.grid'
  | 'view.snapGrid'
  | 'view.snapGuides'
  | 'view.snapObjects'
  | 'view.preview'
  | 'view.fullscreen'
  | 'tool.select'
  | 'tool.hand'
