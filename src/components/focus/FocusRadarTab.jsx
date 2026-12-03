// Onglet 2 du cockpit Focus : radar des compétences et parcours guidé
import { withLocalization } from '../../i18n/withLocalization.jsx'
import { Link } from 'react-router-dom'
import CompetencyRadarChart from './CompetencyRadarChart.jsx'

function FocusRadarTab({
  radarAxes,
  selectedAxis,
  setSelectedRadarKey,
}) {
  return (
    <div
      className="d-flex flex-column gap-3"
      role="tabpanel"
      aria-label="Radar des compétences et parcours guidé"
    >
      <div
        className="home-radar-axis-pills"
        role="group"
        aria-label="Sélectionner un axe de compétence"
      >
        {radarAxes.map((axisItem) => {
          const isSelected = axisItem.key === selectedAxis.key
          return (
            <button
              key={axisItem.key}
              type="button"
              className={`home-radar-axis-pill tabular-nums ${isSelected ? 'is-active' : ''}`}
              onClick={() => setSelectedRadarKey(axisItem.key)}
              aria-pressed={isSelected}
            >
              {axisItem.shortLabel} · {axisItem.score}
            </button>
          )
        })}
      </div>

      <div className="home-radar-layout">
        <CompetencyRadarChart
          axes={radarAxes}
          selectedKey={selectedAxis.key}
          onSelectAxis={setSelectedRadarKey}
        />

        <div className="home-radar-detail d-flex flex-column gap-3">
          <div>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
              <h3 className="h6 fw-bold mb-0">
                <Link
                  to={selectedAxis.courseTo}
                  state={{ fromHome: true, returnSection: 'home-section-focus' }}
                  className="link-accent text-decoration-none"
                >
                  {selectedAxis.label}
                </Link>
              </h3>
              <span className="badge-categorie">{selectedAxis.levelLabel}</span>
            </div>
            <div className="d-flex align-items-baseline justify-content-between gap-2 mb-2">
              <span className="text-subtle-skillup small">Indice de maîtrise</span>
              <span className="fw-bold tabular-nums text-accent">
                {selectedAxis.score} / 100
              </span>
            </div>
            <div
              className="home-radar-meter"
              role="progressbar"
              aria-label={`Maîtrise ${selectedAxis.label} : ${selectedAxis.score} sur 100`}
              aria-valuenow={selectedAxis.score}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="home-radar-meter-fill"
                style={{ width: `${selectedAxis.score}%` }}
              ></div>
            </div>
          </div>

          <div className="text-muted-skillup small tabular-nums">
            <strong className="text-white">{selectedAxis.favoritesCount}</strong> favori
            {selectedAxis.favoritesCount > 1 ? 's' : ''} ·{' '}
            <strong className="text-white">{selectedAxis.tasksCount}</strong> tâche
            {selectedAxis.tasksCount > 1 ? 's' : ''} ·{' '}
            <strong className="text-white">{selectedAxis.focusMinutes}</strong> min Focus
          </div>

          <div className="d-flex flex-wrap gap-2">
            <Link
              to={selectedAxis.courseTo}
              state={{ fromHome: true, returnSection: 'home-section-focus' }}
              className="btn-skillup btn-sm-pill"
            >
              <i className="bi bi-journal-richtext" aria-hidden="true"></i>
              <span>Ouvrir le cours complet</span>
            </Link>
            <Link
              to={`/ressources?subject=${encodeURIComponent(selectedAxis.domainQuery)}`}
              className="btn-glass btn-sm-pill"
            >
              <i className="bi bi-book-half" aria-hidden="true"></i>
              <span>Explorer les livres</span>
            </Link>
            <Link
              to="/assistant"
              state={{ initialPrompt: selectedAxis.recommendedPrompt }}
              className="btn-glass btn-sm-pill"
            >
              <i className="bi bi-stars" aria-hidden="true"></i>
              <span>Réviser avec l&apos;IA</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

const LocalizedFocusRadarTab = withLocalization(FocusRadarTab)

export default LocalizedFocusRadarTab
