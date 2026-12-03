import { withLocalization } from '../i18n/withLocalization.jsx'
import { Link } from 'react-router-dom'

// Carte statistique .glass pour l'Accueil (Module 5, section 9.4 : grands chiffres blancs tabular-nums)
// Props : icon (classe bootstrap-icons), value (nombre ou pourcentage), label (libellé),
// subtitle (facultatif), to (route optionnelle rendant la carte cliquable), state (état router optionnel),
// progress (pourcentage 0-100 optionnel pour afficher une micro-jauge).
function StatCard({ icon, value, label, subtitle, to, state, progress }) {
  const hasProgress = typeof progress === 'number' && Number.isFinite(progress)
  const clampedProgress = hasProgress ? Math.min(100, Math.max(0, Math.round(progress))) : 0

  const innerContent = (
    <>
      <div className="d-flex justify-content-between align-items-center gap-2">
        <span className="text-muted-skillup small fw-semibold">{label}</span>
        <div className="d-inline-flex align-items-center gap-2 flex-shrink-0">
          {to && (
            <i className="bi bi-arrow-up-right stat-card-arrow" aria-hidden="true"></i>
          )}
          <span className="stat-icon-badge" aria-hidden="true">
            <i className={`bi ${icon}`}></i>
          </span>
        </div>
      </div>
      <div>
        <div className="stat-value tabular-nums mb-2">{value}</div>
        {hasProgress && (
          <div className="stat-mini-meter mb-2" aria-hidden="true">
            <div
              className="stat-mini-meter-fill"
              style={{ width: `${clampedProgress}%` }}
            ></div>
          </div>
        )}
        <div className="d-flex align-items-center gap-2">
          {!hasProgress && <span className="stat-accent-bar" aria-hidden="true"></span>}
          {subtitle && (
            <span className="text-subtle-skillup tabular-nums text-truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>
    </>
  )

  if (to) {
    const accessibleLabel = `${label} : ${value}${subtitle ? ` (${subtitle})` : ''}`
    return (
      <Link
        to={to}
        state={state}
        className="glass glass-interactive stat-card stat-card-link"
        aria-label={accessibleLabel}
      >
        {innerContent}
      </Link>
    )
  }

  return <div className="glass stat-card">{innerContent}</div>
}

const LocalizedStatCard = withLocalization(StatCard)

export default LocalizedStatCard

