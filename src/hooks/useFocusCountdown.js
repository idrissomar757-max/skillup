// Décompte affiché du minuteur Focus (secondes restantes, mis à jour chaque seconde).
// Appelé seulement par les composants qui montrent le temps (jauge de l'accueil, pastille) :
// eux seuls se réaffichent chaque seconde, pas App ni les pages.
import { useEffect, useState } from 'react'
import { computeRemainingSec } from '../components/focus/focusTimerCore.js'

export default function useFocusCountdown(timer) {
  const { timerStatus, endAt, pausedSec } = timer
  const [now, setNow] = useState(() => Date.now())

  // Petit intervalle (250 ms, recalibré sur Date.now()) actif seulement pendant le décompte.
  // L'heure n'est changée que si la seconde affichée change : un seul affichage par seconde.
  useEffect(() => {
    if (timerStatus !== 'running') {
      return undefined
    }
    const state = { timerStatus, endAt, pausedSec }
    // Au premier affichage, une heure ancienne donne au plus la durée de départ (pausedSec) :
    // la valeur est donc juste, et l'intervalle la met à jour dès la seconde suivante
    let shownSec = computeRemainingSec(state, Date.now())
    const intervalId = setInterval(() => {
      const next = Date.now()
      const nextSec = computeRemainingSec(state, next)
      if (nextSec !== shownSec) {
        shownSec = nextSec
        setNow(next)
      }
    }, 250)
    return () => clearInterval(intervalId)
  }, [timerStatus, endAt, pausedSec])

  return computeRemainingSec({ timerStatus, endAt, pausedSec }, now)
}
