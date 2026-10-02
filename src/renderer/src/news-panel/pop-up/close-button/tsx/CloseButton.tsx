import '../css/closeButton.css'

export interface CloseButtonProps {
  isEditing?: boolean
  onClick: () => void
  label?: string
}

export function CloseButton({ isEditing, onClick, label }: CloseButtonProps) {
  const text = label ?? (isEditing ? 'Cancel' : 'Close')
  return (
    <button type="button" className="modal-close-btn" onClick={onClick}>
      {text}
    </button>
  )
}
