import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import TaskForm from '../components/TaskForm.jsx'
import TaskItem from '../components/TaskItem.jsx'
import TaskFilter from '../components/TaskFilter.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { getProgress, matchesTaskHorizon, sortTasksByDueDate } from '../utils/helpers.js'
import { TASK_STATUS } from '../utils/constants.js'

// Libellés affichés dans la puce d'horizon active (liens profonds depuis l'Accueil)
const HORIZON_LABELS = {
  en_retard: 'En retard',
  cette_semaine: 'Cette semaine',
  plus_tard: 'Plus tard',
}

function parseValidFilter(value) {
  if (
    value === 'toutes' ||
    value === TASK_STATUS.EN_COURS ||
    value === TASK_STATUS.TERMINEE
  ) {
    return value
  }
  return null
}

function parseValidHorizon(value) {
  if (value === 'en_retard' || value === 'cette_semaine' || value === 'plus_tard') {
    return value
  }
  return null
}

// Page de gestion des tâches de révision (Module 3, layout responsive section 9.5)
// Props : taches, onAddTask, onToggleStatus, onDeleteTask
function Revisions({ taches = [], onAddTask, onToggleStatus, onDeleteTask }) {
  const location = useLocation()
  const navigate = useNavigate()

  const incomingFilter = parseValidFilter(location.state?.filter)
  const incomingHorizon = parseValidHorizon(location.state?.horizon)
  const resolvedIncomingFilter =
    incomingFilter || (incomingHorizon ? TASK_STATUS.EN_COURS : null)
  const resolvedIncomingHorizon =
    resolvedIncomingFilter === TASK_STATUS.EN_COURS ? incomingHorizon : null

  // Filtre d'affichage (toutes | en_cours | terminee) + horizon facultatif issu de l'Accueil
  const [viewState, setViewState] = useState(() => ({
    navKey: location.key,
    filter: resolvedIncomingFilter || 'toutes',
    horizon: resolvedIncomingHorizon,
  }))
  const [announcement, setAnnouncement] = useState('')

  const checkboxRefs = useRef(new Map())
  const pendingFocusIdRef = useRef(null)
  const listSectionRef = useRef(null)

  // Resynchronisation lors d'une nouvelle navigation avec state (pattern React 19 sans setState dans useEffect)
  if (
    viewState.navKey !== location.key &&
    (incomingFilter !== null || incomingHorizon !== null)
  ) {
    setViewState({
      navKey: location.key,
      filter: resolvedIncomingFilter || 'toutes',
      horizon: resolvedIncomingHorizon,
    })
  }

  // Consomme location.state pour qu'un F5 ne réapplique pas un ancien filtre
  useEffect(() => {
    if (location.state?.filter || location.state?.horizon) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const { filter, horizon } = viewState
  const activeHorizon = filter === TASK_STATUS.EN_COURS ? horizon : null

  // Calcul immuable de la liste filtrée et triée par échéance croissante sans muter l'état
  const filteredTaches = sortTasksByDueDate(
    taches.filter((t) => {
      if (filter === TASK_STATUS.EN_COURS) {
        if (t.status !== TASK_STATUS.EN_COURS) {
          return false
        }
        return activeHorizon ? matchesTaskHorizon(t, activeHorizon) : true
      }
      if (filter === TASK_STATUS.TERMINEE) {
        return t.status === TASK_STATUS.TERMINEE
      }
      return true
    }),
  )

  const filteredIdsKey = filteredTaches.map((t) => t.id).join('|')

  // Restaure le focus clavier vers la tâche voisine ou un repère sûr si la tâche focalisée quitte la vue
  useEffect(() => {
    const targetId = pendingFocusIdRef.current
    if (!targetId) {
      return
    }
    pendingFocusIdRef.current = null

    if (
      targetId !== '__FALLBACK_FILTER__' &&
      targetId !== '__FALLBACK_FORM__' &&
      filteredIdsKey.split('|').includes(targetId)
    ) {
      const targetCheckbox = checkboxRefs.current.get(targetId)
      if (targetCheckbox) {
        targetCheckbox.focus()
        return
      }
    }

    if (targetId === '__FALLBACK_FILTER__') {
      const activeFilterBtn = listSectionRef.current?.querySelector('.filter-pill-btn.is-active')
      if (activeFilterBtn) {
        activeFilterBtn.focus()
        return
      }
    }

    const titleInput = document.getElementById('task-title')
    if (titleInput) {
      titleInput.focus()
      return
    }

    listSectionRef.current?.focus()
  }, [filteredIdsKey])

  function registerCheckboxRef(taskId, node) {
    if (node) {
      checkboxRefs.current.set(taskId, node)
    } else {
      checkboxRefs.current.delete(taskId)
    }
  }

  function handleFilterChange(nextFilter) {
    setViewState({
      navKey: location.key,
      filter: nextFilter,
      horizon: null,
    })
  }

  function handleClearHorizon() {
    setViewState((prev) => ({
      ...prev,
      navKey: location.key,
      horizon: null,
    }))
    setAnnouncement("Filtre d'échéance retiré.")
    const activeFilterBtn = listSectionRef.current?.querySelector('.filter-pill-btn.is-active')
    if (activeFilterBtn) {
      activeFilterBtn.focus()
    } else {
      listSectionRef.current?.focus()
    }
  }

  function handleAddTask(nouvelleTache) {
    onAddTask(nouvelleTache)
    if (
      filter === TASK_STATUS.TERMINEE ||
      (activeHorizon && !matchesTaskHorizon(nouvelleTache, activeHorizon))
    ) {
      setViewState({
        navKey: location.key,
        filter: 'toutes',
        horizon: null,
      })
    }
    setAnnouncement(`Tâche « ${nouvelleTache.title} » ajoutée.`)
  }

  function handleToggleStatus(id) {
    const idx = filteredTaches.findIndex((t) => t.id === id)
    const targetTask = idx >= 0 ? filteredTaches[idx] : null

    if (targetTask && filter !== 'toutes') {
      const neighbor = filteredTaches[idx + 1] || filteredTaches[idx - 1] || null
      pendingFocusIdRef.current = neighbor ? neighbor.id : '__FALLBACK_FILTER__'
    }

    if (targetTask) {
      const nextStatusLabel =
        targetTask.status === TASK_STATUS.TERMINEE ? 'en cours' : 'terminée'
      setAnnouncement(`Tâche « ${targetTask.title} » marquée comme ${nextStatusLabel}.`)
    }

    onToggleStatus(id)
  }

  function handleDeleteTask(id) {
    const idx = filteredTaches.findIndex((t) => t.id === id)
    const targetTask = idx >= 0 ? filteredTaches[idx] : null
    const neighbor = filteredTaches[idx + 1] || filteredTaches[idx - 1] || null

    if (neighbor) {
      pendingFocusIdRef.current = neighbor.id
    } else {
      pendingFocusIdRef.current = taches.length > 1 ? '__FALLBACK_FILTER__' : '__FALLBACK_FORM__'
    }

    setAnnouncement(
      targetTask ? `Tâche « ${targetTask.title} » supprimée.` : 'Tâche supprimée.',
    )

    onDeleteTask(id)
  }

  // Progression calculée sur l'intégralité des tâches
  const { terminees, total, pourcentage } = getProgress(taches)

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Mes révisions</h1>
        <p className="page-subtitle">
          Planifie tes échéances et suis ton avancement au quotidien.
        </p>
      </header>

      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>

      {/* Sur mobile (< 576 px), le formulaire apparaît au-dessus de la liste (section 9.5) */}
      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-4">
          <TaskForm onAddTask={handleAddTask} />
        </div>

        <div className="col-12 col-lg-8">
          <ProgressBar
            terminees={terminees}
            total={total}
            pourcentage={pourcentage}
          />

          <section ref={listSectionRef} tabIndex={-1} className="glass p-3 p-sm-4">
            {/* En-tête de liste avec flex-wrap pour éviter tout débordement à 375 px */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h2 className="h5 fw-bold mb-0">Mes tâches</h2>
              <TaskFilter value={filter} onChange={handleFilterChange} />
            </div>

            {activeHorizon && (
              <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                <button
                  type="button"
                  className="resource-active-chip"
                  onClick={handleClearHorizon}
                  aria-label={`Retirer le filtre d'échéance : ${HORIZON_LABELS[activeHorizon]}`}
                >
                  <span>Échéance : {HORIZON_LABELS[activeHorizon]}</span>
                  <i className="bi bi-x" aria-hidden="true"></i>
                </button>
              </div>
            )}

            {taches.length === 0 ? (
              <EmptyState
                embedded
                icon="bi-check2-square"
                message="Aucune tâche de révision pour le moment."
              />
            ) : filteredTaches.length === 0 ? (
              <EmptyState
                embedded
                icon="bi-funnel"
                message={
                  activeHorizon
                    ? `Aucune tâche en cours pour l'horizon « ${HORIZON_LABELS[activeHorizon]} ».`
                    : 'Aucune tâche dans cette catégorie.'
                }
              />
            ) : (
              <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                {filteredTaches.map((task) => (
                  <li key={task.id}>
                    <TaskItem
                      task={task}
                      onToggleStatus={handleToggleStatus}
                      onDelete={handleDeleteTask}
                      checkboxRef={(node) => registerCheckboxRef(task.id, node)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

const LocalizedRevisions = withLocalization(Revisions)

export default LocalizedRevisions

