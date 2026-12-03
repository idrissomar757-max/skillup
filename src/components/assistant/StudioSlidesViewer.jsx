import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useState } from 'react'

// Visionneuse interactive de Slide Deck (diapositives pédagogiques) dans le Studio SkillUp
function StudioSlidesViewer({ artifact, onExport }) {
  const slides = (Array.isArray(artifact?.content?.slides) ? artifact.content.slides : [])
    .filter((slide) => slide && typeof slide.title === 'string')
    .map((slide, pos) => ({
      uid: slide.id || `slide-${pos}-${slide.title.slice(0, 12)}`,
      title: slide.title,
      subtitle: typeof slide.subtitle === 'string' ? slide.subtitle : '',
      bullets: Array.isArray(slide.bullets)
        ? slide.bullets.filter((bullet) => typeof bullet === 'string' && bullet.trim())
        : [],
      note: typeof slide.note === 'string' ? slide.note : '',
    }))

  const [slidePos, setSlidePos] = useState(0)
  const [showNote, setShowNote] = useState(false)

  const safePos = slides.length > 0 ? Math.min(slidePos, slides.length - 1) : 0
  const currentSlide = slides[safePos] || null
  const progressPct = slides.length > 0 ? Math.round(((safePos + 1) / slides.length) * 100) : 0

  function handlePrev() {
    if (slides.length <= 1) {
      return
    }
    setSlidePos((prev) => (prev === 0 ? slides.length - 1 : prev - 1))
  }

  function handleNext() {
    if (slides.length <= 1) {
      return
    }
    setSlidePos((prev) => (prev >= slides.length - 1 ? 0 : prev + 1))
  }

  return (
    <div className="glass-inner studio-viewer-card">
      <div className="studio-viewer-toolbar">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="pill-cat">
            <i className={`bi ${artifact.icon} me-1`} aria-hidden="true"></i>
            {artifact.formatLabel}
          </span>
          {slides.length > 0 && (
            <span className="studio-score-pill tabular-nums">
              Slide {safePos + 1} / {slides.length}
            </span>
          )}
        </div>

        <div className="d-flex align-items-center gap-1">
          {currentSlide?.note && (
            <button
              type="button"
              className={`assistant-icon-btn ${showNote ? 'is-recording' : ''}`}
              onClick={() => setShowNote((prev) => !prev)}
              aria-pressed={showNote}
              aria-label={showNote ? 'Masquer la note orateur' : 'Afficher la note orateur'}
              title="Note orateur"
            >
              <i className="bi bi-card-heading" aria-hidden="true"></i>
            </button>
          )}
          <button
            type="button"
            className="assistant-icon-btn"
            onClick={() => onExport(artifact)}
            aria-label="Exporter ce slide deck en .txt"
            title="Exporter .txt"
          >
            <i className="bi bi-download" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      {!currentSlide ? (
        <p className="text-muted-skillup small mb-0">
          Aucune diapositive exploitable n’a été générée. Essaie de relancer ce format.
        </p>
      ) : (
        <>
          <div className="studio-progress-track mb-3" aria-hidden="true">
            <div className="studio-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          {/* Scène de diapositive en verre sombre SkillUp */}
          <div className="studio-slide-stage mb-3">
            <div className="studio-slide-glow" aria-hidden="true" />
            <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
              <span className="eyebrow tabular-nums">
                Diapositive {String(safePos + 1).padStart(2, '0')} /{' '}
                {String(slides.length).padStart(2, '0')}
              </span>
              <span className="studio-slide-brand">SkillUp</span>
            </div>

            <h3 className="h5 fw-bold mb-1">{currentSlide.title}</h3>
            {currentSlide.subtitle && (
              <p className="text-muted-skillup small mb-3">{currentSlide.subtitle}</p>
            )}

            {currentSlide.bullets.length > 0 && (
              <ul className="studio-slide-bullets mb-0">
                {currentSlide.bullets.map((bulletText, bulletPos) => (
                  <li key={`${currentSlide.uid}-b-${bulletPos}-${bulletText.slice(0, 10)}`}>
                    {bulletText}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {showNote && currentSlide.note && (
            <div className="studio-quiz-explanation mb-3">
              <div className="eyebrow mb-1">Note de l’orateur</div>
              <div>{currentSlide.note}</div>
            </div>
          )}

          {/* Navigation et indicateurs de diapositives */}
          <div className="d-flex align-items-center justify-content-between gap-2">
            <button
              type="button"
              className="btn-glass btn-sm"
              onClick={handlePrev}
              disabled={slides.length <= 1}
              aria-label="Diapositive précédente"
            >
              <i className="bi bi-chevron-left" aria-hidden="true"></i>
            </button>

            <div className="studio-slide-dots" role="tablist" aria-label="Diapositives">
              {slides.map((slideEntry, pos) => (
                <button
                  key={slideEntry.uid}
                  type="button"
                  role="tab"
                  aria-selected={pos === safePos}
                  aria-label={`Aller à la diapositive ${pos + 1} : ${slideEntry.title}`}
                  className={`studio-slide-dot ${pos === safePos ? 'is-active' : ''}`}
                  onClick={() => setSlidePos(pos)}
                />
              ))}
            </div>

            <button
              type="button"
              className="btn-glass btn-sm"
              onClick={handleNext}
              disabled={slides.length <= 1}
              aria-label="Diapositive suivante"
            >
              <i className="bi bi-chevron-right" aria-hidden="true"></i>
            </button>
          </div>
        </>
      )}
    </div>
  )
}

const LocalizedStudioSlidesViewer = withLocalization(StudioSlidesViewer)

export default LocalizedStudioSlidesViewer

