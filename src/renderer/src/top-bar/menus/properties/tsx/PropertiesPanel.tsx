import '../css/properties.css'

import { CommandButton } from '@/components/ui/CommandButton'
import { NumberField, Row, Section, Slider, Toggle } from '@/components/ui/fields'
import { setBlockProps, updateSelected } from '@/editor/actions'
import type { Block, Doc, ImageBlock, ShapeBlock, TextBlock } from '@/editor/model/types'
import { blockRect } from '@/editor/measure'
import { isLocked, useSelectedBlocks } from '@/editor/state'
import { useDocument } from '@/store/documentStore'
import { useView } from '@/store/viewStore'
import { blockLabel } from '../ts/propertyHandlers'
import { ImageProperties } from './ImageProperties'
import { PageProperties } from './PageProperties'
import { ShapeProperties } from './ShapeProperties'
import { TextProperties } from './TextProperties'

function Transform({ block, single }: { block: Block; single: boolean }) {
  const lockAspect = useView((s) => s.lockAspect)
  const autoText = block.type === 'text' && block.autoHeight

  return (
    <Section title="Position & size">
      {single && (
        <>
          <Row>
            <NumberField label="X" unit="px" value={block.x} onChange={(x) => setBlockProps({ x })} />
            <NumberField label="Y" unit="px" value={block.y} onChange={(y) => setBlockProps({ y })} />
          </Row>
          <Row>
            <NumberField
              label="W"
              unit="px"
              min={8}
              value={block.w}
              onChange={(w) => setBlockProps(lockAspect && !autoText ? { w, h: Math.round((w * block.h) / block.w) } : { w })}
            />
            <NumberField
              label="H"
              unit="px"
              min={8}
              value={autoText ? blockRect(block).h : block.h}
              disabled={autoText}
              onChange={(h) => setBlockProps(lockAspect ? { h, w: Math.round((h * block.w) / block.h) } : { h })}
            />
          </Row>
          <Row>
            <Toggle label="Lock proportions" checked={lockAspect} onChange={(v) => useView.getState().set({ lockAspect: v })} />
            {block.type === 'text' && (
              <Toggle
                label="Auto height"
                checked={block.autoHeight}
                onChange={(autoHeight) =>
                  updateSelected((b) => (b.type === 'text' ? { ...b, autoHeight, h: Math.round(blockRect(b).h) } : b))
                }
              />
            )}
          </Row>
        </>
      )}
      <Row>
        <NumberField
          label="Rotate"
          unit="°"
          precision={1}
          min={-180}
          max={180}
          value={block.rotation}
          onChange={(rotation) => setBlockProps({ rotation })}
        />
        <CommandButton id="object.rotateCcw" />
        <CommandButton id="object.rotateCw" />
      </Row>
      <Slider
        label="Opacity"
        min={0}
        max={100}
        value={Math.round(block.opacity * 100)}
        format={(v) => `${v}%`}
        onChange={(v) => setBlockProps({ opacity: v / 100 }, 'opacity')}
      />
    </Section>
  )
}

function Arrange() {
  return (
    <Section title="Align & arrange">
      <Row>
        <CommandButton id="arrange.left" />
        <CommandButton id="arrange.center" />
        <CommandButton id="arrange.right" />
        <CommandButton id="arrange.top" />
        <CommandButton id="arrange.middle" />
        <CommandButton id="arrange.bottom" />
      </Row>
      <Row>
        <CommandButton id="arrange.distributeH" />
        <CommandButton id="arrange.distributeV" />
        <CommandButton id="arrange.equalSpacing" />
        <CommandButton id="arrange.equalWidth" />
        <CommandButton id="arrange.equalHeight" />
      </Row>
      <Row>
        <CommandButton id="object.front" />
        <CommandButton id="object.forward" />
        <CommandButton id="object.backward" />
        <CommandButton id="object.back" />
        <CommandButton id="object.group" />
        <CommandButton id="object.ungroup" />
      </Row>
    </Section>
  )
}

function ObjectProperties({ blocks, doc }: { blocks: Block[]; doc: Doc }) {
  const first = blocks[0]!
  const single = blocks.length === 1
  const editable = blocks.filter((b) => !isLocked(doc, b))
  const anyLocked = editable.length < blocks.length
  const text = editable.find((b): b is TextBlock => b.type === 'text')
  const image = single && first.type === 'image' && editable.length ? (first as ImageBlock) : undefined
  const shape = editable.find((b): b is ShapeBlock => b.type === 'shape')

  return (
    <>
      <div className="props-head">
        <div>
          <b>{single ? blockLabel(first) : `${blocks.length} objects`}</b>
          {anyLocked && <small>{editable.length ? 'Some objects are locked' : 'Locked'}</small>}
        </div>
        <div className="props-actions">
          <CommandButton id="edit.duplicate" />
          {anyLocked ? <CommandButton id="object.unlock" /> : <CommandButton id="object.lock" />}
          <CommandButton id="edit.delete" />
        </div>
      </div>
      {editable.length > 0 && (
        <>
          <Transform block={editable[0]!} single={single} />
          <Arrange />
          {text && <TextProperties block={text} />}
          {image && <ImageProperties block={image} />}
          {shape && <ShapeProperties block={shape} />}
        </>
      )}
    </>
  )
}

export function PropertiesPanel() {
  const blocks = useSelectedBlocks()
  const doc = useDocument((s) => s.doc)
  return <div className="inspector">{blocks.length ? <ObjectProperties blocks={blocks} doc={doc} /> : <PageProperties />}</div>
}
