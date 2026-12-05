// Fonctions pures du minuteur Focus, utilisées par le hook useFocusTimer (src/hooks).
import { FOCUS_PRESETS } from './focusUtils.js'

// Les 4 modes avec la durée réglée par l'étudiant (à la place de la durée par défaut)
export function buildFocusPresets(focusDurations) {
  return FOCUS_PRESETS.map((preset) => ({
    ...preset,
    minutes: focusDurations?.[preset.key] ?? preset.minutes,
  }))
}

// Mode actif ; un identifiant inconnu retombe sur le mode Focus
export function findFocusPreset(presets, presetKey) {
  return presets.find((preset) => preset.key === presetKey) || presets[0]
}

// Tâche liée à la session, réduite à ce qui est enregistré ({ id, title }) ou null (session libre)
export function toSessionTask(task) {
  if (!task || typeof task.id !== 'string' || !task.id) {
    return null
  }
  return { id: task.id, title: typeof task.title === 'string' ? task.title : '' }
}

// Secondes restantes à un instant donné : calculées depuis l'heure de fin pendant le décompte,
// sinon la valeur gardée (durée complète, pause, ou 0 à la fin)
export function computeRemainingSec({ timerStatus, endAt, pausedSec }, now = Date.now()) {
  if (timerStatus === 'running' && typeof endAt === 'number') {
    // pausedSec vaut la durée de départ : le décompte ne peut pas la dépasser
    return Math.max(0, Math.min(pausedSec, Math.ceil((endAt - now) / 1000)))
  }
  return Math.max(0, pausedSec)
}
