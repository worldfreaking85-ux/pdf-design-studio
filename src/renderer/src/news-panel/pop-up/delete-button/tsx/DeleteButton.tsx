import '../css/deleteButton.css'

export interface DeleteButtonProps {
  onClick: () => void
  label?: string
}

export function DeleteButton({ onClick, label }: DeleteButtonProps) {
  return (
    <button type="button" className="modal-delete-btn" onClick={onClick}>
      {label ?? 'Delete News'}
    </button>
  )
}
