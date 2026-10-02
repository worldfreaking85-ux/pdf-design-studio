import { duplicateSelection } from '@/editor/actions'
import { removeBlocks } from '@/editor/model/docOps'
import { getSelection } from '@/editor/state'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { toast } from '@/store/uiStore'
import { useView } from '@/store/viewStore'
import { hasEditable, hasSelection } from '@/editor/commands/helpers'
import { defineCommands } from '@/editor/commands/registry'
import {
  deselectAll,
  openVersionHistory,
  performRedo,
  performUndo,
  selectAllOnPage
} from './editOperations'

const commit: ReturnType<typeof useDocument.getState>['commit'] = (...a) => useDocument.getState().commit(...a)

export function registerEditCommands(): void {
  defineCommands([
    {
      id: 'edit.undo',
      label: 'Undo',
      icon: 'undo',
      keys: 'Mod+Z',
      enabled: () => useDocument.getState().past.length > 0,
      run: performUndo
    },
    {
      id: 'edit.redo',
      label: 'Redo',
      icon: 'redo',
      keys: ['Mod+Shift+Z', 'Mod+Y'],
      enabled: () => useDocument.getState().future.length > 0,
      run: performRedo
    },
    {
      id: 'file.versions',
      label: 'Version history…',
      icon: 'history',
      keys: 'Mod+Alt+H',
      run: openVersionHistory
    },
    {
      id: 'edit.selectAll',
      label: 'Select all on page',
      keys: 'Mod+A',
      run: selectAllOnPage
    },
    {
      id: 'edit.deselect',
      label: 'Deselect',
      keys: 'Escape',
      enabled: () => hasSelection() || useView.getState().preview,
      run: deselectAll
    },
    {
      id: 'edit.duplicate',
      label: 'Duplicate',
      icon: 'copy',
      keys: 'Mod+D',
      enabled: hasSelection,
      run: duplicateSelection
    },
    {
      id: 'edit.delete',
      label: 'Delete',
      icon: 'trash',
      keys: ['Delete', 'Backspace'],
      enabled: hasEditable,
      run: () => {
        const sel = getSelection()
        if (!sel) return
        commit((d) => removeBlocks(d, sel.pageId, sel.editableIds))
        const left = sel.blocks.filter((b) => !sel.editableIds.has(b.id)).map((b) => b.id)
        useSelection.getState().select(sel.pageId, left)
        if (left.length) toast('Locked items were not deleted')
      }
    }
  ])
}

// Auto-register on import
registerEditCommands()
