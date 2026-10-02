export interface SubmitActionsProps {
  isEditing: boolean
  loading?: boolean
  onSubmit: () => void
  onCancel: () => void
  onDelete?: () => void
}
