import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useState } from 'react'

// Mélange immuable (Fisher-Yates sans mutation ni méthodes interdites)
function shuffleCardsImmutable(cards) {
  return cards.reduce(
    (acc, _entry, step) => {
      const remaining = cards.length - step
      const pick = step + Math.floor(Math.random() * remaining)
      if (pick === step) {
        return acc
      }
      return acc.map((card, pos) => {
        if (pos === step) return acc[pick]
        if (pos === pick) return acc[step]
        return card
      })
    },
    [...cards],
  )
}

// Visionneuse interactive de Flashcards retournables dans le Studio SkillUp
function StudioFlashcardsViewer({ artifact, onExport }) {
  const initialCards = (Array.isArray(artifact?.content?.cards) ? artifact.content.cards : [])
    .filter((card) => card && typeof card.front === 'string' && typeof card.back === 'string')
    .map((card, pos) => ({
      uid: card.id || `fc-${pos}-${card.front.slice(0, 12)}`,
      front: card.front,
      back: card.back,
    }))

  const [deck, setDeck] = useState(initialCards)
  const [currentPos, setCurrentPos] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [knownIds, setKnownIds] = useState([])

  const safePos = deck.length > 0 ? Math.min(currentPos, deck.length - 1) : 0
  const currentCard = deck[safePos] || null
  const isKnown = currentCard ? knownIds.includes(currentCard.uid) : false
  const progressPct = deck.length > 0 ? Math.round(((safePos + 1) / deck.length) * 100) : 0

  function handlePrev() {
    if (deck.length <= 1) {
      return
    }
    setIsFlipped(false)
    setCurrentPos((prev) => (prev === 0 ? deck.length - 1 : prev - 1))
  }

  function handleNext() {
    if (deck.length <= 1) {
      return
    }
    setIsFlipped(false)
    setCurrentPos((prev) => (prev >= deck.length - 1 ? 0 : prev + 1))
  }

  function handleShuffle() {
    if (deck.length <= 1) {
      return
    }
    setDeck((prev) => shuffleCardsImmutable(prev))
    setCurrentPos(0)
    setIsFlipped(false)
  }

  function handleToggleKnown() {
    if (!currentCard) {
      return
    }
    setKnownIds((prev) =>
      prev.includes(currentCard.uid)
        ? prev.filter((id) => id !== currentCard.uid)
        : [...prev, currentCard.uid],
    )
  }

  return (
    <div className="glass-inner studio-viewer-card">
      <div className="studio-viewer-toolbar">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="pill-cat">
            <i className={`bi ${artifact.icon} me-1`} aria-hidden="true"></i>
            {artifact.formatLabel}
          </span>
          {deck.length > 0 && (
            <span className="studio-score-pill tabular-nums">
              Carte {safePos + 1} / {deck.length}
            </span>
          )}
          {knownIds.length > 0 && (
            <span className="studio-score-pill is-complete tabular-nums">
              {knownIds.length} maîtrisée{knownIds.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        <div className="d-flex align-items-center gap-1">
          {deck.length > 1 && (
            <button
              type="button"
              className="assistant-icon-btn"
              onClick={handleShuffle}
              aria-label="Mélanger les cartes"
              title="Mélanger"
            >
              <i className="bi bi-shuffle" aria-hidden="true"></i>
            </button>
          )}
          <button
            type="button"
            className="assistant-icon-btn"
            onClick={() => onExport(artifact)}
            aria-label="Exporter ces flashcards en .txt"
            title="Exporter .txt"
          >
            <i className="bi bi-download" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      {!currentCard ? (
        <p className="text-muted-skillup small mb-0">
          Aucune flashcard exploitable n’a été générée. Essaie de relancer le format.
        </p>
      ) : (
        <>
          <div className="studio-progress-track mb-3" aria-hidden="true">
            <div className="studio-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <div className="studio-flashcard-stage mb-3">
            <button
              type="button"
              className={`studio-flashcard ${isFlipped ? 'is-flipped' : ''} ${
                isKnown ? 'is-known' : ''
              }`}
              onClick={() => setIsFlipped((prev) => !prev)}
              aria-pressed={isFlipped}
              aria-label={
                isFlipped
                  ? 'Face réponse affichée. Cliquer pour voir la question.'
                  : 'Face question affichée. Cliquer pour révéler la réponse.'
              }
            >
              <span className="studio-flashcard-face studio-flashcard-front">
                <span className="studio-flashcard-tag">
                  Recto · Question
                  {isKnown && (
                    <i
                      className="bi bi-check-circle-fill ms-2 studio-feedback-ok"
                      aria-hidden="true"
                    ></i>
                  )}
                </span>
                <span className="studio-flashcard-text">{currentCard.front}</span>
                <span className="studio-flashcard-hint">
                  <i className="bi bi-arrow-repeat me-1" aria-hidden="true"></i>
                  Cliquer pour retourner
                </span>
              </span>

              <span className="studio-flashcard-face studio-flashcard-back">
                <span className="studio-flashcard-tag is-back">Verso · Réponse</span>
                <span className="studio-flashcard-text">{currentCard.back}</span>
                <span className="studio-flashcard-hint">
                  <i className="bi bi-arrow-repeat me-1" aria-hidden="true"></i>
                  Cliquer pour revenir à la question
                </span>
              </span>
            </button>
          </div>

          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <button
              type="button"
              className="btn-glass btn-sm"
              onClick={handlePrev}
              disabled={deck.length <= 1}
              aria-label="Carte précédente"
            >
              <i className="bi bi-chevron-left me-1" aria-hidden="true"></i>
              Précédent
            </button>

            <button
              type="button"
              className={`studio-known-btn ${isKnown ? 'is-known' : ''}`}
              onClick={handleToggleKnown}
              aria-pressed={isKnown}
            >
              <i
                className={`bi ${isKnown ? 'bi-check-circle-fill' : 'bi-check-circle'}`}
                aria-hidden="true"
              ></i>
              <span>{isKnown ? 'Maîtrisée' : 'À revoir'}</span>
            </button>

            <button
              type="button"
              className="btn-glass btn-sm"
              onClick={handleNext}
              disabled={deck.length <= 1}
              aria-label="Carte suivante"
            >
              Suivant
              <i className="bi bi-chevron-right ms-1" aria-hidden="true"></i>
            </button>
          </div>
        </>
      )}
    </div>
  )
}

const LocalizedStudioFlashcardsViewer = withLocalization(StudioFlashcardsViewer)

export default LocalizedStudioFlashcardsViewer

