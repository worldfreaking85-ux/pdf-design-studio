import { ColorField, NumberField, Row, Section, SelectField, Slider } from '@/components/ui/fields'
import { Icon } from '@/components/ui/Icon'
import { pickImageFile, replaceImageFile, setImageProps } from '@/editor/actions'
import type { ImageBlock, ImageFit, ImageShape } from '@/editor/model/types'

const SHAPES = [
  { value: 'rectangle' as ImageShape, label: 'Rectangle' },
  { value: 'rounded' as ImageShape, label: 'Rounded corners' },
  { value: 'circle' as ImageShape, label: 'Circle' }
]

const FITS = [
  { value: 'cover' as ImageFit, label: 'Fill frame (crop)' },
  { value: 'contain' as ImageFit, label: 'Fit inside frame' },
  { value: 'fill' as ImageFit, label: 'Stretch' }
]

export function ImageProperties({ block }: { block: ImageBlock }) {
  const cropped = block.zoom !== 1 || block.panX !== 0 || block.panY !== 0

  return (
    <Section title="Image">
      <Row>
        <button className="btn border" onClick={() => pickImageFile((f) => void replaceImageFile(f))}>
          <Icon name="image" />
          Replace…
        </button>
        <button
          className="btn border"
          disabled={!block.naturalW}
          title="Resize the frame to the picture's proportions"
          onClick={() => setImageProps({ h: Math.round((block.w * block.naturalH) / block.naturalW), zoom: 1, panX: 0, panY: 0 })}
        >
          Fit frame
        </button>
      </Row>
      <SelectField label="Fit" value={block.fit} options={FITS} onChange={(fit) => setImageProps({ fit })} wide />
      <SelectField
        label="Shape"
        value={block.shape ?? 'rectangle'}
        options={SHAPES}
        onChange={(shape) => setImageProps(shape === 'circle' ? { shape, h: block.w } : { shape })}
        wide
      />
      <Slider
        label="Crop zoom"
        min={1}
        max={4}
        step={0.05}
        value={block.zoom}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={(zoom) => setImageProps({ zoom }, 'img-zoom')}
      />
      <Row>
        <NumberField label="X" unit="%" min={-100} max={100} value={block.panX} onChange={(panX) => setImageProps({ panX })} title="Picture offset X" />
        <NumberField label="Y" unit="%" min={-100} max={100} value={block.panY} onChange={(panY) => setImageProps({ panY })} title="Picture offset Y" />
      </Row>
      <Row>
        <button className="btn border" disabled={!cropped} onClick={() => setImageProps({ zoom: 1, panX: 0, panY: 0 })}>
          Reset crop
        </button>
        <small className="hint">Alt + drag moves the picture</small>
      </Row>
      <Row>
        <NumberField
          label="Border"
          unit="px"
          min={0}
          max={40}
          value={block.borderWidth}
          onChange={(borderWidth) => setImageProps({ borderWidth })}
        />
        <ColorField label="" value={block.borderColor} onChange={(c) => c && setImageProps({ borderColor: c }, 'img-border')} />
      </Row>
    </Section>
  )
}
