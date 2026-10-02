import { create } from 'zustand'
import type { VoiceLanguage, VoiceQuality } from '@shared/desktop'
import { loadJson, saveJson } from '@/lib/storage'

const STORAGE_KEY = 'newsdesk-voice-v1'

interface VoiceSettings {
  quality: VoiceQuality
  /** null = detect the spoken language automatically. */
  language: VoiceLanguage | null
}

export const VOICE_QUALITY: Record<VoiceQuality, { label: string; hint: string }> = {
  fast: { label: 'Fast', hint: 'Quickest · 75 MB download' },
  balanced: { label: 'Balanced', hint: 'Recommended · 240 MB download' },
  best: { label: 'Best accuracy', hint: 'Best for Telugu/Hindi · slow · 1 GB download' }
}

export const useVoiceSettings = create<VoiceSettings & { set: (patch: Partial<VoiceSettings>) => void }>()((set, get) => ({
  ...loadJson<VoiceSettings>(STORAGE_KEY, { quality: 'balanced', language: null }),
  set: (patch) => {
    set(patch)
    const { quality, language } = get()
    saveJson(STORAGE_KEY, { quality, language })
  }
}))
