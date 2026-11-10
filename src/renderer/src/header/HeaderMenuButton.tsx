import { Icon } from '@/components/ui/Icon'
import { useHeaderStore } from './headerStore'

export function HeaderMenuButton({ className = '' }: { className?: string }) {
  const openModal = useHeaderStore((s) => s.openModal)

  return (
    <button
      type="button"
      className={`header-menu-btn${className ? ` ${className}` : ''}`}
      onClick={openModal}
      title="Header & Folio Settings"
      aria-label="Newspaper Header Settings"
    >
      <Icon name="header" />
    </button>
  )
}
