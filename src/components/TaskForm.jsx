import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useRef, useState } from 'react'
import { TASK_DESCRIPTION_MAX, TASK_STATUS, TASK_TITLE_MAX } from '../utils/constants.js'
import { getDaysUntil, isValidIsoDate } from '../utils/helpers.js'

// Date du jour au format AAAA-MM-JJ (heure locale) : borne minimale du champ Échéance
function getTodayIso() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// Formulaire contrôlé d'ajout d'une tâche de révision (Module 3, charte section 9.4)
// Props : onAddTask (callback recevant la nouvelle tâche créée),
// initialTitle / initialDescription (pré-remplissage depuis « Planifier une révision »)
function TaskForm({ onAddTask, initialTitle = '', initialDescription = '' }) {
  const [title, setTitle] = useState(initialTitle)
  const [description, setDescription] = useState(initialDescription)
  const [dueDate, setDueDate] = useState('')
  const [errors, setErrors] = useState({})
  const titleInputRef = useRef(null)
  const dueDateInputRef = useRef(null)

  // Formulaire pré-rempli : il ne reste qu'à choisir l'échéance, on y place donc le focus
  useEffect(() => {
    if (initialTitle) {
      dueDateInputRef.current?.focus()
    }
  }, [initialTitle])

  function handleOpenDatePicker() {
    const input = dueDateInputRef.current
    if (!input) {
      return
    }
    input.focus()
    try {
      if (typeof input.showPicker === 'function') {
        input.showPicker()
      }
    } catch {
      // Navigateur sans support de showPicker
    }
  }

  function handleSubmit(e) {
    e.preventDefault()

    const newErrors = {}
    if (!title.trim()) {
      newErrors.title = 'Le titre est obligatoire.'
    }
    if (dueDateInputRef.current?.validity?.badInput) {
      newErrors.dueDate = "La date saisie n'est pas valide."
    } else if (!dueDate) {
      newErrors.dueDate = "L'échéance est obligatoire."
    } else if (!isValidIsoDate(dueDate)) {
      newErrors.dueDate = 'Utilise une date valide (année sur 4 chiffres).'
    } else if (getDaysUntil(dueDate) < 0) {
      // Une révision se planifie : une échéance déjà passée créerait une tâche « En retard » d'office
      newErrors.dueDate = "L'échéance ne peut pas être dans le passé."
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      if (newErrors.title) {
        titleInputRef.current?.focus()
      } else {
        dueDateInputRef.current?.focus()
      }
      return
    }

    // Création de la tâche avec identifiant unique Date.now().toString()
    onAddTask({
      id: Date.now().toString(),
      // slice : un titre pré-rempli (« Planifier une révision ») ne dépasse pas non plus la limite
      title: title.trim().slice(0, TASK_TITLE_MAX),
      description: description.trim().slice(0, TASK_DESCRIPTION_MAX),
      dueDate,
      status: TASK_STATUS.EN_COURS,
    })

    // Réinitialisation du formulaire et des erreurs après succès
    setTitle('')
    setDescription('')
    setDueDate('')
    setErrors({})
  }

  return (
    <div className="glass p-4">
      <h2 className="h5 fw-bold mb-3">Nouvelle tâche</h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="task-title" className="skillup-label">
            Titre <span className="text-accent" aria-hidden="true">*</span>
          </label>
          <input
            ref={titleInputRef}
            id="task-title"
            type="text"
            className={`form-control skillup-input ${errors.title ? 'is-invalid' : ''}`}
            placeholder="Ex. Réviser les hooks React"
            maxLength={TASK_TITLE_MAX}
            value={title}
            aria-required="true"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'task-title-error task-title-count' : 'task-title-count'}
            onChange={(e) => {
              setTitle(e.target.value)
              if (errors.title) {
                setErrors((prev) => ({ ...prev, title: null }))
              }
            }}
          />
          {errors.title && (
            <div
              id="task-title-error"
              className="invalid-feedback skillup-field-error d-flex"
              role="alert"
            >
              <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
              <span>{errors.title}</span>
            </div>
          )}
          <div id="task-title-count" className="text-subtle-skillup small text-end tabular-nums mt-1">
            {title.length}/{TASK_TITLE_MAX}
          </div>
        </div>

        <div className="mb-3">
          <label htmlFor="task-description" className="skillup-label">
            Description <span className="text-subtle-skillup fw-normal">(facultative)</span>
          </label>
          <textarea
            id="task-description"
            rows="3"
            className="form-control skillup-input"
            placeholder="Chapitres, exercices ou points à revoir…"
            maxLength={TASK_DESCRIPTION_MAX}
            aria-describedby="task-description-count"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          ></textarea>
          <div id="task-description-count" className="text-subtle-skillup small text-end tabular-nums mt-1">
            {description.length}/{TASK_DESCRIPTION_MAX}
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="task-due-date" className="skillup-label">
            Échéance <span className="text-accent" aria-hidden="true">*</span>
          </label>
          <div className="skillup-date-wrap">
            <input
              ref={dueDateInputRef}
              id="task-due-date"
              type="date"
              min={getTodayIso()}
              max="9999-12-31"
              className={`form-control skillup-input skillup-date-input tabular-nums ${errors.dueDate ? 'is-invalid' : ''}`}
              value={dueDate}
              aria-required="true"
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={errors.dueDate ? 'task-due-date-error' : undefined}
              onChange={(e) => {
                setDueDate(e.target.value)
                if (errors.dueDate) {
                  setErrors((prev) => ({ ...prev, dueDate: null }))
                }
              }}
            />
            <button
              type="button"
              className="skillup-date-picker-btn"
              aria-label="Ouvrir le sélecteur de date"
              title="Choisir une date"
              tabIndex={-1}
              onClick={handleOpenDatePicker}
            >
              <i className="bi bi-calendar3" aria-hidden="true"></i>
            </button>
          </div>
          {errors.dueDate && (
            <div
              id="task-due-date-error"
              className="invalid-feedback skillup-field-error d-flex"
              role="alert"
            >
              <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
              <span>{errors.dueDate}</span>
            </div>
          )}
        </div>

        <button type="submit" className="btn-skillup w-100">
          <i className="bi bi-plus-lg" aria-hidden="true"></i>
          <span>Ajouter la tâche</span>
        </button>

        <p className="text-subtle-skillup mt-3 mb-0">
          Les champs * sont obligatoires. Tes tâches sont enregistrées sur cet appareil.
        </p>
      </form>
    </div>
  )
}

const LocalizedTaskForm = withLocalization(TaskForm)

export default LocalizedTaskForm

