import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { NewspaperHeaderConfig } from './types'
import { formatTeluguDate } from './teluguDate'

export const DEFAULT_HEADER_CONFIG: NewspaperHeaderConfig = {
  name: 'మహేష్ న్యూస్',
  tagline: 'తెలుగు దినపత్రిక',
  edition: 'హైదరాబాద్',
  date: formatTeluguDate(),
  volume: 'సంపుటి 1',
  issue: 'సంచిక 1',
  color: '#d32f2f', // Iconic Eenadu red
  enabled: true,
  showEarPanels: true,
  leftEarText: 'ప్రజా పక్షం - నిష్పాక్షిక వార్తలు',
  rightEarText: 'ప్రత్యేక సంచిక',
  logoDataUrl: null,
  logoWidth: 0,
  logoHeight: 0,
  logoPosition: 'left'
}

interface HeaderStoreState {
  config: NewspaperHeaderConfig
  isModalOpen: boolean
  updateConfig: (patch: Partial<NewspaperHeaderConfig>) => void
  resetToDefault: () => void
  openModal: () => void
  closeModal: () => void
  refreshDate: () => void
}

export const useHeaderStore = create<HeaderStoreState>()(
  persist(
    (set) => ({
      config: DEFAULT_HEADER_CONFIG,
      isModalOpen: false,
      updateConfig: (patch) =>
        set((state) => ({ config: { ...state.config, ...patch } })),
      resetToDefault: () =>
        set({ config: { ...DEFAULT_HEADER_CONFIG, date: formatTeluguDate() } }),
      openModal: () => set({ isModalOpen: true }),
      closeModal: () => set({ isModalOpen: false }),
      refreshDate: () =>
        set((state) => ({ config: { ...state.config, date: formatTeluguDate() } }))
    }),
    {
      name: 'newspaper-header-config',
      partialize: (state) => ({ config: state.config })
    }
  )
)
