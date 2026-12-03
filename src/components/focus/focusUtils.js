// Constantes et petites fonctions du cockpit Focus de l'accueil (HomeFocusAnalytics)
// Valeurs initiales stables hors composant pour éviter les re-exécutions inutiles de useLocalStorage
export const EMPTY_FOCUS_SESSIONS = []

export const DEFAULT_QUIZ_STATS = {
  bestScore: 0,
  totalPlayed: 0,
  totalCorrect: 0,
  totalQuestions: 0,
  lastPlayedDate: '',
}

export const FOCUS_PRESETS = [
  { key: 'focus', label: 'Focus', minutes: 25 },
  { key: 'deep', label: 'Deep', minutes: 50 },
  { key: 'sprint', label: 'Sprint', minutes: 15 },
  { key: 'pause', label: 'Pause', minutes: 5 },
]

export const QUIZ_DURATION_SEC = 60
export const QUIZ_QUESTION_COUNT = 5
export const OPTION_LETTERS = ['A', 'B', 'C', 'D']
export const MAX_SQUIRCLE_BLOCKS = 6
export const RADAR_RINGS = [0.33, 0.66, 1]
export const GAUGE_TICK_DEGREES = [180, 165, 150, 135, 120, 105, 90, 75, 60, 45, 30, 15, 0]

// Retourne la date locale au format ISO "YYYY-MM-DD" sans décalage UTC
export function toLocalIsoDate(dateInput = new Date()) {
  const safe =
    dateInput instanceof Date && !Number.isNaN(dateInput.getTime()) ? dateInput : new Date()
  const year = String(safe.getFullYear()).padStart(4, '0')
  const month = String(safe.getMonth() + 1).padStart(2, '0')
  const day = String(safe.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Formate un nombre de secondes en "MM:SS"
export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

// Génère un identifiant unique pour une session Focus enregistrée
export function createSessionId() {
  return `focus-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

// Joue un carillon synthétique doux à 2 notes (523 Hz -> 659 Hz) via Web Audio API, zéro fichier externe
export function playFocusChime() {
  if (typeof window === 'undefined') {
    return
  }
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) {
      return
    }
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const notes = [
      { freq: 523.25, offset: 0, duration: 0.28 },
      { freq: 659.25, offset: 0.22, duration: 0.44 },
    ]
    for (const note of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(note.freq, now + note.offset)
      gain.gain.setValueAtTime(0.0001, now + note.offset)
      gain.gain.exponentialRampToValueAtTime(0.11, now + note.offset + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.offset + note.duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + note.offset)
      osc.stop(now + note.offset + note.duration + 0.02)
    }
    setTimeout(() => {
      try {
        if (ctx.state !== 'closed') {
          const closeResult = ctx.close()
          if (closeResult && typeof closeResult.catch === 'function') {
            closeResult.catch(() => {})
          }
        }
      } catch {
        // Contexte audio déjà fermé
      }
    }, 950)
  } catch {
    // Web Audio bloqué ou indisponible
  }
}

// Active un élément SVG interactif au clavier (Entrée ou Espace)
export function handleSvgKeyDown(event, onActivate) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    onActivate()
  }
}
