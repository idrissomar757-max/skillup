import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useId, useRef, useState } from 'react'
import { useLanguage } from '../i18n/languageCore.js'
import { translateText } from '../i18n/translations.js'
import { toUniqueTextList } from '../utils/textList.js'
import { EMPTY_LIST } from '../utils/constants.js'

// Lecteur interactif des chapitres structurés d'un cours de sujet
// Props : chapters, subjectTitle, completedChapterIds, onToggleChapterComplete
function SubjectCourseChapters({
  chapters = EMPTY_LIST,
  subjectTitle = '',
  completedChapterIds = EMPTY_LIST,
  onToggleChapterComplete,
}) {
  const { language } = useLanguage()
  const headingId = useId()
  const safeChapters = Array.isArray(chapters) ? chapters.filter((ch) => ch && ch.id) : []
  const [selectedChapterId, setSelectedChapterId] = useState(safeChapters[0]?.id || '')
  const [copiedChapterId, setCopiedChapterId] = useState('')
  const [copyFailedChapterId, setCopyFailedChapterId] = useState('')
  const [liveAnnouncement, setLiveAnnouncement] = useState('')
  const copyTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  if (safeChapters.length === 0) {
    return null
  }

  const completedSet = new Set(
    Array.isArray(completedChapterIds) ? completedChapterIds : [],
  )
  const activePos = safeChapters.findIndex((ch) => ch.id === selectedChapterId)
  const safeActivePos = activePos >= 0 ? activePos : 0
  const activeChapter = safeChapters[safeActivePos] || safeChapters[0]
  const isCompleted = completedSet.has(activeChapter.id)
  const completedCount = safeChapters.filter((ch) => completedSet.has(ch.id)).length
  const progressPercent = Math.round((completedCount / safeChapters.length) * 100)
  const hasPrev = safeActivePos > 0
  const hasNext = safeActivePos < safeChapters.length - 1

  function handleSelectChapter(nextChapterId) {
    setSelectedChapterId(nextChapterId)
    setCopyFailedChapterId('')
    const nextPos = safeChapters.findIndex((ch) => ch.id === nextChapterId)
    const nextCh = safeChapters[nextPos]
    if (nextCh) {
      const chLabel = translateText(
        `Chapitre ${String(nextCh.order || nextPos + 1).padStart(2, '0')}`,
        language,
      )
      setLiveAnnouncement(`${chLabel} : ${translateText(nextCh.title || '', language)}`)
    }
  }

  async function handleCopyExample() {
    const content = typeof activeChapter.exampleContent === 'string'
      ? activeChapter.exampleContent
      : ''
    if (!content) {
      return
    }
    let copiedOk = false
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(content)
        copiedOk = true
      } else if (
        typeof document !== 'undefined' &&
        typeof document.execCommand === 'function' &&
        document.body
      ) {
        const tempArea = document.createElement('textarea')
        tempArea.value = content
        tempArea.setAttribute('readonly', '')
        tempArea.style.position = 'fixed'
        tempArea.style.opacity = '0'
        document.body.appendChild(tempArea)
        try {
          tempArea.select()
          copiedOk = Boolean(document.execCommand('copy'))
        } finally {
          if (tempArea.parentNode) {
            tempArea.parentNode.removeChild(tempArea)
          }
        }
      }

      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
      if (copiedOk) {
        setCopyFailedChapterId('')
        setCopiedChapterId(activeChapter.id)
        setLiveAnnouncement(translateText('Exemple copié dans le presse-papiers', language))
        copyTimerRef.current = setTimeout(() => {
          setCopiedChapterId('')
        }, 2000)
      } else {
        setCopiedChapterId('')
        setCopyFailedChapterId(activeChapter.id)
        setLiveAnnouncement(
          translateText("Copie impossible dans ce navigateur. Sélectionne l'extrait manuellement.", language),
        )
      }
    } catch {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
      setCopiedChapterId('')
      setCopyFailedChapterId(activeChapter.id)
      setLiveAnnouncement(
        translateText("Copie impossible dans ce navigateur. Sélectionne l'extrait manuellement.", language),
      )
    }
  }

  const isExampleCopied = copiedChapterId === activeChapter.id
  const copyNotice =
    copyFailedChapterId === activeChapter.id
      ? "Copie impossible dans ce navigateur. Sélectionne l'extrait manuellement."
      : ''
  const exampleLabel =
    activeChapter.exampleType === 'code'
      ? activeChapter.exampleLanguage || 'code'
      : 'Cas pratique'
  // Textes uniques : chaque point clé sert de key
  const keyPoints = toUniqueTextList(activeChapter.keyPoints)

  return (
    <section
      id="subject-section-cours"
      className="glass p-4 mb-4"
      aria-labelledby={headingId}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <div className="eyebrow mb-1">Cours structuré</div>
          <h2 id={headingId} className="h5 fw-bold mb-1">
            <span>Chapitres de référence</span>
            {subjectTitle ? (
              <span translate="no">{` — ${translateText(subjectTitle, language)}`}</span>
            ) : null}
          </h2>
          <p className="text-muted-skillup small mb-0">
            Explore chaque chapitre pas à pas : définition, explication approfondie, exemple concret et points clés.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="pill-cat tabular-nums">
            <i className="bi bi-journal-check text-accent" aria-hidden="true"></i>
            <span>{`${completedCount} / ${safeChapters.length} lus (${progressPercent}%)`}</span>
          </span>
        </div>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite" translate="no">
        {liveAnnouncement}
      </p>

      {/* Barre de progression des chapitres */}
      <div
        className="subject-course-progress-track mb-3"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progression des chapitres lus : ${completedCount} sur ${safeChapters.length}`}
      >
        <div
          className="subject-course-progress-fill"
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>

      <div className="subject-course-chapters-layout">
        {/* Sélecteur de chapitres */}
        <div
          className="subject-course-tablist"
          role="group"
          aria-label="Liste des chapitres du cours"
        >
          {safeChapters.map((chapter, pos) => {
            const active = chapter.id === activeChapter.id
            const done = completedSet.has(chapter.id)
            const orderLabel = String(chapter.order || pos + 1).padStart(2, '0')
            return (
              <button
                key={chapter.id}
                type="button"
                className={`subject-course-tab ${active ? 'is-active' : ''} ${
                  done ? 'is-completed' : ''
                }`}
                aria-pressed={active}
                onClick={() => handleSelectChapter(chapter.id)}
              >
                <span className="subject-course-tab-num tabular-nums">{orderLabel}</span>
                <span className="min-w-0 flex-grow-1">
                  <span className="d-block fw-bold small text-white text-break">
                    {chapter.title}
                  </span>
                  <span className="d-flex flex-wrap align-items-center gap-2 mt-1">
                    {chapter.duration ? (
                      <span className="text-subtle-skillup small tabular-nums">
                        {chapter.duration}
                      </span>
                    ) : null}
                    {done ? (
                      <span className="badge-terminee">
                        <i className="bi bi-check2" aria-hidden="true"></i>
                        <span>Lu</span>
                      </span>
                    ) : null}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Carte de contenu du chapitre sélectionné */}
        <article className="glass-inner subject-course-chapter-card">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
            <div>
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span className="badge-categorie tabular-nums">
                  <span className="badge-categorie-text">
                    {`Chapitre ${String(activeChapter.order || safeActivePos + 1).padStart(2, '0')}`}
                  </span>
                </span>
                {activeChapter.duration ? (
                  <span className="pill-cat tabular-nums">
                    <i className="bi bi-clock" aria-hidden="true"></i>
                    <span>{activeChapter.duration}</span>
                  </span>
                ) : null}
              </div>
              <h3 className="h5 fw-bold mb-0">{activeChapter.title}</h3>
            </div>

            {typeof onToggleChapterComplete === 'function' ? (
              <button
                type="button"
                className={`btn-glass btn-sm subject-course-read-btn ${
                  isCompleted ? 'is-completed' : ''
                }`}
                aria-pressed={isCompleted}
                onClick={() => {
                  onToggleChapterComplete(activeChapter.id)
                  setLiveAnnouncement(
                    translateText(
                      isCompleted ? 'Chapitre marqué comme non lu' : 'Chapitre marqué comme lu',
                      language,
                    ),
                  )
                }}
              >
                <i
                  className={`bi ${isCompleted ? 'bi-check-circle-fill' : 'bi-circle'}`}
                  aria-hidden="true"
                ></i>
                <span>
                  {isCompleted ? 'Chapitre lu' : 'Marquer ce chapitre comme lu'}
                </span>
              </button>
            ) : null}
          </div>

          {/* Définition */}
          {activeChapter.definition ? (
            <div className="subject-course-definition">
              <div className="eyebrow mb-1">Définition</div>
              <p className="mb-0">{activeChapter.definition}</p>
            </div>
          ) : null}

          {/* Explication */}
          {activeChapter.explanation ? (
            <div>
              <div className="eyebrow mb-1">Comprendre le mécanisme</div>
              <p className="subject-course-explanation mb-0">
                {activeChapter.explanation}
              </p>
            </div>
          ) : null}

          {/* Exemple concret ou extrait de code */}
          {activeChapter.exampleContent ? (
            <div>
              <div className="subject-course-example">
                <div className="subject-course-example-head">
                  <div className="d-flex flex-wrap align-items-center gap-2 min-w-0">
                    <span className="pill-cat">{exampleLabel}</span>
                    {activeChapter.exampleTitle ? (
                      <span className="small fw-semibold text-white">
                        {activeChapter.exampleTitle}
                      </span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    className={`subject-course-copy-btn ${isExampleCopied ? 'is-copied' : ''}`}
                    onClick={handleCopyExample}
                    aria-label={
                      isExampleCopied
                        ? 'Exemple copié dans le presse-papiers'
                        : `Copier l'exemple ${activeChapter.exampleTitle || activeChapter.title}`
                    }
                  >
                    <i
                      className={`bi ${isExampleCopied ? 'bi-check2' : 'bi-clipboard'}`}
                      aria-hidden="true"
                    ></i>
                    <span>{isExampleCopied ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>

                {activeChapter.exampleType === 'code' ? (
                  <pre className="subject-course-code" dir="ltr" translate="no">
                    <code>{activeChapter.exampleContent}</code>
                  </pre>
                ) : (
                  <div className="subject-course-case" translate="no">
                    {String(activeChapter.exampleContent)
                      .split('\n')
                      .map((line) => translateText(line, language))
                      .join('\n')}
                  </div>
                )}
              </div>

              {copyNotice ? (
                <div className="skillup-field-error mt-2" role="alert">
                  <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                  <span>{copyNotice}</span>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Points clés à retenir */}
          {keyPoints.length > 0 ? (
            <div>
              <div className="eyebrow mb-2">Points clés à retenir</div>
              <ul className="subject-course-keypoints">
                {keyPoints.map((point) => (
                  <li key={point} className="subject-course-keypoint">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Navigation Précédent / Suivant entre chapitres */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top border-secondary border-opacity-25">
            <button
              type="button"
              className="btn-glass btn-sm subject-back-btn"
              disabled={!hasPrev}
              onClick={() => {
                if (hasPrev) {
                  handleSelectChapter(safeChapters[safeActivePos - 1].id)
                }
              }}
            >
              <i className="bi bi-arrow-left" aria-hidden="true"></i>
              <span>Chapitre précédent</span>
            </button>

            <span className="text-subtle-skillup small tabular-nums">
              {safeActivePos + 1} / {safeChapters.length}
            </span>

            <button
              type="button"
              className="btn-glass btn-sm subject-back-btn"
              disabled={!hasNext}
              onClick={() => {
                if (hasNext) {
                  handleSelectChapter(safeChapters[safeActivePos + 1].id)
                }
              }}
            >
              <span>Chapitre suivant</span>
              <i className="bi bi-arrow-right" aria-hidden="true"></i>
            </button>
          </div>
        </article>
      </div>
    </section>
  )
}

const LocalizedSubjectCourseChapters = withLocalization(SubjectCourseChapters)

export default LocalizedSubjectCourseChapters

