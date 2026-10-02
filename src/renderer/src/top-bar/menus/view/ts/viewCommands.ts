import { activePageId } from '@/editor/state'
import { clampZoom, fitZoom, scrollPageIntoView, stepZoom } from '@/editor/viewport'
import { useView } from '@/store/viewStore'
import { defineCommands, type Command } from '@/editor/commands/registry'
import type { ViewGuideKey } from '../types/viewTypes'

const view = () => useView.getState()
export const setZoom = (z: number) => view().set({ zoom: clampZoom(z) })

export function fitView(mode: 'page' | 'width'): void {
  setZoom(fitZoom(mode))
  requestAnimationFrame(() => scrollPageIntoView(activePageId(), 'auto'))
}

function guideToggle(key: ViewGuideKey, label: string, keys?: string): Command {
  return {
    id: `view.${key}`,
    label,
    keys,
    checked: () => view().guides[key],
    run: () => view().setGuides({ [key]: !view().guides[key] })
  }
}

export function registerViewCommands(): void {
  defineCommands([
    {
      id: 'tool.select',
      label: 'Select tool',
      icon: 'cursor',
      keys: 'V',
      checked: () => useView.getState().tool === 'select',
      run: () => useView.getState().set({ tool: 'select' })
    },
    {
      id: 'tool.hand',
      label: 'Hand tool (pan)',
      icon: 'hand',
      keys: 'H',
      checked: () => useView.getState().tool === 'hand',
      run: () => useView.getState().set({ tool: 'hand' })
    },
    { id: 'view.zoomIn', label: 'Zoom in', icon: 'zoomIn', keys: ['Mod+=', 'Mod+Shift+='], global: true, run: () => setZoom(stepZoom(1)) },
    { id: 'view.zoomOut', label: 'Zoom out', icon: 'zoomOut', keys: 'Mod+-', global: true, run: () => setZoom(stepZoom(-1)) },
    { id: 'view.fitPage', label: 'Fit page', icon: 'fitPage', keys: 'Mod+0', global: true, run: () => fitView('page') },
    { id: 'view.fitWidth', label: 'Fit width', icon: 'fitWidth', keys: 'Mod+Alt+0', global: true, run: () => fitView('width') },
    ...[0.25, 0.5, 0.75, 1, 2, 4, 8].map((z) => ({
      id: `view.zoom${z * 100}`,
      label: `${z * 100}%`,
      keys: z === 1 ? 'Mod+1' : z === 2 ? 'Mod+2' : undefined,
      global: true,
      checked: () => Math.abs(view().zoom - z) < 0.001,
      run: () => setZoom(z)
    })),
    guideToggle('margins', 'Margin guides'),
    guideToggle('columns', 'Column guides', "Mod+'"),
    guideToggle('grid', 'Grid', "Mod+Alt+'"),
    guideToggle('snapGrid', 'Snap to grid'),
    guideToggle('snapGuides', 'Snap to guides', 'Mod+Shift+;'),
    guideToggle('snapObjects', 'Snap to objects (smart guides)'),
    {
      id: 'view.preview',
      label: 'Preview mode',
      icon: 'eye',
      keys: 'W',
      checked: () => view().preview,
      run: () => view().set({ preview: !view().preview })
    },
    {
      id: 'view.fullscreen',
      label: 'Full screen',
      icon: 'fullscreen',
      keys: ['F11', 'Mod+Shift+F'],
      global: true,
      checked: () => document.fullscreenElement !== null,
      run: () => {
        if (document.fullscreenElement) void document.exitFullscreen()
        else void document.documentElement.requestFullscreen()
      }
    }
  ])
}

// Auto-register on import
registerViewCommands()
