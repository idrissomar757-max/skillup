// Onglet 3 du cockpit Focus : atelier Flash-Quiz de 60 s
import { withLocalization } from '../../i18n/withLocalization.jsx'
import { Link } from 'react-router-dom'
import { QUIZ_QUESTION_COUNT, OPTION_LETTERS } from './focusUtils.js'

function FocusQuizTab({
  bestScoreDisplay,
  currentQuestion,
  handleAdvanceQuiz,
  handleRestartQuiz,
  handleSelectQuizOption,
  handleToggleQuizTimedMode,
  quizAiPrompt,
  quizContextCourseSubject,
  quizCorrectCount,
  quizDeck,
  quizPhase,
  quizQuestions,
  quizStats,
  quizSummaryMessage,
  quizTimeLeft,
  quizTimedMode,
  quizTimedOut,
  safeQuizIdx,
  selectedAnswerIdx,
}) {
  return (
    <div
      className="home-flashquiz-box d-flex flex-column gap-3"
      role="tabpanel"
      aria-label="Atelier Flash-Quiz 60 secondes"
    >
      <div className="home-flashquiz-top">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Link
            to={`/ressources?sujet=${encodeURIComponent(quizContextCourseSubject)}&fromHome=focus`}
            state={{ fromHome: true, returnSection: 'home-section-focus' }}
            className="badge-categorie text-decoration-none"
            aria-label={`Ouvrir le cours ${quizContextCourseSubject} (${quizDeck.matchedContextLabel || 'Mix informatique complet'})`}
          >
            {quizDeck.matchedContextLabel || 'Mix informatique complet'}
          </Link>
          <span className="text-subtle-skillup small tabular-nums">
            Meilleur : {bestScoreDisplay}/{quizQuestions.length || QUIZ_QUESTION_COUNT}
          </span>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="bklit-subtab-btn"
            onClick={handleToggleQuizTimedMode}
            aria-pressed={quizTimedMode}
          >
            {quizTimedMode ? 'Chrono 60s' : 'Mode libre'}
          </button>
          {quizTimedMode && (
            <span
              className={`home-flashquiz-timer tabular-nums ${quizTimeLeft <= 15 && quizPhase === 'playing' ? 'is-urgent' : ''}`}
              aria-live="off"
            >
              <i className="bi bi-stopwatch" aria-hidden="true"></i>
              <span>{quizTimeLeft}s</span>
            </span>
          )}
        </div>
      </div>

      {quizPhase === 'playing' && currentQuestion ? (
        <>
          <div>
            <div className="d-flex align-items-center justify-content-between gap-2 mb-1 small">
              <span className="text-subtle-skillup tabular-nums fw-semibold">
                Question {safeQuizIdx + 1} / {quizQuestions.length}
              </span>
              <Link
                to={`/ressources?sujet=${encodeURIComponent(currentQuestion.axisLabel)}&fromHome=focus`}
                state={{ fromHome: true, returnSection: 'home-section-focus' }}
                className="link-accent fw-semibold"
                title={`Ouvrir le cours ${currentQuestion.axisLabel}`}
              >
                <span>{currentQuestion.axisLabel}</span>
                <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
              </Link>
            </div>
            <div className="home-flashquiz-progress" aria-hidden="true">
              <div
                className="home-flashquiz-progress-fill"
                style={{
                  width: `${Math.round(((safeQuizIdx + 1) / Math.max(1, quizQuestions.length)) * 100)}%`,
                }}
              ></div>
            </div>
          </div>

          <h3 className="h6 fw-bold mb-0">{currentQuestion.question}</h3>

          <div className="d-flex flex-column gap-2">
            {currentQuestion.options.map((optionText, optPos) => {
              const isAnswered = selectedAnswerIdx !== null
              const isCorrectOpt = optPos === currentQuestion.correctIndex
              const isChosenOpt = optPos === selectedAnswerIdx

              let stateClass = ''
              if (isAnswered) {
                if (isCorrectOpt) {
                  stateClass = 'is-correct'
                } else if (isChosenOpt) {
                  stateClass = 'is-wrong'
                } else {
                  stateClass = 'is-muted'
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-opt-${optPos}`}
                  type="button"
                  className={`home-flashquiz-option ${stateClass}`}
                  onClick={() => handleSelectQuizOption(optPos)}
                  disabled={isAnswered}
                >
                  <span className="badge-categorie flex-shrink-0 tabular-nums">
                    {OPTION_LETTERS[optPos] || optPos + 1}
                  </span>
                  <span className="flex-grow-1">{optionText}</span>
                  {isAnswered && isCorrectOpt && (
                    <i
                      className="bi bi-check-circle-fill flex-shrink-0"
                      aria-hidden="true"
                    ></i>
                  )}
                  {isAnswered && isChosenOpt && !isCorrectOpt && (
                    <i
                      className="bi bi-exclamation-circle-fill flex-shrink-0"
                      aria-hidden="true"
                    ></i>
                  )}
                </button>
              )
            })}
          </div>

          {selectedAnswerIdx !== null && (
            <div className="d-flex flex-column gap-2">
              <div className="home-flashquiz-explain" role="status" aria-live="polite">
                {currentQuestion.explanation}
              </div>
              <div className="d-flex justify-content-end">
                <button
                  type="button"
                  className="btn-skillup btn-sm-pill"
                  onClick={handleAdvanceQuiz}
                >
                  <span>
                    {safeQuizIdx + 1 < quizQuestions.length
                      ? 'Question suivante'
                      : 'Voir le bilan'}
                  </span>
                  <i className="bi bi-arrow-right" aria-hidden="true"></i>
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="home-flashquiz-summary">
          {quizTimedOut && (
            <div className="eyebrow text-accent mb-1">Temps écoulé (60 s)</div>
          )}
          <div className="display-6 fw-bold tabular-nums mb-1">
            <span className="text-accent">{quizCorrectCount}</span> /{' '}
            {quizQuestions.length || QUIZ_QUESTION_COUNT}
          </div>
          <p className="text-muted-skillup small mb-2">{quizSummaryMessage}</p>
          <div className="text-subtle-skillup small tabular-nums mb-3">
            {quizStats.totalPlayed} série{quizStats.totalPlayed > 1 ? 's' : ''} jouée
            {quizStats.totalPlayed > 1 ? 's' : ''} · Meilleur score : {bestScoreDisplay}/
            {quizQuestions.length || QUIZ_QUESTION_COUNT}
          </div>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            <button
              type="button"
              className="btn-skillup btn-sm-pill"
              onClick={handleRestartQuiz}
            >
              <i className="bi bi-arrow-repeat" aria-hidden="true"></i>
              <span>Nouvelle série (Rejouer)</span>
            </button>
            <Link
              to="/assistant"
              state={{ initialPrompt: quizAiPrompt }}
              className="btn-glass btn-sm-pill"
            >
              <i className="bi bi-stars" aria-hidden="true"></i>
              <span>Quiz complet IA</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

const LocalizedFocusQuizTab = withLocalization(FocusQuizTab)

export default LocalizedFocusQuizTab
