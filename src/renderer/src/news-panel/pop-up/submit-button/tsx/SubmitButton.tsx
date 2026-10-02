import '../css/submitButton.css'

export interface SubmitButtonProps {
  isEditing?: boolean
  loading?: boolean
  onClick: () => void
  label?: string
}

export function SubmitButton({ isEditing, loading, onClick, label }: SubmitButtonProps) {
  const text =
    label ??
    (loading
      ? 'Processing…'
      : isEditing
        ? 'Save Changes'
        : 'Submit News')

  return (
    <button
      type="button"
      className="modal-submit-btn"
      disabled={loading}
      onClick={onClick}
    >
      {text}
    </button>
  )
}
