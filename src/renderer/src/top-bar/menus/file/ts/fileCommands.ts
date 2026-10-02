import { defineCommands } from '@/editor/commands/registry'
import {
  createNewDocument,
  exportPdfDocument,
  openDocument,
  saveDocument,
  withCleanPage
} from './fileOperations'

export function registerFileCommands(): void {
  defineCommands([
    {
      id: 'file.new',
      label: 'New edition',
      icon: 'fileNew',
      keys: 'Mod+N',
      global: true,
      run: createNewDocument
    },
    {
      id: 'file.open',
      label: 'Open…',
      icon: 'folder',
      keys: 'Mod+O',
      global: true,
      run: () => void openDocument()
    },
    {
      id: 'file.save',
      label: 'Save',
      icon: 'save',
      keys: 'Mod+S',
      global: true,
      run: () => void saveDocument(false)
    },
    {
      id: 'file.saveAs',
      label: 'Save as…',
      icon: 'save',
      keys: 'Mod+Shift+S',
      global: true,
      run: () => void saveDocument(true)
    },
    {
      id: 'file.print',
      label: 'Print…',
      icon: 'print',
      keys: 'Mod+P',
      global: true,
      run: () => void withCleanPage(() => window.print())
    },
    {
      id: 'file.exportPdf',
      label: 'Export PDF…',
      icon: 'download',
      keys: 'Mod+E',
      global: true,
      run: () => void exportPdfDocument()
    }
  ])
}

// Auto-register on import
registerFileCommands()
