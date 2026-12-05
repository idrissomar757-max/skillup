// Tests du calcul du décompte Focus (le minuteur ne garde plus les secondes dans App)
import { describe, expect, it } from 'vitest'
import { computeRemainingSec } from './focusTimerCore.js'

describe('computeRemainingSec', () => {
  it('pendant le décompte : calcule depuis l’heure de fin, arrondi à la seconde supérieure', () => {
    const state = { timerStatus: 'running', endAt: 10_000 + 90_500, pausedSec: 1500 }
    expect(computeRemainingSec(state, 10_000)).toBe(91)
  })

  it('ne dépasse jamais la durée de départ (horloge en retard au premier affichage)', () => {
    const state = { timerStatus: 'running', endAt: 10_000 + 60_000, pausedSec: 60 }
    expect(computeRemainingSec(state, 5_000)).toBe(60)
  })

  it('ne descend pas sous 0 une fois l’heure de fin passée', () => {
    const state = { timerStatus: 'running', endAt: 10_000, pausedSec: 60 }
    expect(computeRemainingSec(state, 20_000)).toBe(0)
  })

  it('en pause ou à l’arrêt : renvoie les secondes gardées', () => {
    expect(computeRemainingSec({ timerStatus: 'paused', endAt: null, pausedSec: 42 })).toBe(42)
    expect(computeRemainingSec({ timerStatus: 'done', endAt: null, pausedSec: 0 })).toBe(0)
  })
})
