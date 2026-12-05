// Pastille Focus « îlot dynamique » : quand une session tourne et que l'étudiant quitte l'accueil,
// une petite pastille reste visible sous la barre (au-dessus de la barre d'onglets sur mobile)
// avec le mode, le temps restant, la tâche liée et les boutons Pause / Arrêter.
// Un clic sur la pastille ramène au minuteur de l'accueil.
import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useLocation, useNavigate } from 'react-router-dom'
import { formatCountdown } from './focusUtils.js'
import useFocusCountdown from '../../hooks/useFocusCountdown.js'

// Au-delà de cette longueur, le titre de la tâche défile au survol (comme un titre de chanson)
const MARQUEE_MIN_LENGTH = 26

// Temps restant de la pastille : seul ce petit élément se réaffiche chaque seconde
function IslandCountdown({ timer }) {
  const remainingSec = useFocusCountdown(timer)
  return (
    <span className="focus-island-time tabular-nums" translate="no">
      {formatCountdown(remainingSec)}
    </span>
  )
}

// timer : résultat du hook useFocusTimer, appelé dans App et passé en props
function FocusIsland({ timer }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { activePreset, timerStatus, sessionTask, completion, announcement } = timer

  const isActive = timerStatus === 'running' || timerStatus === 'paused'
  // Une session finie hors de l'accueil reste signalée jusqu'à ce que l'étudiant ferme la pastille
  const showCompletion = timerStatus === 'done' && completion?.via === 'auto'
  // Sur l'accueil, le minuteur complet est déjà affiché : pas de pastille
  const isVisible = pathname !== '/' && (isActive || showCompletion)

  const taskTitle = sessionTask?.title || ''
  const isLongTitle = taskTitle.length > MARQUEE_MIN_LENGTH

  function openTimer() {
    navigate('/#home-section-focus')
  }

  let island = null
  if (isVisible && showCompletion) {
    island = (
      <div className="focus-island is-done" role="group" aria-label="Session Focus">
        <button type="button" className="focus-island-main" onClick={openTimer}>
          <i className="bi bi-check2-circle focus-island-done-icon" aria-hidden="true"></i>
          <span className="focus-island-mode">Session terminée</span>
          <span className="focus-island-time tabular-nums">{completion.minutes} min</span>
        </button>
        <button
          type="button"
          className="focus-island-icon-btn"
          onClick={timer.dismissCompletion}
          aria-label="Fermer"
          title="Fermer"
        >
          <i className="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </div>
    )
  } else if (isVisible) {
    const isRunning = timerStatus === 'running'
    island = (
      <div
        className={`focus-island ${isRunning ? 'is-running' : 'is-paused'}`}
        role="group"
        aria-label="Session Focus"
      >
        <button
          type="button"
          className="focus-island-main"
          onClick={openTimer}
          title="Revenir au minuteur Focus"
        >
          <span className="focus-island-dot" aria-hidden="true"></span>
          <span className="focus-island-mode">{activePreset.label}</span>
          <IslandCountdown timer={timer} />
          {!isRunning && <span className="focus-island-state">En pause</span>}
          <span className="focus-island-task" dir="auto">
            <span
              className={`focus-island-task-text ${isLongTitle ? 'is-marquee' : ''}`}
              translate={taskTitle ? 'no' : undefined}
            >
              {taskTitle || 'Session libre'}
            </span>
          </span>
        </button>
        <button
          type="button"
          className="focus-island-icon-btn"
          onClick={() => timer.toggleStartPause()}
          aria-label={isRunning ? 'Mettre en pause' : 'Reprendre'}
          title={isRunning ? 'Mettre en pause' : 'Reprendre'}
        >
          <i className={`bi ${isRunning ? 'bi-pause-fill' : 'bi-play-fill'}`} aria-hidden="true"></i>
        </button>
        <button
          type="button"
          className="focus-island-icon-btn"
          onClick={timer.reset}
          aria-label="Arrêter la session"
          title="Arrêter la session"
        >
          <i className="bi bi-stop-fill" aria-hidden="true"></i>
        </button>
      </div>
    )
  }

  return (
    <>
      {/* Annonces du minuteur pour les lecteurs d'écran, sur toutes les pages (une seule zone) */}
      <div className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </div>
      {island && <div className="focus-island-anchor">{island}</div>}
    </>
  )
}

const LocalizedFocusIsland = withLocalization(FocusIsland)

export default LocalizedFocusIsland
