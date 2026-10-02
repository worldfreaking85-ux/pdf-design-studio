import './Modal.css'

import { useEffect, useId, type ReactNode } from 'react'
import { Icon } from './Icon'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function Modal({ title, onClose, children, footer }: Props) {
  const titleId = useId()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [onClose])

  return (
    <div className="bs-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bs-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="bs-head">
          <h5 id={titleId}>{title}</h5>
          <button className="bs-close" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <div className="bs-body">{children}</div>
        {footer && <div className="bs-foot">{footer}</div>}
      </div>
    </div>
  )
}
