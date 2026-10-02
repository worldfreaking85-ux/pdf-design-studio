import './Dropdown.css'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  open: boolean
  onClose: () => void
  trigger: ReactNode
  children: ReactNode
  align?: 'left' | 'right'
  /** Open above the trigger (e.g. for controls at the bottom of a panel). */
  side?: 'bottom' | 'top'
  className?: string
}

/** Anchored popover that closes on outside press or Escape. */
export function Dropdown({ open, onClose, trigger, children, align = 'left', side = 'bottom', className }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const [maxHeight, setMaxHeight] = useState<number>()

  // Upward popovers get the height between their anchor and the nearest clipping ancestor.
  useLayoutEffect(() => {
    const pop = popRef.current
    if (!open || side !== 'top' || !pop || !ref.current) return
    let clip: Element | null = ref.current.parentElement
    while (clip && getComputedStyle(clip).overflow === 'visible') clip = clip.parentElement
    const clipTop = clip ? clip.getBoundingClientRect().top : 0
    const anchorTop = (pop.offsetParent ?? ref.current).getBoundingClientRect().top
    setMaxHeight(Math.max(120, anchorTop - clipTop - 10))
  }, [open, side])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent): void => {
      if (!ref.current?.contains(e.target as Node)) onClose()
    }
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open, onClose])

  return (
    <div className={`dd${className ? ` ${className}` : ''}`} ref={ref}>
      {trigger}
      {open && (
        <div ref={popRef} className={`dd-pop ${align} ${side}`} style={side === 'top' ? { maxHeight } : undefined}>
          {children}
        </div>
      )}
    </div>
  )
}
