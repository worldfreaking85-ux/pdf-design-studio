import '../css/submitActions.css'
import type { SubmitActionsProps } from '../types/submitTypes'
import { CloseButton } from '../../close-button'
import { SubmitButton } from '../../submit-button'
import { DeleteButton } from '../../delete-button'

export function SubmitActions({
  isEditing,
  loading,
  onSubmit,
  onCancel,
  onDelete
}: SubmitActionsProps) {
  return (
    <div className="submit-actions-row">
      <div>
        {isEditing && onDelete && (
          <DeleteButton onClick={onDelete} />
        )}
      </div>

      <div className="submit-actions-right">
        <CloseButton isEditing={isEditing} onClick={onCancel} />
        <SubmitButton
          isEditing={isEditing}
          loading={loading}
          onClick={onSubmit}
        />
      </div>
    </div>
  )
}
