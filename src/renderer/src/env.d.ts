import type { DesktopApi } from '@shared/desktop'

declare global {
  interface Window {
    /** Present when running inside the desktop app (see src/preload). */
    desktop?: DesktopApi
  }
}

export {}
