import { withLocalization } from '../i18n/withLocalization.jsx'
import { useState } from 'react'
import { formatDate, formatRelativeDays, getDaysUntil, isValidIsoDate } from '../utils/helpers.js'
import { TASK_DESCRIPTION_MAX, TASK_STATUS, TASK_TITLE_MAX } from '../utils/constants.js'

// Élément individuel de la liste des tâches (Module 3, section 9.4) :
// case à cocher, titre (barré si terminée), description, date JJ/MM/AAAA, badge statut/urgence, corbeille.
// Props : task (objet tâche), onToggleStatus (callback id), onDelete (callback id),
// onUpdate (callback id + changements, facultatif), checkboxRef (ref facultative)
function TaskItem({ task, onToggleStatus, onDelete, onUpdate, checkboxRef }) {
  // Mode édition : brouillon des champs modifiables et erreurs de validation
  const [draft, setDraft] = useState(null)
  const [errors, setErrors] = useState({})
  const isEditing = draft !== null

  function handleStartEdit() {
    setDraft({
      title: task.title,
      description: task.description || '',
      dueDate: task.dueDate || '',
    })
    setErrors({})
  }

  function handleCancelEdit() {
    setDraft(null)
    setErrors({})
  }

  // Mêmes règles que le formulaire d'ajout : titre et échéance obligatoires
  function handleSaveEdit(e) {
    e.preventDefault()
    const newErrors = {}
    if (!draft.title.trim()) {
      newErrors.title = 'Le titre est obligatoire.'
    }
    if (!draft.dueDate) {
      newErrors.dueDate = "L'échéance est obligatoire."
    } else if (!isValidIsoDate(draft.dueDate)) {
      newErrors.dueDate = 'Utilise une date valide (année sur 4 chiffres).'
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    onUpdate(task.id, {
      title: draft.title.trim().slice(0, TASK_TITLE_MAX),
      description: draft.description.trim().slice(0, TASK_DESCRIPTION_MAX),
      dueDate: draft.dueDate,
    })
    setDraft(null)
    setErrors({})
  }

  if (isEditing) {
    const titleId = `task-edit-title-${task.id}`
    const descriptionId = `task-edit-description-${task.id}`
    const dueDateId = `task-edit-date-${task.id}`
    return (
      <form className="glass-inner task-row-item task-edit-form" onSubmit={handleSaveEdit} noValidate>
        <div className="mb-2">
          <label htmlFor={titleId} className="form-label small fw-semibold">
            Titre
          </label>
          <input
            id={titleId}
            type="text"
            className={`form-control ${errors.title ? 'is-invalid' : ''}`}
            maxLength={TASK_TITLE_MAX}
            value={draft.title}
            onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
            autoFocus
          />
          {errors.title && <div className="invalid-feedback">{errors.title}</div>}
        </div>
        <div className="mb-2">
          <label htmlFor={descriptionId} className="form-label small fw-semibold">
            Description
          </label>
          <textarea
            id={descriptionId}
            className="form-control"
            rows={2}
            maxLength={TASK_DESCRIPTION_MAX}
            value={draft.description}
            onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
          ></textarea>
        </div>
        <div className="mb-3">
          <label htmlFor={dueDateId} className="form-label small fw-semibold">
            Échéance
          </label>
          <input
            id={dueDateId}
            type="date"
            className={`form-control ${errors.dueDate ? 'is-invalid' : ''}`}
            value={draft.dueDate}
            onChange={(e) => setDraft((prev) => ({ ...prev, dueDate: e.target.value }))}
          />
          {errors.dueDate && <div className="invalid-feedback">{errors.dueDate}</div>}
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button type="submit" className="btn-skillup">
            <i className="bi bi-check2" aria-hidden="true"></i>
            <span>Enregistrer</span>
          </button>
          <button type="button" className="btn-glass" onClick={handleCancelEdit}>
            <span>Annuler</span>
          </button>
        </div>
      </form>
    )
  }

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

        {/* Bouton modifier (si la page le permet) */}
        {typeof onUpdate === 'function' && (
          <button
            type="button"
            className="btn-trash btn-task-edit flex-shrink-0"
            onClick={handleStartEdit}
            aria-label={`Modifier la tâche ${task.title}`}
            title="Modifier la tâche"
          >
            <i className="bi bi-pencil" aria-hidden="true"></i>
          </button>
        )}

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

