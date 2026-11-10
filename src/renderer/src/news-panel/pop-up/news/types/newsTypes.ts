export interface NewsInputProps {
  headline?: string
  onHeadlineChange?: (headline: string) => void
  deck?: string
  onDeckChange?: (deck: string) => void
  value: string
  onChange: (text: string) => void
  invalid: boolean
  onClearInvalid: () => void
  disabled?: boolean
}
