// Hook du minuteur Focus : état, horloge, sons et enregistrement des sessions.
// Avant, tout cela vivait dans HomeFocusAnalytics : quitter l'accueil démontait le composant
// et le décompte était perdu. Le hook est appelé une seule fois dans App, et son résultat
// est passé en props à Home (minuteur complet) et à FocusIsland (pastille des autres pages).
// Pas de Context : le cahier (§3) le réserve à la langue, pas aux données métier.
//
// Performance : App ne garde que ce qui change rarement (mode, statut, heure de fin, secondes
// restantes au moment d'une pause, tâche liée). Le décompte affiché chaque seconde est calculé
// par useFocusCountdown dans les seuls composants qui l'affichent (jauge, pastille) : le reste
// de l'application ne se réaffiche plus à chaque seconde. La fin de session est détectée par
// un seul setTimeout réglé sur l'heure de fin.
import { useEffect, useMemo, useRef, useState } from 'react'
import useLocalStorage from './useLocalStorage.js'
import { STORAGE_KEYS } from '../utils/constants.js'
import { sanitizeFocusSessions } from '../utils/helpers.js'
import {
  DEFAULT_FOCUS_DURATIONS,
  EMPTY_FOCUS_SESSIONS,
  createSessionId,
  playFocusChime,
  sanitizeFocusDurations,
  stepFocusDuration,
  toLocalIsoDate,
  unlockFocusAudio,
} from '../components/focus/focusUtils.js'
import {
  buildFocusPresets,
  computeRemainingSec,
  findFocusPreset,
  toSessionTask,
} from '../components/focus/focusTimerCore.js'

// Session enregistrée dans skillup_focus_sessions (durée bornée comme avant : 1 à 240 min)
function buildSessionRecord(preset, minutes, task) {
  return {
    id: createSessionId(),
    date: toLocalIsoDate(new Date()),
    minutes: Math.max(1, Math.min(240, minutes)),
    mode: preset.key,
    taskId: task ? task.id : '',
    taskTitle: task ? task.title : '',
  }
}

