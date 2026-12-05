// Jauge demi-anneau du minuteur Focus (Pomodoro / Deep Work)
import { useEffect, useId } from 'react'
import { GAUGE_TICK_DEGREES, formatCountdown, playClockTick } from './focusUtils.js'
import useFocusCountdown from '../../hooks/useFocusCountdown.js'

// Jauge demi-anneau Bklit SVG 180° pour le minuteur Pomodoro / Deep Work
function HalfRingGauge({ remainingSec, totalSec, status }) {
  const rawUid = useId().replace(/:/g, '')
  const gradId = `focus-ring-grad-${rawUid}`

  const cx = 130
  const cy = 132
  const radius = 102
  const arcLength = Math.PI * radius
  const safeTotal = Math.max(1, totalSec)
  const rawProgress = status === 'done' ? 1 : (safeTotal - remainingSec) / safeTotal
  const progress = Math.min(1, Math.max(0, rawProgress))
  const filledLength = progress * arcLength

  const tipAngleRad = Math.PI * (1 - progress)
  const tipX = cx + radius * Math.cos(tipAngleRad)
  const tipY = cy - radius * Math.sin(tipAngleRad)

  let stateLabel = 'Prêt'
  let stateClass = ''
  if (status === 'running') {
    stateLabel = 'En cours'
    stateClass = 'is-running'
  } else if (status === 'paused') {
    stateLabel = 'En pause'
    stateClass = 'is-paused'
  } else if (status === 'done') {
    stateLabel = 'Terminé'
    stateClass = 'is-done'
  }

  const timeText = formatCountdown(remainingSec)
  const arcPath = `M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`

  return (
    <div className="home-focus-gauge-wrap">
      <svg
        viewBox="0 0 260 148"
        className="home-focus-gauge-svg"
        role="img"
        aria-label={`Minuteur Focus : ${timeText}, état ${stateLabel}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--accent-500)" />
            <stop offset="100%" stopColor="var(--mint)" />
          </linearGradient>
        </defs>

        {/* Graduations radiales subtiles sur le pourtour */}
        <g stroke="rgba(255, 255, 255, 0.14)" strokeWidth="1.25" strokeLinecap="round">
          {GAUGE_TICK_DEGREES.map((deg) => {
            const rad = (deg * Math.PI) / 180
            const rInner = radius + 12
            const rOuter = deg % 45 === 0 ? radius + 19 : radius + 16
            return (
              <line
                key={`tick-${deg}`}
                x1={cx + rInner * Math.cos(rad)}
                y1={cy - rInner * Math.sin(rad)}
                x2={cx + rOuter * Math.cos(rad)}
                y2={cy - rOuter * Math.sin(rad)}
              />
            )
          })}
        </g>

        {/* Piste demi-cercle sombre */}
        <path
          d={arcPath}
          fill="none"
          stroke="rgba(255, 255, 255, 0.09)"
          strokeWidth="13"
          strokeLinecap="round"
        />

        {/* Arc de progression animé */}
        {filledLength > 0.5 && (
          <path
            d={arcPath}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${arcLength}`}
          />
        )}

        {/* Repère de tête sur l'arc actif */}
        {progress > 0.01 && (
          <circle
            cx={tipX}
            cy={tipY}
            r="5.5"
            fill={status === 'done' ? 'var(--mint)' : 'var(--accent-text)'}
            stroke="var(--canvas)"
            strokeWidth="2.5"
          />
        )}
      </svg>

      <div className="home-focus-gauge-center">
        <div className="home-focus-time tabular-nums">{timeText}</div>
        <span className={`home-focus-state-badge ${stateClass}`}>{stateLabel}</span>
      </div>
    </div>
  )
}

// Jauge reliée au minuteur : elle calcule elle-même le décompte (useFocusCountdown), donc
// seule la jauge se réaffiche chaque seconde, pas tout le bloc Focus ni la page.
// Elle joue aussi le tic-tac : la jauge n'existe que sur l'accueil, donc le tic-tac aussi.
function FocusHalfRingGauge({ timer, totalSec, soundEnabled }) {
  const remainingSec = useFocusCountdown(timer)
  const status = timer.timerStatus

  // Un tic-tac par nouvelle seconde, si le son est activé (bouton haut-parleur)
  useEffect(() => {
    if (soundEnabled && status === 'running' && remainingSec > 0) {
      playClockTick(remainingSec % 2 === 0)
    }
  }, [remainingSec, soundEnabled, status])

  return <HalfRingGauge remainingSec={remainingSec} totalSec={totalSec} status={status} />
}

export default FocusHalfRingGauge
