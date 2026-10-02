import { memo, type ReactNode } from 'react'
import type { ShapeBlock } from '@/editor/model/types'

function polygonPoints(w: number, h: number, sides: number, inset: number): string {
  const n = Math.max(3, Math.round(sides))
  const rx = Math.max(0, w / 2 - inset)
  const ry = Math.max(0, h / 2 - inset)
  const pts: string[] = []
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n
    pts.push(`${(w / 2 + rx * Math.cos(a)).toFixed(2)},${(h / 2 + ry * Math.sin(a)).toFixed(2)}`)
  }
  return pts.join(' ')
}

export const ShapeContent = memo(function ShapeContent({ block }: { block: ShapeBlock }) {
  const { w, h, shape, fill, stroke, strokeWidth: sw, radius, sides } = block
  const inset = stroke ? sw / 2 : 0
  const paint = { fill: fill ?? 'none', stroke: stroke ?? 'none', strokeWidth: stroke ? sw : 0 }
  const lineColor = stroke ?? '#1a2233'
  const mid = h / 2
  let body: ReactNode

  switch (shape) {
    case 'rect':
    case 'rounded':
      body = (
        <rect
          x={inset}
          y={inset}
          width={Math.max(0, w - inset * 2)}
          height={Math.max(0, h - inset * 2)}
          rx={Math.min(radius, w / 2, h / 2)}
          {...paint}
        />
      )
      break
    case 'ellipse':
      body = <ellipse cx={w / 2} cy={mid} rx={Math.max(0, w / 2 - inset)} ry={Math.max(0, mid - inset)} {...paint} />
      break
    case 'polygon':
      body = <polygon points={polygonPoints(w, h, sides, inset)} strokeLinejoin="round" {...paint} />
      break
    case 'line':
      body = <line x1={0} y1={mid} x2={w} y2={mid} stroke={lineColor} strokeWidth={sw} />
      break
    case 'arrow': {
      const head = Math.min(w / 2, Math.max(10, sw * 4))
      body = (
        <>
          <line x1={0} y1={mid} x2={w - head * 0.8} y2={mid} stroke={lineColor} strokeWidth={sw} />
          <polygon points={`${w},${mid} ${w - head},${mid - head / 2} ${w - head},${mid + head / 2}`} fill={lineColor} />
        </>
      )
      break
    }
    case 'divider': {
      const thick = Math.max(1, sw * 1.5)
      const thin = Math.max(1, sw / 2)
      const gap = thick / 2 + thin / 2 + 2
      body = (
        <>
          <line x1={0} y1={mid - gap / 2} x2={w} y2={mid - gap / 2} stroke={lineColor} strokeWidth={thick} />
          <line x1={0} y1={mid + gap / 2} x2={w} y2={mid + gap / 2} stroke={lineColor} strokeWidth={thin} />
        </>
      )
      break
    }
  }

  return (
    <svg className="shape-svg" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      {body}
    </svg>
  )
})
