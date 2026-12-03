import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import useLocalStorage from '../hooks/useLocalStorage.js'
import { STORAGE_KEYS } from '../utils/constants.js'
import {
  formatDate,
  formatRelativeDays,
  getCompetencyRadarData,
  getDaysUntil,
  getFavoriteDomainBreakdown,
  getFocusStreak,
  getUpcomingTasks,
  getWeeklyFocusSeries,
  getWeeklyTaskLoad,
  sanitizeFlashQuizStats,
  sanitizeFocusSessions,
} from '../utils/helpers.js'
import { pickFlashQuizQuestions } from '../data/flashQuizBank.js'
import {
  EMPTY_FOCUS_SESSIONS,
  DEFAULT_QUIZ_STATS,
  FOCUS_PRESETS,
  QUIZ_DURATION_SEC,
  QUIZ_QUESTION_COUNT,
  toLocalIsoDate,
  createSessionId,
  playFocusChime,
} from './focus/focusUtils.js'
import FocusHalfRingGauge from './focus/FocusHalfRingGauge.jsx'
import FocusQuizTab from './focus/FocusQuizTab.jsx'
import FocusRadarTab from './focus/FocusRadarTab.jsx'
import FocusChargeTab from './focus/FocusChargeTab.jsx'

// Section ◇ 03 : Cockpit Focus Pomodoro, Analytics Bklit 7j, Radar Compétences & Flash-Quiz 60s
function HomeFocusAnalytics({
  favoris = [],
  taches = [],
  referenceDate,
  onToggleStatus,
  controllerRef,
}) {
  const selectUid = useId().replace(/:/g, '')
  const taskSelectId = `home-focus-task-select-${selectUid}`
  const [fallbackDate] = useState(() => new Date())
  const effectiveReferenceDate =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate
      : fallbackDate

  // Persistance localStorage validée par sanitizers purs
  const [sessions, setSessions] = useLocalStorage(
    STORAGE_KEYS.FOCUS_SESSIONS,
    EMPTY_FOCUS_SESSIONS,
    sanitizeFocusSessions,
  )
  const [quizStats, setQuizStats] = useLocalStorage(
    STORAGE_KEYS.FLASH_QUIZ_STATS,
    DEFAULT_QUIZ_STATS,
    sanitizeFlashQuizStats,
  )

  // État du Minuteur Focus Pomodoro / Deep Work
  const [presetKey, setPresetKey] = useState('focus')
  const [remainingSec, setRemainingSec] = useState(25 * 60)
  const [timerStatus, setTimerStatus] = useState('idle') // 'idle' | 'running' | 'paused' | 'done'
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [selectedTaskChoice, setSelectedTaskChoice] = useState('') // '' = auto 1ère tâche, '__free__' = libre, ou id
  const [timerAnnouncement, setTimerAnnouncement] = useState('')

  const endAtRef = useRef(null)
  const completionGuardRef = useRef(false)
  const startPauseBtnRef = useRef(null)

  // État du Volet Droit (3 onglets : charge | radar | quiz)
  const [activeTab, setActiveTab] = useState('charge')
  const [chargeView, setChargeView] = useState('tasks') // 'tasks' | 'focus'
  const [selectedTaskDayIdx, setSelectedTaskDayIdx] = useState(0)
  const [selectedFocusDayIdx, setSelectedFocusDayIdx] = useState(6)
  const [selectedRadarKey, setSelectedRadarKey] = useState('web')

  // État de l'Atelier Flash-Quiz 60s
  const [quizSeed, setQuizSeed] = useState(0)
  const [quizTimedMode, setQuizTimedMode] = useState(true)
  const [quizTimeLeft, setQuizTimeLeft] = useState(QUIZ_DURATION_SEC)
  const [quizQuestionIdx, setQuizQuestionIdx] = useState(0)
  const [selectedAnswerIdx, setSelectedAnswerIdx] = useState(null)
  const [quizCorrectCount, setQuizCorrectCount] = useState(0)
  const [quizPhase, setQuizPhase] = useState('playing') // 'playing' | 'summary'
  const [quizTimedOut, setQuizTimedOut] = useState(false)

  const quizEndAtRef = useRef(null)
  const quizRecordedRef = useRef(false)

  // Données dérivées au rendu (zéro setState dans useEffect)
  const upcomingTasks = getUpcomingTasks(taches, 20)
  const activePreset = FOCUS_PRESETS.find((preset) => preset.key === presetKey) || FOCUS_PRESETS[0]
  const totalSec = activePreset.minutes * 60

  let selectedTask = null
  if (selectedTaskChoice === '__free__') {
    selectedTask = null
  } else if (selectedTaskChoice) {
    selectedTask =
      upcomingTasks.find((taskItem) => taskItem.id === selectedTaskChoice) ||
      upcomingTasks[0] ||
      null
  } else {
    selectedTask = upcomingTasks[0] || null
  }

  const selectedTaskId = selectedTask ? selectedTask.id : ''
  const selectedTaskTitle = selectedTask ? selectedTask.title : ''
  const taskSelectValue = selectedTask ? selectedTask.id : '__free__'

  const focusStreak = getFocusStreak(sessions, effectiveReferenceDate)
  const weeklyTaskLoad = getWeeklyTaskLoad(taches, effectiveReferenceDate)
  const weeklyFocusSeries = getWeeklyFocusSeries(sessions, effectiveReferenceDate)
  const favoriteDomains = getFavoriteDomainBreakdown(favoris, 4)
  const radarAxes = getCompetencyRadarData(favoris, taches, sessions)

  const safeTaskDayIdx =
    selectedTaskDayIdx >= 0 && selectedTaskDayIdx < weeklyTaskLoad.days.length
      ? selectedTaskDayIdx
      : 0
  const inspectedTaskDay = weeklyTaskLoad.days[safeTaskDayIdx] || null

  const safeFocusDayIdx =
    selectedFocusDayIdx >= 0 && selectedFocusDayIdx < weeklyFocusSeries.length
      ? selectedFocusDayIdx
      : Math.max(0, weeklyFocusSeries.length - 1)
  const inspectedFocusDay = weeklyFocusSeries[safeFocusDayIdx] || null

  let weeklyFocusTotalMin = 0
  for (const focusDay of weeklyFocusSeries) {
    weeklyFocusTotalMin += focusDay.minutes
  }

  const selectedAxis =
    radarAxes.find((axisItem) => axisItem.key === selectedRadarKey) || radarAxes[0] || null

  const quizDeck = pickFlashQuizQuestions(taches, favoris, QUIZ_QUESTION_COUNT, quizSeed)
  const quizQuestions = Array.isArray(quizDeck?.questions) ? quizDeck.questions : []
  const safeQuizIdx =
    quizQuestionIdx >= 0 && quizQuestionIdx < quizQuestions.length ? quizQuestionIdx : 0
  const currentQuestion = quizQuestions[safeQuizIdx] || null
  const quizContextCourseSubject =
    (quizDeck?.matchedContextLabel?.includes('favoris') && favoriteDomains[0]?.courseSubject) ||
    currentQuestion?.axisLabel ||
    selectedAxis?.courseSubject ||
    'Science informatique'
  const bestScoreDisplay = Math.min(
    Math.max(1, quizQuestions.length || QUIZ_QUESTION_COUNT),
    quizStats.bestScore,
  )

  // Méthode impérative non destructive exposée au bouton "Session Focus" du Hero
  useImperativeHandle(
    controllerRef,
    () => ({
      focusAndStart() {
        if (timerStatus !== 'running') {
          if (timerStatus === 'done' || remainingSec <= 0) {
            const focusDurationSec = 25 * 60
            completionGuardRef.current = false
            endAtRef.current = Date.now() + focusDurationSec * 1000
            setPresetKey('focus')
            setRemainingSec(focusDurationSec)
            setTimerStatus('running')
            setTimerAnnouncement('Session Focus de 25 minutes démarrée.')
          } else {
            completionGuardRef.current = false
            endAtRef.current = Date.now() + remainingSec * 1000
            setTimerStatus('running')
            setTimerAnnouncement(`Session ${activePreset.label} démarrée.`)
          }
        }
        startPauseBtnRef.current?.focus({ preventScroll: true })
      },
    }),
    [timerStatus, remainingSec, activePreset.label],
  )

  // Horloge Focus sans dérive (250 ms recalibrée sur Date.now())
  useEffect(() => {
    if (timerStatus !== 'running' || !endAtRef.current) {
      return undefined
    }
    const intervalId = setInterval(() => {
      if (!endAtRef.current) {
        clearInterval(intervalId)
        return
      }
      const nextRemaining = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000))
      setRemainingSec(nextRemaining)
      if (nextRemaining <= 0) {
        clearInterval(intervalId)
        endAtRef.current = null
        if (!completionGuardRef.current) {
          completionGuardRef.current = true
          const recordedMinutes = Math.max(1, Math.min(240, activePreset.minutes))
          const completedSession = {
            id: createSessionId(),
            date: toLocalIsoDate(new Date()),
            minutes: recordedMinutes,
            mode: activePreset.key,
            taskId: selectedTaskId,
            taskTitle: selectedTaskTitle,
          }
          setSessions((prev) => sanitizeFocusSessions([...prev, completedSession]))
          setTimerStatus('done')
          setTimerAnnouncement(
            `Session ${activePreset.label} de ${recordedMinutes} minutes terminée et enregistrée.`,
          )
          if (soundEnabled) {
            playFocusChime()
          }
        }
      }
    }, 250)

    return () => clearInterval(intervalId)
  }, [
    timerStatus,
    activePreset.key,
    activePreset.label,
    activePreset.minutes,
    selectedTaskId,
    selectedTaskTitle,
    soundEnabled,
    setSessions,
  ])

  // Horloge 60s du Flash-Quiz (active uniquement lorsque l'onglet Quiz est ouvert en mode Chrono)
  useEffect(() => {
    if (
      activeTab !== 'quiz' ||
      !quizTimedMode ||
      quizPhase !== 'playing' ||
      !quizEndAtRef.current
    ) {
      return undefined
    }
    const tickId = setInterval(() => {
      if (!quizEndAtRef.current) {
        clearInterval(tickId)
        return
      }
      const nextLeft = Math.max(0, Math.ceil((quizEndAtRef.current - Date.now()) / 1000))
      setQuizTimeLeft(nextLeft)
      if (nextLeft <= 0) {
        clearInterval(tickId)
        quizEndAtRef.current = null
        if (!quizRecordedRef.current) {
          quizRecordedRef.current = true
          const totalQ = Math.max(1, quizQuestions.length)
          setQuizTimedOut(true)
          setQuizPhase('summary')
          setQuizStats((prev) =>
            sanitizeFlashQuizStats({
              bestScore: Math.max(prev.bestScore, quizCorrectCount),
              totalPlayed: prev.totalPlayed + 1,
              totalCorrect: prev.totalCorrect + quizCorrectCount,
              totalQuestions: prev.totalQuestions + totalQ,
              lastPlayedDate: toLocalIsoDate(new Date()),
            }),
          )
        }
      }
    }, 250)

    return () => clearInterval(tickId)
  }, [
    activeTab,
    quizTimedMode,
    quizPhase,
    quizCorrectCount,
    quizQuestions.length,
    setQuizStats,
  ])

  // Actions du Minuteur Focus
  function handleSelectPreset(preset) {
    endAtRef.current = null
    completionGuardRef.current = false
    setPresetKey(preset.key)
    setRemainingSec(preset.minutes * 60)
    setTimerStatus('idle')
    setTimerAnnouncement(`Mode ${preset.label} sélectionné (${preset.minutes} minutes).`)
  }

  function handleToggleStartPause() {
    if (timerStatus === 'running') {
      const exactRemaining = endAtRef.current
        ? Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000))
        : remainingSec
      endAtRef.current = null
      setRemainingSec(exactRemaining)
      setTimerStatus('paused')
      setTimerAnnouncement('Minuteur mis en pause.')
      return
    }
    const startFromSec = timerStatus === 'done' || remainingSec <= 0 ? totalSec : remainingSec
    completionGuardRef.current = false
    endAtRef.current = Date.now() + startFromSec * 1000
    setRemainingSec(startFromSec)
    setTimerStatus('running')
    setTimerAnnouncement(`Session ${activePreset.label} en cours.`)
  }

  function handleResetTimer() {
    endAtRef.current = null
    completionGuardRef.current = false
    setRemainingSec(totalSec)
    setTimerStatus('idle')
    setTimerAnnouncement('Minuteur réinitialisé.')
  }

  function handleValidateSessionNow() {
    const currentLeft =
      timerStatus === 'running' && endAtRef.current
        ? Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000))
        : remainingSec
    const elapsedSec = Math.max(0, totalSec - currentLeft)
    const minutesToLog =
      timerStatus === 'idle' || elapsedSec < 30
        ? activePreset.minutes
        : Math.max(1, Math.min(240, Math.round(elapsedSec / 60)))

    endAtRef.current = null
    completionGuardRef.current = true
    setRemainingSec(0)
    setTimerStatus('done')

    const loggedSession = {
      id: createSessionId(),
      date: toLocalIsoDate(new Date()),
      minutes: minutesToLog,
      mode: activePreset.key,
      taskId: selectedTaskId,
      taskTitle: selectedTaskTitle,
    }
    setSessions((prev) => sanitizeFocusSessions([...prev, loggedSession]))
    setTimerAnnouncement(
      `Session ${activePreset.label} de ${minutesToLog} minutes validée et ajoutée à ton suivi.`,
    )
    if (soundEnabled) {
      playFocusChime()
    }
  }

  // Lance immédiatement 25 min sur une tâche précise (appelé par la recommandation intelligente)
  function handleLaunchFocusOnTask(targetTask) {
    const focusSec = 25 * 60
    completionGuardRef.current = false
    endAtRef.current = Date.now() + focusSec * 1000
    if (targetTask?.id) {
      setSelectedTaskChoice(targetTask.id)
    }
    setPresetKey('focus')
    setRemainingSec(focusSec)
    setTimerStatus('running')
    setTimerAnnouncement(
      targetTask?.title
        ? `Session Focus de 25 minutes lancée sur ${targetTask.title}.`
        : 'Session Focus de 25 minutes lancée.',
    )
    startPauseBtnRef.current?.focus({ preventScroll: true })
  }

  // Changement d'onglet droit avec pause / reprise propre du chrono 60s
  function handleSwitchAnalyticsTab(nextTab) {
    if (nextTab === activeTab) {
      return
    }
    if (activeTab === 'quiz' && quizTimedMode && quizPhase === 'playing' && quizEndAtRef.current) {
      const frozen = Math.max(0, Math.ceil((quizEndAtRef.current - Date.now()) / 1000))
      quizEndAtRef.current = null
      setQuizTimeLeft(frozen)
    }
    if (nextTab === 'quiz' && quizTimedMode && quizPhase === 'playing' && quizTimeLeft > 0) {
      quizEndAtRef.current = Date.now() + quizTimeLeft * 1000
    }
    setActiveTab(nextTab)
  }

  // Bascule Chrono 60s / Mode Libre dans le Flash-Quiz
  function handleToggleQuizTimedMode() {
    if (quizTimedMode) {
      if (quizEndAtRef.current) {
        const frozen = Math.max(0, Math.ceil((quizEndAtRef.current - Date.now()) / 1000))
        quizEndAtRef.current = null
        setQuizTimeLeft(frozen)
      }
      setQuizTimedMode(false)
      return
    }
    const nextSec = quizTimeLeft > 0 ? quizTimeLeft : QUIZ_DURATION_SEC
    setQuizTimeLeft(nextSec)
    if (quizPhase === 'playing') {
      quizEndAtRef.current = Date.now() + nextSec * 1000
    }
    setQuizTimedMode(true)
  }

  // Réponse à une question du Flash-Quiz
  function handleSelectQuizOption(optionPos) {
    if (!currentQuestion || selectedAnswerIdx !== null || quizPhase !== 'playing') {
      return
    }
    setSelectedAnswerIdx(optionPos)
    if (optionPos === currentQuestion.correctIndex) {
      setQuizCorrectCount((prev) => prev + 1)
    }
    // Met le chrono en pause une fois la dernière question répondue pour laisser lire l'explication
    if (safeQuizIdx + 1 >= quizQuestions.length && quizEndAtRef.current) {
      const frozen = Math.max(0, Math.ceil((quizEndAtRef.current - Date.now()) / 1000))
      quizEndAtRef.current = null
      setQuizTimeLeft(frozen)
    }
  }

  // Passe à la question suivante ou affiche le bilan final avec sauvegarde localStorage
  function handleAdvanceQuiz() {
    if (safeQuizIdx + 1 < quizQuestions.length) {
      setQuizQuestionIdx(safeQuizIdx + 1)
      setSelectedAnswerIdx(null)
      return
    }
    quizEndAtRef.current = null
    setQuizTimedOut(false)
    setQuizPhase('summary')
    if (!quizRecordedRef.current) {
      quizRecordedRef.current = true
      const totalQ = Math.max(1, quizQuestions.length)
      setQuizStats((prev) =>
        sanitizeFlashQuizStats({
          bestScore: Math.max(prev.bestScore, quizCorrectCount),
          totalPlayed: prev.totalPlayed + 1,
          totalCorrect: prev.totalCorrect + quizCorrectCount,
          totalQuestions: prev.totalQuestions + totalQ,
          lastPlayedDate: toLocalIsoDate(new Date()),
        }),
      )
    }
  }

  // Redémarre une nouvelle série de 5 questions en incrémentant la graine
  function handleRestartQuiz() {
    quizRecordedRef.current = false
    setQuizSeed((prev) => prev + 1)
    setQuizQuestionIdx(0)
    setSelectedAnswerIdx(null)
    setQuizCorrectCount(0)
    setQuizTimedOut(false)
    setQuizTimeLeft(QUIZ_DURATION_SEC)
    setQuizPhase('playing')
    quizEndAtRef.current = quizTimedMode ? Date.now() + QUIZ_DURATION_SEC * 1000 : null
  }

  // Calcul de la recommandation intelligente en pied du volet droit
  const overdueTask =
    upcomingTasks.find((taskItem) => {
      const days = getDaysUntil(taskItem.dueDate, effectiveReferenceDate)
      return days !== null && days < 0
    }) || null

  const weakestAxis = radarAxes.toSorted((a, b) => a.score - b.score)[0] || null

  const quizAiPrompt = selectedTask
    ? `/quiz ${selectedTask.title}`
    : selectedAxis
      ? selectedAxis.recommendedPrompt
      : '/quiz Les fondamentaux du développement web, SQL et algorithmique'

  let quizSummaryMessage = 'Bonne mise en jambe ! Relance une série pour ancrer ces notions.'
  if (quizCorrectCount >= 4) {
    quizSummaryMessage = 'Excellent réflexe ! Tu maîtrises solidement ces fondamentaux.'
  } else if (quizCorrectCount >= 2) {
    quizSummaryMessage = 'Bon rythme ! Encore une série express pour viser le sans-faute.'
  }

  const selectedTaskDueDays = selectedTask
    ? getDaysUntil(selectedTask.dueDate, effectiveReferenceDate)
    : null
  const selectedTaskDueLabel = selectedTask ? formatRelativeDays(selectedTaskDueDays) : ''

  return (
    <section
      id="home-section-focus"
      aria-label="Cockpit Focus, analytique et entraînement Flash-Quiz"
      className="home-focus-section mb-5"
    >
      {/* En-tête de chapitre ◇ 03 */}
      <div className="mb-3">
        <div className="home-chapter-tag mb-2">
          <span className="home-chapter-diamond" aria-hidden="true">
            ◇
          </span>
          <span className="tabular-nums">03</span>
          <span>· COCKPIT FOCUS, ANALYTICS &amp; ENTRAÎNEMENT</span>
        </div>
        <h2 className="h3 fw-bold mb-1">
          Pilote tes révisions <span className="text-accent">en temps réel</span>
        </h2>
        <p className="text-muted-skillup small mb-0">
          Lance un cycle Pomodoro synchronisé avec tes tâches, visualise ta charge sur 7 jours et
          teste tes réflexes en 60 secondes.
        </p>
      </div>

      {/* Grille Bento Bootstrap 2 volets */}
      <div className="row g-4 align-items-stretch">
        {/* Volet Gauche : Minuteur Focus Pomodoro & Deep Work */}
        <div className="col-12 col-xl-5">
          <section
            className="glass home-focus-panel h-100 d-flex flex-column gap-3"
            aria-label="Minuteur Focus Pomodoro et Deep Work"
          >
            <div className="home-focus-header">
              <div>
                <h3 className="h5 fw-bold mb-0">Session Focus</h3>
                <div className="text-subtle-skillup small">
                  Mode {activePreset.label} · {activePreset.minutes} min
                </div>
              </div>
              <button
                type="button"
                className={`home-focus-sound-btn ${soundEnabled ? '' : 'is-muted'}`}
                onClick={() => setSoundEnabled((prev) => !prev)}
                aria-pressed={soundEnabled}
                aria-label={
                  soundEnabled
                    ? 'Couper le carillon de fin de session'
                    : 'Activer le carillon de fin de session'
                }
                title={soundEnabled ? 'Carillon activé' : 'Carillon coupé'}
              >
                <i
                  className={`bi ${soundEnabled ? 'bi-volume-up' : 'bi-volume-mute'}`}
                  aria-hidden="true"
                ></i>
              </button>
            </div>

            {/* Sélecteur de tâche cible (repli dérivé au rendu, zéro setState dans useEffect) */}
            <div>
              <label htmlFor={taskSelectId} className="eyebrow d-block mb-1">
                Objectif de la session
              </label>
              <select
                id={taskSelectId}
                className="form-select skillup-input"
                value={taskSelectValue}
                onChange={(event) => setSelectedTaskChoice(event.target.value)}
                aria-label="Choisir une tâche cible pour la session Focus"
              >
                {upcomingTasks.map((taskItem) => {
                  const days = getDaysUntil(taskItem.dueDate, effectiveReferenceDate)
                  const rel = formatRelativeDays(days)
                  return (
                    <option key={taskItem.id} value={taskItem.id}>
                      {taskItem.title}
                      {rel ? ` — ${rel}` : ''}
                    </option>
                  )
                })}
                <option value="__free__">Session libre (sans tâche liée)</option>
              </select>
            </div>

            {/* 4 Presets de durée */}
            <div className="home-focus-presets" role="group" aria-label="Durées prédéfinies">
              {FOCUS_PRESETS.map((preset) => {
                const isActive = preset.key === activePreset.key
                return (
                  <button
                    key={preset.key}
                    type="button"
                    className={`home-focus-preset-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleSelectPreset(preset)}
                    aria-pressed={isActive}
                  >
                    <span className="d-block tabular-nums">{preset.minutes} min</span>
                    <span className="small opacity-75">{preset.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Jauge demi-anneau Bklit SVG */}
            <FocusHalfRingGauge
              remainingSec={remainingSec}
              totalSec={totalSec}
              status={timerStatus}
            />

            {/* Live region accessible pour les annonces du chrono */}
            <div className="visually-hidden" role="status" aria-live="polite">
              {timerAnnouncement}
            </div>

            {/* Boutons de contrôle */}
            <div className="home-focus-controls">
              <button
                ref={startPauseBtnRef}
                type="button"
                className="btn-skillup"
                onClick={handleToggleStartPause}
              >
                <i
                  className={`bi ${timerStatus === 'running' ? 'bi-pause-fill' : 'bi-play-fill'}`}
                  aria-hidden="true"
                ></i>
                <span>
                  {timerStatus === 'running'
                    ? 'Pause'
                    : timerStatus === 'paused'
                      ? 'Reprendre'
                      : 'Démarrer'}
                </span>
              </button>

              <button
                type="button"
                className="btn-glass"
                onClick={handleResetTimer}
                aria-label="Réinitialiser le minuteur"
              >
                <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
                <span>Réinitialiser</span>
              </button>

              <button
                type="button"
                className="btn-glass"
                onClick={handleValidateSessionNow}
                title="Enregistrer immédiatement cette session dans ton suivi Focus"
              >
                <i className="bi bi-check2-circle" aria-hidden="true"></i>
                <span>Valider la session</span>
              </button>
            </div>

            {/* Barre rapide de clôture si une vraie tâche en cours est ciblée */}
            {selectedTask && typeof onToggleStatus === 'function' && (
              <div className="home-focus-task-row">
                <div className="min-w-0 flex-grow-1">
                  <div className="small fw-semibold text-truncate" title={selectedTask.title}>
                    {selectedTask.title}
                  </div>
                  {(selectedTaskDueLabel || selectedTask.dueDate) && (
                    <div className="text-subtle-skillup small tabular-nums text-truncate">
                      {selectedTaskDueLabel}
                      {selectedTask.dueDate ? ` · ${formatDate(selectedTask.dueDate)}` : ''}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn-glass btn-sm-pill flex-shrink-0"
                  onClick={() => onToggleStatus(selectedTask.id)}
                >
                  <i className="bi bi-check2" aria-hidden="true"></i>
                  <span>Marquer terminée</span>
                </button>
              </div>
            )}

            {/* 3 micro-KPIs Focus en pied */}
            <div className="home-focus-kpis mt-auto">
              <div className="home-focus-kpi-tile">
                <div className="fw-bold tabular-nums text-accent">
                  {focusStreak.todayMinutes} min
                </div>
                <div className="text-subtle-skillup small">Aujourd&apos;hui</div>
              </div>
              <div className="home-focus-kpi-tile">
                <div className="fw-bold tabular-nums text-white">{focusStreak.totalSessions}</div>
                <div className="text-subtle-skillup small">
                  Session{focusStreak.totalSessions > 1 ? 's' : ''}
                </div>
              </div>
              <div className="home-focus-kpi-tile">
                <div className="fw-bold tabular-nums" style={{ color: 'var(--mint)' }}>
                  {focusStreak.streakDays} j
                </div>
                <div className="text-subtle-skillup small">Série</div>
              </div>
            </div>
          </section>
        </div>

        {/* Volet Droit : Switch 3 vues (Charge 7j / Radar Compétences / Flash-Quiz 60s) */}
        <div className="col-12 col-xl-7">
          <section
            className="glass home-focus-analytics-panel h-100 d-flex flex-column gap-3"
            aria-label="Analyses 7 jours, Radar des compétences et Flash-Quiz 60 secondes"
          >
            {/* En-tête + Switch 3 onglets */}
            <div className="home-focus-header">
              <div
                className="filter-pills"
                role="tablist"
                aria-label="Vues du cockpit analytique"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'charge'}
                  className={`filter-pill-btn ${activeTab === 'charge' ? 'is-active' : ''}`}
                  onClick={() => handleSwitchAnalyticsTab('charge')}
                >
                  <i className="bi bi-bar-chart-fill me-1" aria-hidden="true"></i>
                  <span>Charge 7j</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'radar'}
                  className={`filter-pill-btn ${activeTab === 'radar' ? 'is-active' : ''}`}
                  onClick={() => handleSwitchAnalyticsTab('radar')}
                >
                  <i className="bi bi-pentagon-half me-1" aria-hidden="true"></i>
                  <span>Radar Compétences</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'quiz'}
                  className={`filter-pill-btn ${activeTab === 'quiz' ? 'is-active' : ''}`}
                  onClick={() => handleSwitchAnalyticsTab('quiz')}
                >
                  <i className="bi bi-lightning-charge-fill me-1" aria-hidden="true"></i>
                  <span>Flash-Quiz 60s</span>
                </button>
              </div>
            </div>

            {/* ONGLET 1 : GRAPHIQUES BKLIT 7 JOURS */}
            {activeTab === 'charge' && (
              <FocusChargeTab
                chargeView={chargeView}
                favoriteDomains={favoriteDomains}
                inspectedFocusDay={inspectedFocusDay}
                inspectedTaskDay={inspectedTaskDay}
                onToggleStatus={onToggleStatus}
                safeFocusDayIdx={safeFocusDayIdx}
                safeTaskDayIdx={safeTaskDayIdx}
                setChargeView={setChargeView}
                setSelectedFocusDayIdx={setSelectedFocusDayIdx}
                setSelectedTaskDayIdx={setSelectedTaskDayIdx}
                weeklyFocusSeries={weeklyFocusSeries}
                weeklyFocusTotalMin={weeklyFocusTotalMin}
                weeklyTaskLoad={weeklyTaskLoad}
              />
            )}

            {/* ONGLET 2 : RADAR COMPÉTENCES & PARCOURS GUIDÉ */}
            {activeTab === 'radar' && selectedAxis && (
              <FocusRadarTab
                radarAxes={radarAxes}
                selectedAxis={selectedAxis}
                setSelectedRadarKey={setSelectedRadarKey}
              />
            )}

            {/* ONGLET 3 : ATELIER FLASH-QUIZ 60s INSTANTANÉ */}
            {activeTab === 'quiz' && (
              <FocusQuizTab
                bestScoreDisplay={bestScoreDisplay}
                currentQuestion={currentQuestion}
                handleAdvanceQuiz={handleAdvanceQuiz}
                handleRestartQuiz={handleRestartQuiz}
                handleSelectQuizOption={handleSelectQuizOption}
                handleToggleQuizTimedMode={handleToggleQuizTimedMode}
                quizAiPrompt={quizAiPrompt}
                quizContextCourseSubject={quizContextCourseSubject}
                quizCorrectCount={quizCorrectCount}
                quizDeck={quizDeck}
                quizPhase={quizPhase}
                quizQuestions={quizQuestions}
                quizStats={quizStats}
                quizSummaryMessage={quizSummaryMessage}
                quizTimeLeft={quizTimeLeft}
                quizTimedMode={quizTimedMode}
                quizTimedOut={quizTimedOut}
                safeQuizIdx={safeQuizIdx}
                selectedAnswerIdx={selectedAnswerIdx}
              />
            )}

            {/* Bandeau de recommandation intelligente en pied du volet droit */}
            <div className="home-focus-reco mt-auto">
              {overdueTask ? (
                <>
                  <div className="min-w-0 flex-grow-1">
                    <div className="eyebrow text-accent">Action recommandée</div>
                    <div className="small fw-semibold text-truncate" title={overdueTask.title}>
                      Lancer 25 min sur « {overdueTask.title} »
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-skillup btn-sm-pill flex-shrink-0"
                    onClick={() => handleLaunchFocusOnTask(overdueTask)}
                  >
                    <i className="bi bi-play-fill" aria-hidden="true"></i>
                    <span>Démarrer 25 min</span>
                  </button>
                </>
              ) : weakestAxis && weakestAxis.score < 35 ? (
                <>
                  <div className="min-w-0 flex-grow-1">
                    <div className="eyebrow text-accent">Prochaine étape Radar</div>
                    <div className="small fw-semibold text-truncate">
                      Renforce « {weakestAxis.label} » ({weakestAxis.score}/100) ou teste tes
                      réflexes.
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-2 flex-shrink-0">
                    <Link
                      to={weakestAxis.courseTo}
                      state={{ fromHome: true, returnSection: 'home-section-focus' }}
                      className="btn-glass btn-sm-pill"
                    >
                      <i className="bi bi-journal-richtext" aria-hidden="true"></i>
                      <span>Cours {weakestAxis.shortLabel}</span>
                    </Link>
                    {activeTab !== 'quiz' && (
                      <button
                        type="button"
                        className="btn-skillup btn-sm-pill"
                        onClick={() => handleSwitchAnalyticsTab('quiz')}
                      >
                        <i className="bi bi-lightning-charge-fill" aria-hidden="true"></i>
                        <span>Flash-Quiz 60s</span>
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="min-w-0 flex-grow-1">
                    <div className="eyebrow text-accent">Entraînement express</div>
                    <div className="small fw-semibold text-truncate">
                      Ancre tes notions avec un Flash-Quiz ciblé de 5 questions en 60 secondes.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-skillup btn-sm-pill flex-shrink-0"
                    onClick={() => {
                      if (activeTab === 'quiz') {
                        handleRestartQuiz()
                      } else {
                        handleSwitchAnalyticsTab('quiz')
                      }
                    }}
                  >
                    <i className="bi bi-lightning-charge-fill" aria-hidden="true"></i>
                    <span>{activeTab === 'quiz' ? 'Nouvelle série' : 'Lancer Flash-Quiz 60s'}</span>
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}

const LocalizedHomeFocusAnalytics = withLocalization(HomeFocusAnalytics)

export default LocalizedHomeFocusAnalytics

