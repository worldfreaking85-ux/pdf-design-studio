import { ColorField, NumberField, Row, Section } from '@/components/ui/fields'
import { setShapeProps } from '@/editor/actions'
import type { ShapeBlock } from '@/editor/model/types'

const LINE_KINDS = new Set(['line', 'arrow', 'divider'])

export function ShapeProperties({ block }: { block: ShapeBlock }) {
  const isLine = LINE_KINDS.has(block.shape)

  return (
    <Section title={isLine ? 'Line' : 'Shape'}>
      <Row>
        {!isLine && <ColorField label="Fill" nullable value={block.fill} onChange={(fill) => setShapeProps({ fill }, 'shape-fill')} />}
        <ColorField
          label={isLine ? 'Colour' : 'Stroke'}
          nullable={!isLine}
          value={block.stroke}
          onChange={(stroke) => setShapeProps({ stroke }, 'shape-stroke')}
        />
      </Row>
      <NumberField
        label={isLine ? 'Thickness' : 'Stroke width'}
        unit="px"
        precision={1}
        min={0}
        max={60}
        value={block.strokeWidth}
        onChange={(strokeWidth) => setShapeProps({ strokeWidth })}
      />
      {(block.shape === 'rect' || block.shape === 'rounded') && (
        <NumberField label="Corner radius" unit="px" min={0} max={500} value={block.radius} onChange={(radius) => setShapeProps({ radius })} />
      )}
      {block.shape === 'polygon' && (
        <NumberField label="Sides" min={3} max={12} value={block.sides} onChange={(sides) => setShapeProps({ sides })} />
      )}
    </Section>
  )
}
