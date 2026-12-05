// Tests du réglage des durées du minuteur Focus (boutons − / +)
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_FOCUS_DURATIONS,
  FOCUS_PRESETS,
  playClockTick,
  sanitizeFocusDurations,
  stepFocusDuration,
  unlockFocusAudio,
} from './focusUtils.js'

const focus = FOCUS_PRESETS.find((preset) => preset.key === 'focus')
const pause = FOCUS_PRESETS.find((preset) => preset.key === 'pause')

describe('durées du minuteur Focus', () => {
  it('durées par défaut : 25, 50, 15 et 5 minutes', () => {
    expect(DEFAULT_FOCUS_DURATIONS).toEqual({ focus: 25, deep: 50, sprint: 15, pause: 5 })
  })

  it('+ et − avancent de 5 min (1 min pour la pause), sans sortir des bornes', () => {
    expect(stepFocusDuration(focus, 25, 1)).toBe(30)
    expect(stepFocusDuration(focus, 25, -1)).toBe(20)
    expect(stepFocusDuration(focus, focus.min, -1)).toBe(focus.min)
    expect(stepFocusDuration(focus, focus.max, 1)).toBe(focus.max)
    expect(stepFocusDuration(pause, 5, 1)).toBe(6)
    expect(stepFocusDuration(pause, 1, -1)).toBe(1)
  })

  it('garde une durée valide et remplace une valeur absente, cassée ou hors bornes', () => {
    expect(sanitizeFocusDurations({ focus: 40, deep: 'abc', sprint: 999, pause: 2.5 })).toEqual({
      focus: 40,
      deep: 50,
      sprint: 15,
      pause: 5,
    })
    expect(sanitizeFocusDurations(null)).toEqual(DEFAULT_FOCUS_DURATIONS)
    expect(sanitizeFocusDurations([30])).toEqual(DEFAULT_FOCUS_DURATIONS)
  })
})

// Faux contexte audio : note la fréquence de chaque son joué
function createFakeAudioContext(frequencies) {
  const param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() })
  return class FakeAudioContext {
    constructor() {
      this.state = 'suspended'
      this.currentTime = 0
      this.destination = {}
    }
    resume() {
      this.state = 'running'
      return Promise.resolve()
    }
    createOscillator() {
      return {
        frequency: { setValueAtTime: (value) => frequencies.push(value) },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }
    }
    createBiquadFilter() {
      return { frequency: param(), connect: vi.fn() }
    }
    createGain() {
      return { gain: param(), connect: vi.fn() }
    }
  }
}

describe('tic-tac du minuteur', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('ne joue rien sans Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined)
    expect(() => playClockTick()).not.toThrow()
  })

  it('après un clic (unlock), alterne un tic aigu et un tac plus grave', () => {
    const frequencies = []
    vi.stubGlobal('AudioContext', createFakeAudioContext(frequencies))
    unlockFocusAudio()
    playClockTick(false)
    playClockTick(true)
    expect(frequencies).toEqual([1600, 1200])
  })
})
