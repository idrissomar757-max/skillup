import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useState } from 'react'

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

// Visionneuse interactive de Quiz QCM dans le Studio pédagogique SkillUp
function StudioQuizViewer({ artifact, onExport }) {
  const rawQuestions = Array.isArray(artifact?.content?.questions)
    ? artifact.content.questions
    : []

  const questions = rawQuestions
    .filter((entry) => entry && typeof entry.question === 'string' && Array.isArray(entry.options))
    .map((entry, pos) => ({
      uid: entry.id || `quiz-q-${pos}`,
      question: entry.question,
      options: entry.options.filter((opt) => typeof opt === 'string' && opt.trim()),
      correctIndex:
        typeof entry.correctIndex === 'number' &&
        entry.correctIndex >= 0 &&
        entry.correctIndex < entry.options.length
          ? entry.correctIndex
          : 0,
      explanation: typeof entry.explanation === 'string' ? entry.explanation : '',
    }))

  const [answers, setAnswers] = useState({})

  const answeredCount = questions.filter((q) => answers[q.uid] !== undefined).length
  const score = questions.filter((q) => answers[q.uid] === q.correctIndex).length
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0
  const isCompleted = questions.length > 0 && answeredCount === questions.length

  function handleSelectOption(questionUid, optionPosition) {
    if (answers[questionUid] !== undefined) {
      return
    }
    setAnswers((prev) => ({
      ...prev,
      [questionUid]: optionPosition,
    }))
  }

  function handleResetQuiz() {
    setAnswers({})
  }

  return (
    <div className="glass-inner studio-viewer-card">
      <div className="studio-viewer-toolbar">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="pill-cat">
            <i className={`bi ${artifact.icon} me-1`} aria-hidden="true"></i>
            {artifact.formatLabel}
          </span>
          {questions.length > 0 && (
            <span
              className={`studio-score-pill tabular-nums ${isCompleted ? 'is-complete' : ''}`}
            >
              Score : {score} / {questions.length}
            </span>
          )}
        </div>

        <div className="d-flex align-items-center gap-1">
          {answeredCount > 0 && (
            <button
              type="button"
              className="assistant-icon-btn"
              onClick={handleResetQuiz}
              aria-label="Recommencer le quiz"
              title="Recommencer le quiz"
            >
              <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
            </button>
          )}
          <button
            type="button"
            className="assistant-icon-btn"
            onClick={() => onExport(artifact)}
            aria-label="Exporter ce quiz en .txt"
            title="Exporter .txt"
          >
            <i className="bi bi-download" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="text-muted-skillup small mb-0">
          Aucune question exploitable n’a été générée pour ce quiz. Essaie de le relancer.
        </p>
      ) : (
        <>
          <div className="studio-progress-track mb-3" aria-hidden="true">
            <div className="studio-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <div className="d-flex flex-column gap-3">
            {questions.map((quizItem, qPos) => {
              const selectedPos = answers[quizItem.uid]
              const isAnswered = selectedPos !== undefined
              const isRight = selectedPos === quizItem.correctIndex

              return (
                <div key={quizItem.uid} className="studio-quiz-question">
                  <div className="d-flex align-items-baseline justify-content-between gap-2 mb-2">
                    <span className="eyebrow">Question {qPos + 1}</span>
                    {isAnswered && (
                      <span
                        className={`small fw-bold ${
                          isRight ? 'studio-feedback-ok' : 'studio-feedback-ko'
                        }`}
                      >
                        <i
                          className={`bi ${
                            isRight ? 'bi-check-circle-fill' : 'bi-x-circle-fill'
                          } me-1`}
                          aria-hidden="true"
                        ></i>
                        {isRight ? 'Bonne réponse' : 'À revoir'}
                      </span>
                    )}
                  </div>

                  <p className="small fw-semibold mb-2">{quizItem.question}</p>

                  <div className="d-flex flex-column gap-2">
                    {quizItem.options.map((optText, optPos) => {
                      const isChosen = selectedPos === optPos
                      const isCorrectOption = optPos === quizItem.correctIndex
                      const stateClass = !isAnswered
                        ? ''
                        : isCorrectOption
                          ? 'is-correct'
                          : isChosen
                            ? 'is-wrong'
                            : 'is-dimmed'

                      return (
                        <button
                          key={`${quizItem.uid}-${OPTION_LETTERS[optPos] || optPos}-${optText}`}
                          type="button"
                          className={`studio-quiz-option ${stateClass}`}
                          onClick={() => handleSelectOption(quizItem.uid, optPos)}
                          disabled={isAnswered}
                        >
                          <span className="studio-quiz-letter" aria-hidden="true">
                            {OPTION_LETTERS[optPos] || optPos + 1}
                          </span>
                          <span className="flex-grow-1 text-start">{optText}</span>
                          {isAnswered && isCorrectOption && (
                            <i
                              className="bi bi-check2 studio-feedback-ok"
                              aria-hidden="true"
                            ></i>
                          )}
                          {isAnswered && isChosen && !isCorrectOption && (
                            <i className="bi bi-x-lg studio-feedback-ko" aria-hidden="true"></i>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {isAnswered && quizItem.explanation && (
                    <div className="studio-quiz-explanation mt-2">
                      <i className="bi bi-lightbulb me-1" aria-hidden="true"></i>
                      {quizItem.explanation}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {isCompleted && (
            <div className="studio-quiz-summary mt-3">
              <div>
                <div className="fw-bold small">Quiz terminé !</div>
                <div className="text-subtle-skillup tabular-nums">
                  Résultat final : {score} bonne{score > 1 ? 's' : ''} réponse
                  {score > 1 ? 's' : ''} sur {questions.length}
                </div>
              </div>
              <button
                type="button"
                className="btn-glass btn-sm"
                onClick={handleResetQuiz}
              >
                Rejouer
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

const LocalizedStudioQuizViewer = withLocalization(StudioQuizViewer)

export default LocalizedStudioQuizViewer

