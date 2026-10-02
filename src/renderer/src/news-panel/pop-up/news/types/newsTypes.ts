export interface NewsInputProps {
  value: string
  onChange: (text: string) => void
  invalid: boolean
  onClearInvalid: () => void
  disabled?: boolean
}
