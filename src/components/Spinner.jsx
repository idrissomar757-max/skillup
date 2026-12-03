import { withLocalization } from '../i18n/withLocalization.jsx'
// Indicateur de chargement (role="status" pour les lecteurs d'écran)
// Props facultatives : message, subtitle, variant ('spinner' | 'dots')
function Spinner({ message, subtitle, variant = 'spinner' }) {
  if (variant === 'dots') {
    return (
      <div
        className="glass text-center py-5 px-4 d-flex flex-column align-items-center gap-3"
        role="status"
      >
        <div className="thinking-dots" aria-hidden="true">
          <span className="thinking-dot"></span>
          <span className="thinking-dot"></span>
          <span className="thinking-dot"></span>
        </div>
        <span className="visually-hidden">Chargement…</span>
        {message && <div className="fw-bold">{message}</div>}
        {subtitle && <p className="text-muted-skillup small mb-0">{subtitle}</p>}
      </div>
    )
  }

  return (
    <div className="text-center py-5" role="status">
      <div className="spinner-border spinner-skillup" aria-hidden="true"></div>
      <span className="visually-hidden">Chargement…</span>
      {message && <p className="mt-3 mb-0 text-muted-skillup">{message}</p>}
    </div>
  )
}

const LocalizedSpinner = withLocalization(Spinner)

export default LocalizedSpinner

