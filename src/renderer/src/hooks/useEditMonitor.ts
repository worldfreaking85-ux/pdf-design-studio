import { useEffect } from 'react'
import { startEditMonitor } from '@/ai/monitor'

/** Lets the assistant watch manual edits of AI-designed stories while the app is open. */
export function useEditMonitor(): void {
  useEffect(() => startEditMonitor(), [])
}
