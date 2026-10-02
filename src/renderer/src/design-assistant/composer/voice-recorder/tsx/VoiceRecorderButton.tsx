import '../css/voiceRecorder.css'
import { Icon } from '@/components/ui/Icon'

export interface VoiceRecorderButtonProps {
  recording: boolean
  processing: boolean
  disabled: boolean
  onToggle: () => void
}

/**
 * Microphone Voice Recorder Button:
 * Uses offline Whisper to transcribe Telugu and English voice input.
 */
export function VoiceRecorderButton({
  recording,
  processing,
  disabled,
  onToggle
}: VoiceRecorderButtonProps) {
  return (
    <button
      type="button"
      className={`cmp-ib voice-recorder-btn${recording ? ' mic-on' : ''}`}
      aria-label={recording ? 'Stop recording' : 'Voice typing'}
      title={recording ? 'Stop recording' : 'Voice typing'}
      aria-pressed={recording}
      disabled={processing || disabled}
      onClick={onToggle}
    >
      <Icon name={recording ? 'stop' : 'mic'} />
    </button>
  )
}