export default function useFocusTimer() {
  // Persistance localStorage validée par sanitizers purs
  const [sessions, setSessions] = useLocalStorage(
    STORAGE_KEYS.FOCUS_SESSIONS,
    EMPTY_FOCUS_SESSIONS,
    sanitizeFocusSessions,
  )
  // Durées choisies pour chaque mode (boutons − / +)
  const [focusDurations, setFocusDurations] = useLocalStorage(
    STORAGE_KEYS.FOCUS_DURATIONS,
    DEFAULT_FOCUS_DURATIONS,
    sanitizeFocusDurations,
  )

  const [presetKey, setPresetKey] = useState('focus')
  const [timerStatus, setTimerStatus] = useState('idle') // 'idle' | 'running' | 'paused' | 'done'
  // Heure de fin (Date.now() + durée) pendant le décompte, sinon null
  const [endAt, setEndAt] = useState(null)
  // Secondes restantes quand le minuteur ne tourne pas (durée complète, pause, 0 à la fin)
  const [pausedSec, setPausedSec] = useState(() => focusDurations.focus * 60)
  // Sons coupés par défaut : le minuteur continue sur toutes les pages, le tic-tac ne doit pas
  // surprendre (démo en salle). Le bouton haut-parleur de l'accueil les active.
  const [soundEnabled, setSoundEnabled] = useState(false)
  // Tâche liée à la session en cours ({ id, title }) ou null pour une session libre
  const [sessionTask, setSessionTask] = useState(null)
  // Dernière session terminée : 'auto' (fin du décompte) ou 'manual' (« Valider la session »)
  const [completion, setCompletion] = useState(null)
  const [announcement, setAnnouncement] = useState('')

  const completionGuardRef = useRef(false)

  // Fin de session : un seul setTimeout réglé sur l'heure de fin (pas de mise à jour par seconde)
  useEffect(() => {
    if (timerStatus !== 'running' || endAt === null) {
      return undefined
    }
    const preset = findFocusPreset(buildFocusPresets(focusDurations), presetKey)
    const timeoutId = setTimeout(() => {
      if (completionGuardRef.current) {
        return
      }
      completionGuardRef.current = true
      const record = buildSessionRecord(preset, preset.minutes, sessionTask)
      setSessions((prev) => sanitizeFocusSessions([...prev, record]))
      setEndAt(null)
      setPausedSec(0)
      setTimerStatus('done')
      setCompletion({ via: 'auto', label: preset.label, minutes: record.minutes })
      setAnnouncement(
        `Session ${preset.label} de ${record.minutes} minutes terminée et enregistrée.`,
      )
      if (soundEnabled) {
        playFocusChime()
      }
    }, Math.max(0, endAt - Date.now()))

    return () => clearTimeout(timeoutId)
  }, [timerStatus, endAt, presetKey, focusDurations, sessionTask, soundEnabled, setSessions])

  const timer = useMemo(() => {
    const presets = buildFocusPresets(focusDurations)
    const activePreset = findFocusPreset(presets, presetKey)
    const totalSec = activePreset.minutes * 60
    const focusMinutes = presets[0].minutes
    // La durée ne se règle pas pendant une session en cours ou en pause
    const canAdjustDuration = timerStatus === 'idle' || timerStatus === 'done'
    // Secondes restantes à l'instant de l'appel (lues au moment d'un clic, pas à chaque seconde)
    const remainingNow = () => computeRemainingSec({ timerStatus, endAt, pausedSec })

    // Lance le décompte à partir de startFromSec secondes
    function run(startFromSec, preset, announceText) {
      unlockFocusAudio()
      completionGuardRef.current = false
      setEndAt(Date.now() + startFromSec * 1000)
      setPresetKey(preset.key)
      setPausedSec(startFromSec)
      setTimerStatus('running')
      setCompletion(null)
      setAnnouncement(announceText)
    }

    // Arrête l'horloge et remet un mode à sa durée complète
    function stopAt(preset, announceText) {
      setEndAt(null)
      completionGuardRef.current = false
      setPresetKey(preset.key)
      setPausedSec(preset.minutes * 60)
      setTimerStatus('idle')
      setCompletion(null)
      setAnnouncement(announceText)
    }

    function selectPreset(key) {
      const preset = findFocusPreset(presets, key)
      stopAt(preset, `Mode ${preset.label} sélectionné (${preset.minutes} minutes).`)
    }

    // Démarrer / Pause / Reprendre. task : tâche liée, retenue seulement au démarrage d'une session
    function toggleStartPause(task) {
      if (timerStatus === 'running') {
        const exactRemaining = remainingNow()
        setEndAt(null)
        setPausedSec(exactRemaining)
        setTimerStatus('paused')
        setAnnouncement('Minuteur mis en pause.')
        return
      }
      const isNewSession = timerStatus === 'idle' || timerStatus === 'done' || pausedSec <= 0
      if (isNewSession && task !== undefined) {
        setSessionTask(toSessionTask(task))
      }
      const startFromSec = timerStatus === 'done' || pausedSec <= 0 ? totalSec : pausedSec
      run(startFromSec, activePreset, `Session ${activePreset.label} en cours.`)
    }

    function reset() {
      stopAt(activePreset, 'Minuteur réinitialisé.')
    }

    // « Valider la session » : enregistre le temps déjà passé (ou la durée complète si non démarrée)
    function validateNow(task) {
      const currentLeft = remainingNow()
      const elapsedSec = Math.max(0, totalSec - currentLeft)
      const minutesToLog =
        timerStatus === 'idle' || elapsedSec < 30 ? activePreset.minutes : Math.round(elapsedSec / 60)
      const linkedTask = task !== undefined ? toSessionTask(task) : sessionTask
      const record = buildSessionRecord(activePreset, minutesToLog, linkedTask)

      setEndAt(null)
      completionGuardRef.current = true
      setPausedSec(0)
      setTimerStatus('done')
      setSessions((prev) => sanitizeFocusSessions([...prev, record]))
      setCompletion({ via: 'manual', label: activePreset.label, minutes: record.minutes })
      setAnnouncement(
        `Session ${activePreset.label} de ${record.minutes} minutes validée et ajoutée à ton suivi.`,
      )
      if (soundEnabled) {
        playFocusChime()
      }
    }

    // Boutons − / + : change la durée du mode sélectionné (minuteur arrêté uniquement)
    function adjustDuration(direction) {
      if (!canAdjustDuration) {
        return
      }
      const nextMinutes = stepFocusDuration(activePreset, activePreset.minutes, direction)
      if (nextMinutes === activePreset.minutes) {
        return
      }
      setFocusDurations((prev) =>
        sanitizeFocusDurations({ ...prev, [activePreset.key]: nextMinutes }),
      )
      stopAt(
        { ...activePreset, minutes: nextMinutes },
        `Mode ${activePreset.label} réglé sur ${nextMinutes} minutes.`,
      )
    }

    // Remet la durée par défaut du mode sélectionné
    function resetDuration() {
      const defaultMinutes = DEFAULT_FOCUS_DURATIONS[activePreset.key]
      if (!canAdjustDuration || activePreset.minutes === defaultMinutes) {
        return
      }
      setFocusDurations((prev) =>
        sanitizeFocusDurations({ ...prev, [activePreset.key]: defaultMinutes }),
      )
      stopAt(
        { ...activePreset, minutes: defaultMinutes },
        `Mode ${activePreset.label} remis à ${defaultMinutes} minutes.`,
      )
    }

    // Lance tout de suite une session Focus complète (recommandation de l'accueil)
    function startFocus(task) {
      const focusPreset = presets[0]
      setSessionTask(toSessionTask(task))
      run(
        focusMinutes * 60,
        focusPreset,
        task?.title
          ? `Session Focus de ${focusMinutes} minutes lancée sur ${task.title}.`
          : `Session Focus de ${focusMinutes} minutes lancée.`,
      )
    }

    // Bouton « Session Focus » du haut de l'accueil : reprend la session, ou en lance une nouvelle
    function focusAndStart(task) {
      if (timerStatus === 'running') {
        return
      }
      if (timerStatus === 'done' || pausedSec <= 0) {
        setSessionTask(toSessionTask(task))
        run(focusMinutes * 60, presets[0], `Session Focus de ${focusMinutes} minutes démarrée.`)
        return
      }
      if (timerStatus === 'idle') {
        setSessionTask(toSessionTask(task))
      }
      run(pausedSec, activePreset, `Session ${activePreset.label} démarrée.`)
    }

    return {
      // État
      sessions,
      presets,
      activePreset,
      totalSec,
      focusMinutes,
      timerStatus,
      // Pour useFocusCountdown : le décompte affiché se calcule à partir de ces deux valeurs
      endAt,
      pausedSec,
      canAdjustDuration,
      soundEnabled,
      sessionTask,
      completion,
      announcement,
      // Actions
      selectPreset,
      toggleStartPause,
      reset,
      validateNow,
      adjustDuration,
      resetDuration,
      startFocus,
      focusAndStart,
      linkTask: (task) => setSessionTask(toSessionTask(task)),
      toggleSound: () => setSoundEnabled((prev) => !prev),
      dismissCompletion: () => setCompletion(null),
    }
  }, [
    sessions,
    setSessions,
    focusDurations,
    setFocusDurations,
    presetKey,
    endAt,
    pausedSec,
    timerStatus,
    soundEnabled,
    sessionTask,
    completion,
    announcement,
  ])

  return timer
}
