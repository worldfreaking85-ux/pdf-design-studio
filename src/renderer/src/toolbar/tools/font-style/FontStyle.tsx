import { CommandButton } from '@/components/ui/CommandButton'

/** Font Style Tools: Bold (B), Italic (I), Underline (U) */
export function FontStyle() {
  return (
    <>
      <CommandButton id="text.bold" />
      <CommandButton id="text.italic" />
      <CommandButton id="text.underline" />
    </>
  )
}
