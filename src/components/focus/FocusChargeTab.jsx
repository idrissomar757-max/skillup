// Onglet 1 du cockpit Focus : charge de travail et activité Focus sur 7 jours
import { withLocalization } from '../../i18n/withLocalization.jsx'
import { Link } from 'react-router-dom'
import { TASK_STATUS } from '../../utils/constants.js'
import WeeklySquircleBarChart from './WeeklySquircleBarChart.jsx'
import FocusDotGridAreaChart from './FocusDotGridAreaChart.jsx'

function FocusChargeTab({
  chargeView,
  favoriteDomains,
  inspectedFocusDay,
  inspectedTaskDay,
  onToggleStatus,
  safeFocusDayIdx,
  safeTaskDayIdx,
  setChargeView,
  setSelectedFocusDayIdx,
  setSelectedTaskDayIdx,
  weeklyFocusSeries,
  weeklyFocusTotalMin,
  weeklyTaskLoad,
}) {
  return (
    <div className="d-flex flex-column gap-3" role="tabpanel" aria-label="Charge 7 jours">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="bklit-subtabs" role="group" aria-label="Sous-vues analytiques">
          <button
            type="button"
            className={`bklit-subtab-btn ${chargeView === 'tasks' ? 'is-active' : ''}`}
            onClick={() => setChargeView('tasks')}
            aria-pressed={chargeView === 'tasks'}
          >
            Échéances 7j
          </button>
          <button
            type="button"
            className={`bklit-subtab-btn ${chargeView === 'focus' ? 'is-active' : ''}`}
            onClick={() => setChargeView('focus')}
            aria-pressed={chargeView === 'focus'}
          >
            Activité Focus 7j
          </button>
        </div>

        {weeklyTaskLoad.overdueCount > 0 && (
          <Link
            to="/revisions"
            state={{ filter: TASK_STATUS.EN_COURS, horizon: 'en_retard' }}
            className="badge-en-retard text-decoration-none tabular-nums"
          >
            <i className="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
            <span>
              {weeklyTaskLoad.overdueCount} en retard
            </span>
          </Link>
        )}
      </div>

      {chargeView === 'tasks' ? (
        <>
          <div className="bklit-chart-card">
            <WeeklySquircleBarChart
              days={weeklyTaskLoad.days}
              activeIndex={safeTaskDayIdx}
              onSelectDay={setSelectedTaskDayIdx}
            />
          </div>

          {inspectedTaskDay && (
            <div className="bklit-inspector">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="fw-bold small text-capitalize">
                    {inspectedTaskDay.fullLabel}
                  </span>
                  {inspectedTaskDay.isToday && (
                    <span className="badge-categorie">Aujourd&apos;hui</span>
                  )}
                  <span className="text-subtle-skillup small tabular-nums">
                    {inspectedTaskDay.enCours} en cours · {inspectedTaskDay.terminees}{' '}
                    terminée{inspectedTaskDay.terminees > 1 ? 's' : ''}
                  </span>
                </div>
                <Link to="/revisions" className="link-accent small">
                  <span>Gérer dans Révisions</span>
                  <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
                </Link>
              </div>

              {inspectedTaskDay.tasks.length === 0 ? (
                <div className="text-muted-skillup small">
                  Aucune échéance planifiée ce jour — créneau idéal pour une session Deep
                  Work ou un Flash-Quiz.
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {inspectedTaskDay.tasks.slice(0, 3).map((taskItem) => {
                    const isDone = taskItem.status === TASK_STATUS.TERMINEE
                    return (
                      <div key={taskItem.id} className="bklit-inspector-task">
                        <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
                          {typeof onToggleStatus === 'function' && (
                            <label className="task-check-wrap flex-shrink-0">
                              <input
                                type="checkbox"
                                className="task-checkbox"
                                checked={isDone}
                                onChange={() => onToggleStatus(taskItem.id)}
                                aria-label={
                                  isDone
                                    ? `Remettre « ${taskItem.title} » en cours`
                                    : `Marquer « ${taskItem.title} » comme terminée`
                                }
                              />
                            </label>
                          )}
                          <span
                            className={`small fw-semibold text-truncate ${isDone ? 'text-decoration-line-through text-muted-skillup' : ''}`}
                            title={taskItem.title}
                          >
                            {taskItem.title}
                          </span>
                        </div>
                        <span
                          className={`${isDone ? 'badge-terminee' : 'badge-en-cours'} flex-shrink-0`}
                        >
                          {isDone ? 'Terminée' : 'En cours'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="bklit-chart-card">
            <FocusDotGridAreaChart
              series={weeklyFocusSeries}
              activeIndex={safeFocusDayIdx}
              onSelectDay={setSelectedFocusDayIdx}
            />
          </div>

          {inspectedFocusDay && (
            <div className="bklit-inspector">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="fw-bold small text-capitalize">
                      {inspectedFocusDay.fullLabel}
                    </span>
                    {inspectedFocusDay.isToday && (
                      <span className="badge-categorie">Aujourd&apos;hui</span>
                    )}
                  </div>
                  <div className="text-muted-skillup small tabular-nums mt-1">
                    <strong className="text-white">{inspectedFocusDay.minutes} min</strong>{' '}
                    enregistrées · {inspectedFocusDay.sessionsCount} session
                    {inspectedFocusDay.sessionsCount > 1 ? 's' : ''}
                  </div>
                </div>
                <div className="text-end tabular-nums">
                  <div className="small fw-bold text-accent">
                    {weeklyFocusTotalMin} min / 7j
                  </div>
                  <div className="text-subtle-skillup small">Cumul glissant</div>
                </div>
              </div>
            </div>
          )}

          {/* Couverture des domaines favoris (top 4 barres proportionnelles cliquables) */}
          <div className="home-domain-bar-card">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <span className="eyebrow">Couverture de tes domaines favoris</span>
              <Link to="/favoris" className="link-accent small">
                <span>Voir favoris</span>
                <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
              </Link>
            </div>

            {favoriteDomains.length === 0 ? (
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span className="text-muted-skillup small">
                  Ajoute des ouvrages en favoris pour visualiser tes domaines forts.
                </span>
                <Link to="/ressources" className="btn-glass btn-sm-pill">
                  <span>Parcourir le catalogue</span>
                </Link>
              </div>
            ) : (
              <div className="home-domain-bar-grid">
                {favoriteDomains.map((domainItem) => (
                  <Link
                    key={domainItem.key}
                    to={domainItem.courseTo || domainItem.to}
                    state={{ fromHome: true, returnSection: 'home-section-focus' }}
                    className="home-domain-bar-link"
                    aria-label={`Ouvrir le cours ${domainItem.label} : ${domainItem.count} favori${domainItem.count > 1 ? 's' : ''} (${domainItem.percentage} %)`}
                  >
                    <div className="d-flex align-items-center justify-content-between gap-2 small">
                      <span className="fw-semibold text-truncate">{domainItem.label}</span>
                      <span className="text-subtle-skillup tabular-nums flex-shrink-0">
                        {domainItem.count} · {domainItem.percentage} %
                      </span>
                    </div>
                    <div className="home-domain-bar-track" aria-hidden="true">
                      <div
                        className="home-domain-bar-fill"
                        style={{ width: `${Math.max(8, domainItem.percentage)}%` }}
                      ></div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

const LocalizedFocusChargeTab = withLocalization(FocusChargeTab)

export default LocalizedFocusChargeTab
