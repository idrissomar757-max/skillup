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

// Durées par défaut et bornes réglables (boutons − / + du minuteur).
// min / max / step en minutes : la pause se règle minute par minute, les autres de 5 en 5.
export const FOCUS_PRESETS = [
  { key: 'focus', label: 'Focus', minutes: 25, min: 5, max: 90, step: 5 },
  { key: 'deep', label: 'Deep', minutes: 50, min: 15, max: 120, step: 5 },
  { key: 'sprint', label: 'Sprint', minutes: 15, min: 5, max: 45, step: 5 },
  { key: 'pause', label: 'Pause', minutes: 5, min: 1, max: 30, step: 1 },
]

// Durées par défaut { focus: 25, deep: 50, sprint: 15, pause: 5 } (référence stable pour useLocalStorage)
export const DEFAULT_FOCUS_DURATIONS = Object.freeze(
  Object.fromEntries(FOCUS_PRESETS.map((preset) => [preset.key, preset.minutes])),
)

// Valide les durées lues dans le localStorage : une valeur absente, non entière
// ou hors bornes reprend la durée par défaut du mode.
export function sanitizeFocusDurations(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  return Object.fromEntries(
    FOCUS_PRESETS.map((preset) => {
      const value = source[preset.key]
      const isValid = Number.isInteger(value) && value >= preset.min && value <= preset.max
      return [preset.key, isValid ? value : preset.minutes]
    }),
  )
}

// Nouvelle durée après un clic sur − (direction -1) ou + (direction +1), bornée au mode
export function stepFocusDuration(preset, currentMinutes, direction) {
  const next = currentMinutes + direction * preset.step
  return Math.min(preset.max, Math.max(preset.min, next))
}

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

// ─── Tic-tac du minuteur (Web Audio, aucun fichier son) ─────────────────────────
// Un seul contexte audio, créé et réveillé lors d'un clic (Démarrer) : les navigateurs
// bloquent le son tant que l'utilisateur n'a pas interagi avec la page.
let tickAudioContext = null

function getTickAudioContext() {
  if (typeof window === 'undefined') {
    return null
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) {
    return null
  }
  if (!tickAudioContext || tickAudioContext.state === 'closed') {
    tickAudioContext = new AudioCtx()
  }
  return tickAudioContext
}

// À appeler dans un gestionnaire de clic : autorise le tic-tac pour la suite de la session
export function unlockFocusAudio() {
  try {
    const ctx = getTickAudioContext()
    if (ctx && ctx.state === 'suspended') {
      const resumeResult = ctx.resume()
      if (resumeResult && typeof resumeResult.catch === 'function') {
        resumeResult.catch(() => {})
      }
    }
  } catch {
    // Web Audio bloqué ou indisponible : le minuteur fonctionne sans son
  }
}

// Joue un « tic » d'horloge très court et discret ; isTock donne un son un peu plus grave,
// pour alterner tic / tac d'une seconde à l'autre.
export function playClockTick(isTock = false) {
  try {
    const ctx = getTickAudioContext()
    if (!ctx || ctx.state !== 'running') {
      return
    }
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(isTock ? 1200 : 1600, now)
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(isTock ? 1200 : 1600, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.045)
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
