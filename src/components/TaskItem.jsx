import { withLocalization } from '../i18n/withLocalization.jsx'
import { formatDate, formatRelativeDays, getDaysUntil } from '../utils/helpers.js'
import { TASK_STATUS } from '../utils/constants.js'

// Élément individuel de la liste des tâches (Module 3, section 9.4) :
// case à cocher, titre (barré si terminée), description, date JJ/MM/AAAA, badge statut/urgence, corbeille.
// Props : task (objet tâche), onToggleStatus (callback id), onDelete (callback id), checkboxRef (ref facultative)
function TaskItem({ task, onToggleStatus, onDelete, checkboxRef }) {
  const isTerminee = task.status === TASK_STATUS.TERMINEE
  const formattedDueDate = formatDate(task.dueDate)
  const daysUntil = !isTerminee ? getDaysUntil(task.dueDate) : null
  const relativeLabel = daysUntil !== null ? formatRelativeDays(daysUntil) : ''
  const isOverdue = !isTerminee && daysUntil !== null && daysUntil < 0
  const isUpcomingSoon = !isTerminee && daysUntil !== null && daysUntil >= 0 && daysUntil <= 3

  return (
    <div className="glass-inner task-row-item">
      <div className="d-flex align-items-start gap-3">
        {/* Case à cocher pour basculer le statut En cours <-> Terminée */}
        <label className="task-check-wrap">
          <input
            ref={checkboxRef}
            type="checkbox"
            className="task-checkbox"
            checked={isTerminee}
            onChange={() => onToggleStatus(task.id)}
            aria-label={
              isTerminee
                ? `Marquer "${task.title}" comme en cours`
                : `Marquer "${task.title}" comme terminée`
            }
          />
        </label>

        {/* Contenu de la tâche */}
        <div className="flex-grow-1 min-w-0">
          <h3
            className={`task-row-title h6 fw-bold mb-1 ${
              isTerminee ? 'text-decoration-line-through text-muted-skillup' : ''
            }`}
            translate="no"
          >
            {task.title}
          </h3>

          {task.description && (
            <p className="text-muted-skillup small mb-2 task-row-desc" translate="no">
              {task.description}
            </p>
          )}

          <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
            {formattedDueDate && (
              <span className="text-subtle-skillup tabular-nums d-inline-flex align-items-center gap-1">
                <i className="bi bi-calendar3" aria-hidden="true"></i>
                <span>{formattedDueDate}</span>
              </span>
            )}

            {isTerminee ? (
              <span className="badge-terminee">
                <i className="bi bi-check2" aria-hidden="true"></i>
                <span>Terminée</span>
              </span>
            ) : isOverdue ? (
              <span className="badge-en-retard tabular-nums">
                <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
                <span>{relativeLabel}</span>
              </span>
            ) : isUpcomingSoon ? (
              <span className="badge-en-cours tabular-nums">
                <span className="status-dot-amber" aria-hidden="true"></span>
                <span>{relativeLabel ? `En cours · ${relativeLabel}` : 'En cours'}</span>
              </span>
            ) : (
              <span className="badge-en-cours">
                <span className="status-dot-amber" aria-hidden="true"></span>
                <span>En cours</span>
              </span>
            )}
          </div>
        </div>

        {/* Bouton corbeille */}
        <button
          type="button"
          className="btn-trash flex-shrink-0"
          onClick={() => onDelete(task.id)}
          aria-label={`Supprimer la tâche ${task.title}`}
          title="Supprimer la tâche"
        >
          <i className="bi bi-trash" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  )
}

const LocalizedTaskItem = withLocalization(TaskItem)

export default LocalizedTaskItem

