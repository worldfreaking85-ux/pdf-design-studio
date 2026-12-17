import './ReportersModal.css'

import { useCallback, useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { buildReporterShareUrl, useReporters } from '@/store/reportersStore'
import { toast, useUi } from '@/store/uiStore'

export function ReportersModal() {
  const open = useUi((s) => s.reportersOpen)
  return open ? <ReportersDialog /> : null
}

function ReportersDialog() {
  const {
    linkToken,
    publicUrl,
    lanIp,
    port,
    reporters,
    alerts,
    submissions,
    ensureLink,
    regenerateLink,
    refreshOverview,
    decideReporter,
    acknowledgeAlert,
    importSubmission,
    rejectSubmission
  } = useReporters()
  const [tab, setTab] = useState<'submissions' | 'reporters' | 'alerts'>('reporters')
  const [copied, setCopied] = useState(false)
  const close = useCallback(() => useUi.getState().setReportersOpen(false), [])

  useEffect(() => {
    void ensureLink().then(() => refreshOverview())
  }, [ensureLink, refreshOverview])

  const shareUrl =
    buildReporterShareUrl(linkToken, publicUrl, lanIp, port) ||
    'Backend server offline — start server to generate link'

  const copyTextSafe = async (value: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = value
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.focus()
        ta.select()
        const ok = document.execCommand('copy')
        ta.remove()
        return ok
      } catch {
        return false
      }
    }
  }

  const copyLink = async () => {
    let url = shareUrl
    if (!linkToken) {
      const fresh = await ensureLink()
      if (fresh) url = fresh
    }
    if (!url.startsWith('http')) {
      toast('Backend server offline — start server first')
      return
    }
    const ok = await copyTextSafe(url)
    if (ok) {
      setCopied(true)
      toast('Copied! Reporter link copied')
      setTimeout(() => setCopied(false), 2200)
    }
  }

  const pendingSubCount = submissions.filter((s) => s.status === 'pending').length
  const pendingRepCount = reporters.filter((r) => r.status === 'pending').length
  const unreadAlertsCount = alerts.filter((a) => !a.seen).length

  return (
    <Modal title="Field Reporters & Security Portal" onClose={close}>
      <div className="rep-link-box">
        <span className="rep-link-url" title={shareUrl}>
          {shareUrl}
        </span>
        <button type="button" className="btn primary" onClick={() => void copyLink()}>
          {copied ? '✓ Copied!' : 'Copy Link'}
        </button>
        {shareUrl.startsWith('http') && (
          <button
            type="button"
            className="btn border"
            onClick={() => window.open(shareUrl, '_blank', 'noopener,noreferrer')}
            title="Open Reporter Portal"
          >
            Open ↗
          </button>
        )}
        <button
          type="button"
          className="btn border"
          onClick={async () => {
            await regenerateLink()
            toast('New reporter link generated!')
          }}
          title="Disable old link and create a fresh link"
        >
          🔄 New
        </button>
        <button type="button" className="btn border" onClick={() => void refreshOverview()} title="Refresh">
          ↻
        </button>
      </div>

      <div className="rep-tabs">
        <button
          type="button"
          className={`rep-tab${tab === 'reporters' ? ' on' : ''}`}
          onClick={() => setTab('reporters')}
        >
          Reporters {pendingRepCount > 0 ? `(${pendingRepCount} pending)` : `(${reporters.length})`}
        </button>
        <button
          type="button"
          className={`rep-tab${tab === 'submissions' ? ' on' : ''}`}
          onClick={() => setTab('submissions')}
        >
          Incoming News {pendingSubCount > 0 ? `(${pendingSubCount})` : ''}
        </button>
        <button
          type="button"
          className={`rep-tab${tab === 'alerts' ? ' on' : ''}`}
          onClick={() => setTab('alerts')}
        >
          Security Alerts {unreadAlertsCount > 0 ? `(${unreadAlertsCount})` : ''}
        </button>
      </div>

      <div className="rep-list">
        {tab === 'reporters' &&
          (reporters.length === 0 ? (
            <div className="rep-empty">
              No reporters registered yet. Share the link above — reporters must register with a live selfie before they
              can submit news.
            </div>
          ) : (
            reporters.map((r) => (
              <div key={r.id} className="rep-card">
                {r.selfieData && <img src={r.selfieData} alt={r.name} className="rep-selfie" />}
                <div className="rep-info">
                  <b>{r.name}</b>
                  <small>
                    {r.phone} {r.area ? `· ${r.area}` : ''} {r.email ? `· ${r.email}` : ''}
                  </small>
                  <small title={r.deviceInfo}>Device: {r.deviceId.slice(0, 14)}…</small>
                  <span className={`rep-status ${r.status}`}>{r.status.toUpperCase()}</span>
                </div>
                <div className="rep-actions">
                  {r.status !== 'approved' && (
                    <button
                      type="button"
                      className="rep-btn-ok"
                      onClick={() => {
                        void decideReporter(r.id, 'approved')
                        toast(`Approved ${r.name}`)
                      }}
                    >
                      Accept
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button
                      type="button"
                      className="rep-btn-no"
                      onClick={() => {
                        void decideReporter(r.id, 'rejected')
                        toast(`Rejected ${r.name}`)
                      }}
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))
          ))}

        {tab === 'submissions' &&
          (submissions.filter((s) => s.status === 'pending').length === 0 ? (
            <div className="rep-empty">No pending incoming news from approved reporters.</div>
          ) : (
            submissions
              .filter((s) => s.status === 'pending')
              .map((sub) => (
                <div key={sub.id} className="rep-card">
                  <div className="rep-info">
                    <b>{sub.title || 'Untitled Story'}</b>
                    <small>
                      By {sub.reporterName} {sub.reporterArea ? `(${sub.reporterArea})` : ''}
                    </small>
                    <small>{sub.body.slice(0, 140)}…</small>
                    {sub.images.length > 0 && (
                      <div className="rep-sub-imgs">
                        {sub.images.map((img, i) => (
                          <img key={i} src={img} alt="" />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="rep-actions">
                    <button
                      type="button"
                      className="rep-btn-ok"
                      onClick={async () => {
                        const n = await importSubmission(sub)
                        toast(`Added as News ${n}`)
                      }}
                    >
                      + Add to Desk
                    </button>
                    <button
                      type="button"
                      className="rep-btn-no"
                      onClick={() => {
                        void rejectSubmission(sub.id)
                        toast('Submission rejected')
                      }}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
          ))}

        {tab === 'alerts' &&
          (alerts.length === 0 ? (
            <div className="rep-empty">No security alerts. All reporter links are operating on verified devices.</div>
          ) : (
            alerts.map((a) => (
              <div key={a.id} className="rep-alert">
                <div>
                  <b>⚠️ {a.message}</b>
                  <div style={{ fontSize: 11, marginTop: 2 }}>
                    {a.reporterName ? `${a.reporterName} (${a.reporterPhone}) · ` : ''}
                    {new Date(a.createdAt).toLocaleString()}
                  </div>
                </div>
                {!a.seen && (
                  <button type="button" className="rep-btn-no" onClick={() => void acknowledgeAlert(a.id)}>
                    Dismiss
                  </button>
                )}
              </div>
            ))
          ))}
      </div>
    </Modal>
  )
}
