import { memo } from 'react'
import { Icon } from '@/components/ui/Icon'
import type { ImageBlock } from '@/editor/model/types'
import { coverPosition } from '@/editor/photoInsight'
import { useDocument } from '@/store/documentStore'

/** Corner radius of a rounded frame, as a share of its shorter side. */
const ROUNDED = 0.06

export const ImageContent = memo(function ImageContent({ block }: { block: ImageBlock }) {
  const url = useDocument((s) => (block.assetId ? s.assets[block.assetId]?.url : undefined))
  const { fit, zoom, panX, panY, borderWidth, borderColor } = block
  const transformed = zoom !== 1 || panX !== 0 || panY !== 0
  const focused = fit === 'cover' && block.focusX !== undefined
  const [posX, posY] = focused ? coverPosition(block.naturalW, block.naturalH, block.w, block.h, block.focusX, block.focusY) : [50, 50]
  const radius =
    block.shape === 'circle' ? '50%' : block.shape === 'rounded' ? `${Math.round(Math.min(block.w, block.h) * ROUNDED)}px` : undefined

  return (
    <div className="img-frame" style={{ border: borderWidth ? `${borderWidth}px solid ${borderColor}` : undefined, borderRadius: radius }}>
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          decoding="async"
          style={{
            objectFit: fit,
            objectPosition: focused ? `${posX}% ${posY}%` : undefined,
            transform: transformed ? `translate(${panX}%, ${panY}%) scale(${zoom})` : undefined
          }}
        />
      ) : (
        <div className="img-missing">
          <Icon name="image" size={28} />
          <span>Image missing</span>
        </div>
      )}
    </div>
  )
})
