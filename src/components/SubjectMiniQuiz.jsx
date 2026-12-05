import { withLocalization } from '../i18n/withLocalization.jsx'
import { useId, useState } from 'react'
import { useLanguage } from '../i18n/languageCore.js'
import { translateText } from '../i18n/translations.js'
import { EMPTY_LIST } from '../utils/constants.js'

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

// Mini-quiz interactif d'auto-évaluation pour un sujet de cours
// Props : questions, subjectTitle, bestScore, bestTotal, onQuizComplete
function SubjectMiniQuiz({
  questions = EMPTY_LIST,
  subjectTitle = '',
  bestScore = 0,
  bestTotal = 0,
  onQuizComplete,
}) {
  const { language } = useLanguage()
  const headingId = useId()
  const validQuestions = Array.isArray(questions)
    ? questions.filter(
        (q) =>
          q &&
          q.id &&
          typeof q.question === 'string' &&
          q.question.trim() &&
          Array.isArray(q.options) &&
          q.options.length > 0 &&
          Number.isInteger(q.correctIndex) &&
          q.correctIndex >= 0 &&
          q.correctIndex < q.options.length,
      )
    : []

  const [answers, setAnswers] = useState({})
  const [quizAnnouncement, setQuizAnnouncement] = useState('')

  if (validQuestions.length === 0) {
    return null
  }

  const answeredCount = validQuestions.reduce(
    (acc, q) => (answers[q.id] !== undefined ? acc + 1 : acc),
    0,
  )
  const score = validQuestions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0,
  )
  const isCompleted = answeredCount === validQuestions.length
  const progressPercent = Math.round((answeredCount / validQuestions.length) * 100)

  function handleSelectOption(question, optPos) {
    if (answers[question.id] !== undefined) {
      return
    }
    const nextAnswers = { ...answers, [question.id]: optPos }
    setAnswers(nextAnswers)

    const isRight = optPos === question.correctIndex
    const verdict = translateText(isRight ? 'Exact' : 'À revoir', language)
    const nextAnsweredCount = validQuestions.reduce(
      (acc, q) => (nextAnswers[q.id] !== undefined ? acc + 1 : acc),
      0,
    )
    const nextScore = validQuestions.reduce(
      (acc, q) => (nextAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
      0,
    )
    const explanationText = question.explanation ? translateText(question.explanation, language) : ''
    const baseMsg = explanationText ? `${verdict}. ${explanationText}` : verdict
    if (nextAnsweredCount === validQuestions.length) {
      const summaryLabel = translateText('Résultat du mini-quiz', language)
      setQuizAnnouncement(`${baseMsg} ${summaryLabel} : ${nextScore} / ${validQuestions.length}`)
      if (typeof onQuizComplete === 'function') {
        onQuizComplete(nextScore, validQuestions.length)
      }
    } else {
      setQuizAnnouncement(baseMsg)
    }
  }

  function handleResetQuiz() {
    setAnswers({})
    setQuizAnnouncement('')
  }

  return (
    <section className="glass subject-quiz-card h-100" aria-labelledby={headingId}>
      <div className="subject-quiz-header">
        <div>
          <div className="eyebrow mb-1">Auto-évaluation</div>
          <h2 id={headingId} className="h5 fw-bold mb-0">
            <span>Mini-Quiz</span>
            {subjectTitle ? (
              <span translate="no">{` · ${translateText(subjectTitle, language)}`}</span>
            ) : null}
          </h2>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="pill-cat tabular-nums">
            {`${answeredCount} / ${validQuestions.length} réponses`}
          </span>
          {bestTotal > 0 ? (
            <span className="badge-terminee tabular-nums">
              <i className="bi bi-trophy" aria-hidden="true"></i>
              <span>{`Meilleur : ${bestScore}/${bestTotal}`}</span>
            </span>
          ) : null}
        </div>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite" translate="no">
        {quizAnnouncement}
      </p>

      <div
        className="subject-quiz-progress-track"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progression du mini-quiz : ${answeredCount} sur ${validQuestions.length}`}
      >
        <div
          className="subject-quiz-progress-fill"
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>

      <div className="d-flex flex-column gap-3">
        {validQuestions.map((q, qPos) => {
          const picked = answers[q.id]
          const hasPicked = picked !== undefined
          const isQuestionCorrect = hasPicked && picked === q.correctIndex
          const questionTitleId = `quiz-q-${headingId.replace(/:/g, '')}-${q.id}`

          return (
            <div key={q.id} className="studio-quiz-question">
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                <p
                  id={questionTitleId}
                  className="fw-semibold small mb-0 text-white d-flex align-items-baseline gap-2"
                >
                  <span className="text-accent tabular-nums flex-shrink-0">
                    {String(qPos + 1).padStart(2, '0')}.
                  </span>
                  <span>{q.question}</span>
                </p>
                {hasPicked ? (
                  <span
                    className={`small fw-bold flex-shrink-0 ${
                      isQuestionCorrect ? 'studio-feedback-ok' : 'studio-feedback-ko'
                    }`}
                  >
                    {isQuestionCorrect ? 'Exact' : 'À revoir'}
                  </span>
                ) : null}
              </div>

              <div
                className="subject-quiz-options"
                role="group"
                aria-labelledby={questionTitleId}
              >
                {q.options.map((optionText, optPos) => {
                  const letter = OPTION_LETTERS[optPos] || String(optPos + 1)
                  const isSelected = picked === optPos
                  const isCorrectOpt = optPos === q.correctIndex

                  let stateClass = ''
                  if (hasPicked) {
                    if (isCorrectOpt) {
                      stateClass = 'is-correct'
                    } else if (isSelected) {
                      stateClass = 'is-wrong'
                    } else {
                      stateClass = 'is-muted'
                    }
                  }

                  return (
                    <button
                      key={`${q.id}-opt-${letter}`}
                      type="button"
                      disabled={hasPicked}
                      className={`subject-quiz-option ${stateClass}`}
                      onClick={() => handleSelectOption(q, optPos)}
                    >
                      <span className="subject-quiz-letter">{letter}</span>
                      <span className="flex-grow-1">{optionText}</span>
                      {hasPicked && isCorrectOpt ? (
                        <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                      ) : null}
                      {hasPicked && isSelected && !isCorrectOpt ? (
                        <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                      ) : null}
                    </button>
                  )
                })}
              </div>

              {hasPicked && q.explanation ? (
                <div className="subject-quiz-explain">
                  <strong className="text-white">Explication : </strong>
                  {q.explanation}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {isCompleted ? (
        <div className="subject-quiz-summary mt-3">
          <div className="eyebrow mb-1">Résultat du mini-quiz</div>
          <div className="h4 fw-bold text-white tabular-nums mb-1">
            {score} / {validQuestions.length}
          </div>
          <p className="small text-muted-skillup mb-3">
            {score === validQuestions.length
              ? 'Maîtrise complète des notions vérifiées sur ce sujet.'
              : 'Relis les explications ci-dessus puis relance le quiz pour viser 100 %.'}
          </p>
          <button
            type="button"
            className="btn-glass btn-sm subject-back-btn"
            onClick={handleResetQuiz}
          >
            <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
            <span>Recommencer le quiz</span>
          </button>
        </div>
      ) : null}
    </section>
  )
}

const LocalizedSubjectMiniQuiz = withLocalization(SubjectMiniQuiz)

export default LocalizedSubjectMiniQuiz

