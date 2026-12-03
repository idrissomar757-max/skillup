import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect } from 'react'

// Durée d'affichage du message avant sa disparition automatique
const UNDO_DELAY_MS = 6000

// Message temporaire « … supprimé · Rétablir » affiché après une suppression (tâche ou favori)
// Props : message (texte), onUndo (annule la suppression), onDismiss (ferme le message)
function UndoToast({ message, onUndo, onDismiss }) {
  // Fermeture automatique ; le minuteur repart si un nouveau message remplace l'ancien
  useEffect(() => {
    const timerId = window.setTimeout(onDismiss, UNDO_DELAY_MS)
    return () => window.clearTimeout(timerId)
  }, [message, onDismiss])

  return (
    <div className="undo-toast glass--float" role="status" aria-live="polite">
      <span className="undo-toast-text">{message}</span>
      <button type="button" className="undo-toast-btn" onClick={onUndo}>
        <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
        <span>Rétablir</span>
      </button>
      <button
        type="button"
        className="undo-toast-close"
        onClick={onDismiss}
        aria-label="Fermer le message"
        title="Fermer"
      >
        <i className="bi bi-x-lg" aria-hidden="true"></i>
      </button>
    </div>
  )
}

const LocalizedUndoToast = withLocalization(UndoToast)

export default LocalizedUndoToast
