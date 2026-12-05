import { withLocalization } from '../i18n/withLocalization.jsx'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import TaskForm from '../components/TaskForm.jsx'
import TaskItem from '../components/TaskItem.jsx'
import UndoToast from '../components/UndoToast.jsx'
import TaskFilter from '../components/TaskFilter.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { getProgress, matchesTaskHorizon, sortTasksByDueDate } from '../utils/helpers.js'
import { EMPTY_LIST, TASK_STATUS } from '../utils/constants.js'

// Libellés affichés dans la puce d'horizon active (liens profonds depuis l'Accueil)
const HORIZON_LABELS = {
  en_retard: 'En retard',
  cette_semaine: 'Cette semaine',
  plus_tard: 'Plus tard',
}
const HORIZON_KEYS = ['en_retard', 'cette_semaine', 'plus_tard']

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

// Tâche pré-remplie envoyée par « Planifier une révision » (Favoris, fiche ouvrage)
function parsePrefillTask(value) {
  if (!value || typeof value !== 'object' || typeof value.title !== 'string' || !value.title.trim()) {
    return null
  }
  return {
    title: value.title.trim().slice(0, 200),
    description: typeof value.description === 'string' ? value.description.trim().slice(0, 500) : '',
  }
}

function parseValidHorizon(value) {
  if (value === 'en_retard' || value === 'cette_semaine' || value === 'plus_tard') {
    return value
  }
  return null
}

