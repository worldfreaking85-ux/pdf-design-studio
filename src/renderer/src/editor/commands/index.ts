// Importing a module registers its commands. One file per section of the tools list.
import './document'
import './history'
import './object'
import './arrange'
import './insert'
import './text'
import './page'
import './view'
import './layers'

export { getCommand, isEnabled, matchShortcut, runCommand, shortcutLabel, type Command } from './registry'

/** Command id, or '-' for a separator. */
export type MenuEntry = string

export const MENUS: readonly { label: string; items: readonly MenuEntry[] }[] = [
  {
    label: 'File',
    items: ['file.new', 'file.open', '-', 'file.save', 'file.saveAs', 'file.versions', '-', 'file.print', 'file.exportPdf']
  },
  {
    label: 'Edit',
    items: ['edit.undo', 'edit.redo', '-', 'edit.duplicate', 'edit.delete', '-', 'edit.selectAll', 'edit.deselect']
  },
  {
    label: 'Insert',
    items: [
      'insert.textbox',
      'insert.headline',
      'insert.subtitle',
      'insert.body',
      'insert.caption',
      'insert.section',
      'insert.quote',
      '-',
      'insert.image',
      '-',
      'insert.rect',
      'insert.rounded',
      'insert.ellipse',
      'insert.polygon',
      'insert.line',
      'insert.arrow',
      'insert.divider'
    ]
  },
  {
    label: 'Object',
    items: [
      'object.group',
      'object.ungroup',
      '-',
      'object.lock',
      'object.unlock',
      'object.unlockAll',
      '-',
      'object.front',
      'object.forward',
      'object.backward',
      'object.back',
      '-',
      'object.rotateCw',
      'object.rotateCcw',
      '-',
      'arrange.left',
      'arrange.center',
      'arrange.right',
      'arrange.top',
      'arrange.middle',
      'arrange.bottom',
      '-',
      'arrange.distributeH',
      'arrange.distributeV',
      'arrange.equalSpacing',
      'arrange.equalWidth',
      'arrange.equalHeight'
    ]
  },
  {
    label: 'Text',
    items: [
      'text.bold',
      'text.italic',
      'text.underline',
      'text.strike',
      '-',
      'text.align.left',
      'text.align.center',
      'text.align.right',
      'text.align.justify',
      '-',
      'text.valign.top',
      'text.valign.middle',
      'text.valign.bottom',
      '-',
      'text.columns.1',
      'text.columns.2',
      'text.columns.3',
      'text.columns.4',
      'text.columns.5',
      'text.columns.6',
      '-',
      'text.dropCap',
      'text.bigger',
      'text.smaller'
    ]
  },
  {
    label: 'Page',
    items: ['page.add', 'page.duplicate', 'page.delete', '-', 'page.moveUp', 'page.moveDown', '-', 'page.setup', 'page.orientation', 'page.numbers', 'page.footer']
  },
  {
    label: 'Layer',
    items: ['layer.add', 'layer.delete', '-', 'layer.up', 'layer.down', '-', 'layer.moveSelection']
  },
  {
    label: 'View',
    items: [
      'view.zoomIn',
      'view.zoomOut',
      'view.fitPage',
      'view.fitWidth',
      '-',
      'view.zoom25',
      'view.zoom50',
      'view.zoom75',
      'view.zoom100',
      'view.zoom200',
      'view.zoom400',
      'view.zoom800',
      '-',
      'view.margins',
      'view.columns',
      'view.grid',
      '-',
      'view.snapGrid',
      'view.snapGuides',
      'view.snapObjects',
      '-',
      'tool.select',
      'tool.hand',
      'view.preview',
      'view.fullscreen'
    ]
  }
]
