import { deletePage, duplicatePage, insertPage, movePage } from '@/editor/model/docOps'
import { newPage } from '@/editor/model/defaults'
import { activePageId } from '@/editor/state'
import { scrollPageIntoView } from '@/editor/viewport'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { toast } from '@/store/uiStore'
import { useView } from '@/store/viewStore'
import { defineCommands } from '@/editor/commands/registry'

const doc = () => useDocument.getState().doc
const commit: ReturnType<typeof useDocument.getState>['commit'] = (...a) => useDocument.getState().commit(...a)
export const pageIndex = () => doc().pages.findIndex((p) => p.id === activePageId())

export function activatePage(pageId: string): void {
  useView.getState().set({ activePageId: pageId })
  requestAnimationFrame(() => scrollPageIntoView(pageId))
}

export function registerPageCommands(): void {
  defineCommands([
    {
      id: 'page.add',
      label: 'Add page',
      icon: 'pageAdd',
      keys: 'Mod+Shift+P',
      run: () => {
        const page = newPage()
        commit((d) => insertPage(d, pageIndex() + 1, page))
        activatePage(page.id)
        toast(`Page ${pageIndex() + 1} added`)
      }
    },
    {
      id: 'page.duplicate',
      label: 'Duplicate page',
      icon: 'pageCopy',
      run: () => {
        const res = duplicatePage(doc(), activePageId())
        if (!res.pageId) return
        commit(() => res.doc)
        activatePage(res.pageId)
        toast('Page duplicated')
      }
    },
    {
      id: 'page.delete',
      label: 'Delete page',
      icon: 'pageRemove',
      enabled: () => doc().pages.length > 1,
      run: () => {
        const index = pageIndex()
        const id = activePageId()
        commit((d) => deletePage(d, id))
        if (useSelection.getState().pageId === id) useSelection.getState().clear()
        const next = doc().pages[Math.max(0, index - 1)]!
        activatePage(next.id)
        toast('Page deleted')
      }
    },
    {
      id: 'page.moveUp',
      label: 'Move page up',
      icon: 'arrowUp',
      enabled: () => pageIndex() > 0,
      run: () => {
        commit((d) => movePage(d, activePageId(), -1))
        activatePage(activePageId())
      }
    },
    {
      id: 'page.moveDown',
      label: 'Move page down',
      icon: 'arrowDown',
      enabled: () => pageIndex() < doc().pages.length - 1,
      run: () => {
        commit((d) => movePage(d, activePageId(), 1))
        activatePage(activePageId())
      }
    },
    {
      id: 'page.setup',
      label: 'Page setup…',
      icon: 'pageSetup',
      run: () => {
        useSelection.getState().clear()
        useView.getState().set({ panel: 'properties', preview: false })
      }
    },
    {
      id: 'page.orientation',
      label: 'Toggle orientation',
      icon: 'orientation',
      run: () =>
        commit((d) => ({
          ...d,
          setup: {
            ...d.setup,
            orientation: d.setup.orientation === 'portrait' ? 'landscape' : 'portrait',
            width: d.setup.height,
            height: d.setup.width
          }
        }))
    },
    {
      id: 'page.numbers',
      label: 'Page numbers',
      icon: 'hash',
      checked: () => doc().setup.showPageNumbers,
      run: () => commit((d) => ({ ...d, setup: { ...d.setup, showPageNumbers: !d.setup.showPageNumbers } }))
    },
    {
      id: 'page.footer',
      label: 'Footer on every page',
      icon: 'divider',
      checked: () => doc().setup.showFooter ?? true,
      run: () => commit((d) => ({ ...d, setup: { ...d.setup, showFooter: !(d.setup.showFooter ?? true) } }))
    }
  ])
}

// Auto-register on import
registerPageCommands()
