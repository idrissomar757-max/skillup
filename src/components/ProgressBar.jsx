import { withLocalization } from '../i18n/withLocalization.jsx'
// Barre de progression des tâches (Module 3, Option A, section 9.2 accent orange)
// Props : terminees, total, pourcentage
function ProgressBar({ terminees, total, pourcentage }) {
  // Accord selon le total (« 0 / 1 tâche terminée », « 1 / 3 tâches terminées »).
  // Libellé isolé dans un <span> : il correspond alors exactement à une entrée des dictionnaires EN / AR.
  const taskLabel = total > 1 ? 'tâches terminées' : 'tâche terminée'
  return (
    <div className="glass p-4 mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-3">
        <div className="d-inline-flex align-items-center gap-2">
          <span
            className="legend-dot"
            style={{ backgroundColor: 'var(--accent-500)' }}
            aria-hidden="true"
          ></span>
          <span className="fw-bold">Progression des révisions</span>
        </div>
        <span className="h3 fw-bold mb-0 tabular-nums">{pourcentage} %</span>
      </div>
      <div
        className="progress skillup-progress mb-2"
        role="progressbar"
        aria-label="Progression des tâches de révision"
        aria-valuenow={pourcentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${terminees} sur ${total} ${taskLabel} (${pourcentage} %)`}
      >
        <div
          className="progress-bar skillup-progress-bar"
          style={{ width: `${pourcentage}%` }}
        ></div>
      </div>
      <div className="text-muted-skillup small tabular-nums">
        {terminees} / {total} <span>{taskLabel}</span> ({pourcentage} %)
      </div>
    </div>
  )
}

const LocalizedProgressBar = withLocalization(ProgressBar)

export default LocalizedProgressBar

