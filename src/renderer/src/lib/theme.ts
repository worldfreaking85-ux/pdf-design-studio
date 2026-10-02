const THEME_STORAGE_KEY = 'newsdesk-theme'

type Theme = 'light' | 'dark'

const darkQuery = (): MediaQueryList => window.matchMedia('(prefers-color-scheme: dark)')

function readStored(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

/** Runs before the first render so the window never flashes the wrong theme. */
export function applyStoredTheme(): void {
  const stored = readStored()
  if (stored) document.documentElement.dataset['theme'] = stored
}

export function toggleTheme(): void {
  const root = document.documentElement
  const current = root.dataset['theme'] ?? (darkQuery().matches ? 'dark' : 'light')
  const next: Theme = current === 'dark' ? 'light' : 'dark'
  root.dataset['theme'] = next
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next)
  } catch {
    /* storage unavailable: theme still applies for this session */
  }
}