// Page de gestion des tâches de révision (Module 3, layout responsive section 9.5)
// Props : taches, onAddTask, onToggleStatus, onDeleteTask, onUpdateTask, onRestoreTask
function Revisions({
  taches = EMPTY_LIST,
  onAddTask,
  onToggleStatus,
  onDeleteTask,
  onUpdateTask,
  onRestoreTask,
}) {
  // Dernière tâche supprimée, gardée quelques secondes pour le bouton « Annuler »
  const [lastDeleted, setLastDeleted] = useState(null)
  const dismissUndo = useCallback(() => setLastDeleted(null), [])

  const location = useLocation()
  const navigate = useNavigate()

  const incomingFilter = parseValidFilter(location.state?.filter)
  const incomingHorizon = parseValidHorizon(location.state?.horizon)
  const parsedPrefill = parsePrefillTask(location.state?.prefillTask)
  // L'identifiant fixe la clé du formulaire : il n'est remonté qu'à l'arrivée d'une nouvelle tâche
  const incomingPrefill = parsedPrefill ? { ...parsedPrefill, id: location.key } : null
  const resolvedIncomingFilter =
    incomingFilter || (incomingHorizon ? TASK_STATUS.EN_COURS : null)
  const resolvedIncomingHorizon =
    resolvedIncomingFilter === TASK_STATUS.EN_COURS ? incomingHorizon : null

  // Filtre d'affichage (toutes | en_cours | terminee) + horizon facultatif issu de l'Accueil
  const [viewState, setViewState] = useState(() => ({
    navKey: location.key,
    filter: resolvedIncomingFilter || 'toutes',
    horizon: resolvedIncomingHorizon,
    prefill: incomingPrefill,
  }))
  const [announcement, setAnnouncement] = useState('')

  const checkboxRefs = useRef(new Map())
  const pendingFocusIdRef = useRef(null)
  const listSectionRef = useRef(null)

  // Resynchronisation lors d'une nouvelle navigation avec state (pattern React 19 sans setState dans useEffect)
  if (
    viewState.navKey !== location.key &&
    (incomingFilter !== null || incomingHorizon !== null || incomingPrefill !== null)
  ) {
    setViewState({
      navKey: location.key,
      filter: resolvedIncomingFilter || 'toutes',
      horizon: resolvedIncomingHorizon,
      prefill: incomingPrefill,
    })
  }

  // Consomme location.state pour qu'un F5 ne réapplique pas un ancien filtre
  useEffect(() => {
    if (location.state?.filter || location.state?.horizon || location.state?.prefillTask) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const { filter, horizon, prefill } = viewState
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
    setViewState((prev) => ({
      ...prev,
      navKey: location.key,
      filter: nextFilter,
      horizon: null,
    }))
  }

  function handleClearHorizon() {
    if (!activeHorizon) {
      return
    }
    setViewState((prev) => ({
      ...prev,
      navKey: location.key,
      horizon: null,
    }))
    setAnnouncement("Filtre d'échéance retiré.")
  }

  // F5 : n'affiche que les tâches en cours de l'horizon choisi
  function handleSelectHorizon(nextHorizon) {
    setViewState((prev) => ({
      ...prev,
      navKey: location.key,
      filter: TASK_STATUS.EN_COURS,
      horizon: nextHorizon,
    }))
    setAnnouncement(`Échéance : ${HORIZON_LABELS[nextHorizon]}.`)
  }

  // Nombre de tâches en cours par horizon, affiché dans chaque pastille
  const tachesEnCours = taches.filter((t) => t.status === TASK_STATUS.EN_COURS)
  const horizonCounts = Object.fromEntries(
    HORIZON_KEYS.map((key) => [key, tachesEnCours.filter((t) => matchesTaskHorizon(t, key)).length]),
  )

  function handleAddTask(nouvelleTache) {
    onAddTask(nouvelleTache)
    const mustResetFilter =
      filter === TASK_STATUS.TERMINEE ||
      (activeHorizon && !matchesTaskHorizon(nouvelleTache, activeHorizon))
    // La tâche pré-remplie est utilisée : le formulaire redevient vide pour la suivante
    setViewState((prev) => ({
      ...prev,
      navKey: location.key,
      filter: mustResetFilter ? 'toutes' : prev.filter,
      horizon: mustResetFilter ? null : prev.horizon,
      prefill: null,
    }))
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

    const fullIndex = taches.findIndex((t) => t.id === id)
    if (fullIndex >= 0) {
      setLastDeleted({ task: taches[fullIndex], index: fullIndex })
    }
    onDeleteTask(id)
  }

  function handleUndoDelete() {
    if (!lastDeleted || typeof onRestoreTask !== 'function') {
      return
    }
    onRestoreTask(lastDeleted.task, lastDeleted.index)
    setAnnouncement(`Tâche « ${lastDeleted.task.title} » restaurée.`)
    setLastDeleted(null)
  }

  function handleUpdateTask(id, changes) {
    if (typeof onUpdateTask !== 'function') {
      return
    }
    onUpdateTask(id, changes)
    setAnnouncement(`Tâche « ${changes.title} » modifiée.`)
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
          <TaskForm
            key={prefill ? `prefill-${prefill.id}` : 'vide'}
            onAddTask={handleAddTask}
            initialTitle={prefill?.title}
            initialDescription={prefill?.description}
          />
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

            {/* F5 : filtre des tâches en cours par échéance (aussi ouvert depuis l'Accueil) */}
            {filter !== TASK_STATUS.TERMINEE && (
              <div className="task-horizon-pills" role="group" aria-label="Filtrer par échéance">
                <button
                  type="button"
                  className={`filter-pill-btn ${!activeHorizon ? 'is-active' : ''}`}
                  aria-pressed={!activeHorizon}
                  onClick={handleClearHorizon}
                >
                  Toutes les échéances
                </button>
                {HORIZON_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`filter-pill-btn ${activeHorizon === key ? 'is-active' : ''}`}
                    aria-pressed={activeHorizon === key}
                    onClick={() => handleSelectHorizon(key)}
                  >
                    {HORIZON_LABELS[key]}
                    <span className="ms-1 tabular-nums">({horizonCounts[key]})</span>
                  </button>
                ))}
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
                      onUpdate={handleUpdateTask}
                      checkboxRef={(node) => registerCheckboxRef(task.id, node)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {lastDeleted && (
        <UndoToast
          key={lastDeleted.task.id}
          message="Tâche supprimée."
          onUndo={handleUndoDelete}
          onDismiss={dismissUndo}
        />
      )}
    </div>
  )
}

const LocalizedRevisions = withLocalization(Revisions)

export default LocalizedRevisions

