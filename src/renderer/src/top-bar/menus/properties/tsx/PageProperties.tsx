import { NumberField, Row, Section, SelectField, TextField, Toggle } from '@/components/ui/fields'
import { MAX_COLUMNS, PAGE_PRESETS } from '@/editor/model/defaults'
import type { Margins, Orientation, PagePresetId, PageSetup } from '@/editor/model/types'
import { useDocument } from '@/store/documentStore'
import { useView } from '@/store/viewStore'

const toMm = (px: number): number => (px * 25.4) / 96
const toPx = (mm: number): number => Math.round((mm * 96) / 25.4)

const PRESET_OPTIONS = [
  ...Object.entries(PAGE_PRESETS).map(([value, p]) => ({ value: value as PagePresetId, label: p.label })),
  { value: 'custom' as PagePresetId, label: 'Custom' }
]
const ORIENTATIONS = [
  { value: 'portrait' as Orientation, label: 'Portrait' },
  { value: 'landscape' as Orientation, label: 'Landscape' }
]

const commitSetup = (patch: Partial<PageSetup>, key?: string): void =>
  useDocument.getState().commit((d) => ({ ...d, setup: { ...d.setup, ...patch } }), key)

export function PageProperties() {
  const setup = useDocument((s) => s.doc.setup)
  const guides = useView((s) => s.guides)
  const setGuides = useView((s) => s.setGuides)
  const { width, height, margins: m } = setup
  const showFooter = setup.showFooter ?? true

  const setPreset = (preset: PagePresetId): void => {
    if (preset === 'custom') return commitSetup({ preset })
    const { w, h } = PAGE_PRESETS[preset]
    const landscape = setup.orientation === 'landscape'
    commitSetup({ preset, width: landscape ? h : w, height: landscape ? w : h })
  }

  const setOrientation = (orientation: Orientation): void => {
    if (orientation === setup.orientation) return
    commitSetup({ orientation, width: height, height: width })
  }

  const setMargin = (side: keyof Margins, mm: number): void => {
    const limit = (side === 'left' || side === 'right' ? width : height) / 2 - 20
    commitSetup({ margins: { ...m, [side]: Math.min(toPx(mm), limit) } })
  }

  return (
    <>
      <Section title="Page setup">
        <SelectField label="Size" value={setup.preset} options={PRESET_OPTIONS} onChange={setPreset} wide />
        <SelectField label="Orientation" value={setup.orientation} options={ORIENTATIONS} onChange={setOrientation} wide />
        <Row>
          <NumberField
            label="W"
            unit="mm"
            precision={1}
            min={50}
            max={2000}
            value={toMm(width)}
            onChange={(v) => commitSetup({ width: toPx(v), preset: 'custom' })}
          />
          <NumberField
            label="H"
            unit="mm"
            precision={1}
            min={50}
            max={2000}
            value={toMm(height)}
            onChange={(v) => commitSetup({ height: toPx(v), preset: 'custom' })}
          />
        </Row>
        <Toggle
          label="Page numbers"
          checked={setup.showPageNumbers}
          onChange={(showPageNumbers) => commitSetup({ showPageNumbers })}
        />
        <Toggle label="Footer on every page" checked={showFooter} onChange={(on) => commitSetup({ showFooter: on })} />
        {showFooter && (
          <TextField
            label="Footer"
            value={setup.footerText ?? ''}
            placeholder="Paper name, edition…"
            onChange={(footerText) => commitSetup({ footerText }, 'footer-text')}
          />
        )}
      </Section>

      <Section title="Margins">
        <Row>
          <NumberField label="Top" unit="mm" precision={1} min={0} value={toMm(m.top)} onChange={(v) => setMargin('top', v)} />
          <NumberField label="Bottom" unit="mm" precision={1} min={0} value={toMm(m.bottom)} onChange={(v) => setMargin('bottom', v)} />
        </Row>
        <Row>
          <NumberField label="Left" unit="mm" precision={1} min={0} value={toMm(m.left)} onChange={(v) => setMargin('left', v)} />
          <NumberField label="Right" unit="mm" precision={1} min={0} value={toMm(m.right)} onChange={(v) => setMargin('right', v)} />
        </Row>
      </Section>

      <Section title="Newspaper columns">
        <Row>
          <NumberField
            label="Columns"
            min={1}
            max={MAX_COLUMNS}
            value={setup.columns}
            onChange={(columns) => commitSetup({ columns })}
          />
          <NumberField
            label="Gutter"
            unit="mm"
            precision={1}
            min={0}
            max={30}
            value={toMm(setup.gutter)}
            onChange={(v) => commitSetup({ gutter: toPx(v) })}
          />
        </Row>
      </Section>

      <Section title="Guides & snapping">
        <Toggle label="Margin guides" checked={guides.margins} onChange={(margins) => setGuides({ margins })} />
        <Toggle label="Column guides" checked={guides.columns} onChange={(columns) => setGuides({ columns })} />
        <Toggle label="Grid" checked={guides.grid} onChange={(grid) => setGuides({ grid })} />
        <NumberField
          label="Grid size"
          unit="px"
          min={4}
          max={200}
          value={guides.gridSize}
          onChange={(gridSize) => setGuides({ gridSize })}
        />
        <Toggle label="Snap to grid" checked={guides.snapGrid} onChange={(snapGrid) => setGuides({ snapGrid })} />
        <Toggle label="Snap to margins & columns" checked={guides.snapGuides} onChange={(snapGuides) => setGuides({ snapGuides })} />
        <Toggle label="Snap to objects" checked={guides.snapObjects} onChange={(snapObjects) => setGuides({ snapObjects })} />
      </Section>
    </>
  )
}
