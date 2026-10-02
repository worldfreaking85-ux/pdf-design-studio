import { CommandButton } from '@/components/ui/CommandButton'
import { ColorField, NumberField, Row, Section, SelectField } from '@/components/ui/fields'
import { setTextStyle } from '@/editor/actions'
import { FONTS } from '@/editor/fonts'
import type { TextBlock } from '@/editor/model/types'

const FONT_OPTIONS = FONTS.map((f) => ({ value: f.value, label: f.label, group: f.group }))

export function TextProperties({ block }: { block: TextBlock }) {
  const s = block.style
  const fontOptions = FONT_OPTIONS.some((f) => f.value === s.fontFamily)
    ? FONT_OPTIONS
    : [{ value: s.fontFamily, label: 'Custom', group: 'Telugu' as const }, ...FONT_OPTIONS]

  return (
    <>
      <Section title="Character">
        <SelectField label="Font" value={s.fontFamily} options={fontOptions} onChange={(fontFamily) => setTextStyle({ fontFamily })} wide />
        <Row>
          <NumberField label="Size" unit="px" min={4} max={400} value={s.fontSize} onChange={(fontSize) => setTextStyle({ fontSize })} />
          <NumberField
            label="Line"
            precision={2}
            step={0.05}
            min={0.6}
            max={4}
            value={s.lineHeight}
            onChange={(lineHeight) => setTextStyle({ lineHeight })}
            title="Line height"
          />
        </Row>
        <Row>
          <CommandButton id="text.bold" />
          <CommandButton id="text.italic" />
          <CommandButton id="text.underline" />
          <CommandButton id="text.strike" />
          <CommandButton id="text.dropCap" />
        </Row>
        <Row>
          <NumberField
            label="Letter"
            precision={1}
            step={0.1}
            min={-10}
            max={50}
            value={s.letterSpacing}
            onChange={(letterSpacing) => setTextStyle({ letterSpacing })}
            title="Letter spacing (tracking)"
          />
          <NumberField
            label="Word"
            precision={1}
            min={-20}
            max={100}
            value={s.wordSpacing}
            onChange={(wordSpacing) => setTextStyle({ wordSpacing })}
            title="Word spacing"
          />
        </Row>
        <Row>
          <ColorField label="Colour" value={s.color} onChange={(c) => c && setTextStyle({ color: c }, 'text-color')} />
          <ColorField label="Highlight" nullable value={s.highlight} onChange={(highlight) => setTextStyle({ highlight }, 'text-highlight')} />
          <ColorField label="Box" nullable value={s.fill} onChange={(fill) => setTextStyle({ fill }, 'text-fill')} />
        </Row>
      </Section>

      <Section title="Paragraph">
        <Row>
          <CommandButton id="text.align.left" />
          <CommandButton id="text.align.center" />
          <CommandButton id="text.align.right" />
          <CommandButton id="text.align.justify" />
          <CommandButton id="text.valign.top" />
          <CommandButton id="text.valign.middle" />
          <CommandButton id="text.valign.bottom" />
        </Row>
        <Row>
          <NumberField
            label="Indent"
            min={0}
            max={400}
            value={s.indent}
            onChange={(indent) => setTextStyle({ indent })}
            title="First-line indent"
          />
          <NumberField
            label="Space"
            min={0}
            max={200}
            value={s.paragraphSpacing}
            onChange={(paragraphSpacing) => setTextStyle({ paragraphSpacing })}
            title="Space after paragraph"
          />
        </Row>
        <NumberField label="Inset" unit="px" min={0} max={200} value={s.padding} onChange={(padding) => setTextStyle({ padding })} title="Text frame inset" />
      </Section>

      <Section title="Text columns">
        <Row>
          <NumberField label="Columns" min={1} max={6} value={s.columns} onChange={(columns) => setTextStyle({ columns })} />
          <NumberField label="Gap" unit="px" min={0} max={200} value={s.columnGap} onChange={(columnGap) => setTextStyle({ columnGap })} />
        </Row>
      </Section>
    </>
  )
}
