import { Icon } from '@/components/ui/Icon'
import { useHeaderStore } from './headerStore'

export function HeaderCard() {
  const config = useHeaderStore((s) => s.config)
  const openModal = useHeaderStore((s) => s.openModal)

  const brandColor = config.color || '#d32f2f'

  return (
    <div
      className="newspaper-header-card"
      onClick={openModal}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openModal()
        }
      }}
      title="Click to customize Newspaper Header, Masthead & Telugu Date"
      aria-label="Newspaper Header Settings"
    >
      <div
        className="nhc-icon-badge"
        style={{
          backgroundColor: `${brandColor}18`,
          color: brandColor
        }}
      >
        <Icon name="header" />
      </div>

      <div className="nhc-info">
        <div className="nhc-overline">NEWSPAPER HEADER</div>
        <div className="nhc-title" title={config.name || 'Newspaper Masthead'}>
          {config.name || 'Newspaper Masthead'}
        </div>
        <div className="nhc-meta" title={`${config.edition || 'Main Edition'} · ${config.volume || 'Vol 1'}`}>
          {config.edition || 'Main Edition'} · {config.volume || 'Vol 1'}
        </div>
      </div>

      <div className="nhc-action" title="Edit Header">
        <Icon name="pencil" />
      </div>
    </div>
  )
}
