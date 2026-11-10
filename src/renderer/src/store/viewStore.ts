import { create } from 'zustand'

export type Tool =
  | 'select'
  | 'hand'
  | 'draw-headline'
  | 'draw-subheadline'
  | 'draw-paragraph'
  | 'draw-u-shape'
  | 'draw-l-shape'
  | 'draw-text'

export const isDrawTool = (tool: Tool): boolean => tool.startsWith('draw-')
/** Panels opened from the menu bar. */
export type PanelId = 'properties' | 'layers'

export interface GuideSettings {
  margins: boolean
  columns: boolean
  grid: boolean
  gridSize: number
  snapGrid: boolean
  snapGuides: boolean
  snapObjects: boolean
}

interface ViewState {
  zoom: number
  tool: Tool
  spacePan: boolean
  preview: boolean
  lockAspect: boolean
  activePageId: string | null
  activeLayerId: string | null
  /** Block whose text is being edited inline. */
  editingId: string | null
  guides: GuideSettings
  panel: PanelId | null

  set: (patch: Partial<Omit<ViewState, 'set' | 'setGuides'>>) => void
  setGuides: (patch: Partial<GuideSettings>) => void
}

export const ZOOM_MIN = 0.1
export const ZOOM_MAX = 8

export const useView = create<ViewState>()((set) => ({
  zoom: 0.5,
  tool: 'select',
  spacePan: false,
  preview: false,
  lockAspect: false,
  activePageId: null,
  activeLayerId: null,
  editingId: null,
  guides: {
    margins: true,
    columns: true,
    grid: false,
    gridSize: 12,
    snapGrid: false,
    snapGuides: true,
    snapObjects: true
  },
  panel: null,

  set: (patch) => set(patch),
  setGuides: (patch) => set((s) => ({ guides: { ...s.guides, ...patch } }))
}))
