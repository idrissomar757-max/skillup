import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import useLocalStorage from '../hooks/useLocalStorage.js'
import { STORAGE_KEYS, TASK_STATUS } from '../utils/constants.js'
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

// Valeurs initiales stables hors composant pour éviter les re-exécutions inutiles de useLocalStorage
const EMPTY_FOCUS_SESSIONS = []

const DEFAULT_QUIZ_STATS = {
  bestScore: 0,
  totalPlayed: 0,
  totalCorrect: 0,
  totalQuestions: 0,
  lastPlayedDate: '',
}

const FOCUS_PRESETS = [
  { key: 'focus', label: 'Focus', minutes: 25 },
  { key: 'deep', label: 'Deep', minutes: 50 },
  { key: 'sprint', label: 'Sprint', minutes: 15 },
  { key: 'pause', label: 'Pause', minutes: 5 },
]

const QUIZ_DURATION_SEC = 60
const QUIZ_QUESTION_COUNT = 5
const OPTION_LETTERS = ['A', 'B', 'C', 'D']
const MAX_SQUIRCLE_BLOCKS = 6
const RADAR_RINGS = [0.33, 0.66, 1]
const GAUGE_TICK_DEGREES = [180, 165, 150, 135, 120, 105, 90, 75, 60, 45, 30, 15, 0]

// Retourne la date locale au format ISO "YYYY-MM-DD" sans décalage UTC
function toLocalIsoDate(dateInput = new Date()) {
  const safe =
    dateInput instanceof Date && !Number.isNaN(dateInput.getTime()) ? dateInput : new Date()
  const year = String(safe.getFullYear()).padStart(4, '0')
  const month = String(safe.getMonth() + 1).padStart(2, '0')
  const day = String(safe.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Formate un nombre de secondes en "MM:SS"
function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

// Génère un identifiant unique pour une session Focus enregistrée
function createSessionId() {
  return `focus-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

// Joue un carillon synthétique doux à 2 notes (523 Hz -> 659 Hz) via Web Audio API, zéro fichier externe
function playFocusChime() {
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
function handleSvgKeyDown(event, onActivate) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    onActivate()
  }
}

// Jauge demi-anneau Bklit SVG 180° pour le minuteur Pomodoro / Deep Work
function FocusHalfRingGauge({ remainingSec, totalSec, status }) {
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

// Calcule la pile de blocs Squircle (max 6) pour une journée d'échéances
function buildSquircleBlocks(dayItem) {
  const total = Math.max(0, Number(dayItem?.total) || 0)
  const doneCount = Math.max(0, Number(dayItem?.terminees) || 0)
  const pendingCount = Math.max(0, Number(dayItem?.enCours) || 0)

  if (total === 0) {
    return []
  }

  let mintBlocks = doneCount
  let orangeBlocks = pendingCount

  if (total > MAX_SQUIRCLE_BLOCKS) {
    if (doneCount === 0) {
      mintBlocks = 0
      orangeBlocks = MAX_SQUIRCLE_BLOCKS
    } else if (pendingCount === 0) {
      mintBlocks = MAX_SQUIRCLE_BLOCKS
      orangeBlocks = 0
    } else {
      mintBlocks = Math.max(
        1,
        Math.min(MAX_SQUIRCLE_BLOCKS - 1, Math.round((doneCount / total) * MAX_SQUIRCLE_BLOCKS)),
      )
      orangeBlocks = MAX_SQUIRCLE_BLOCKS - mintBlocks
    }
  }

  const blocks = []
  for (let slot = 0; slot < mintBlocks; slot += 1) {
    blocks[blocks.length] = { uid: `${dayItem.isoDate}-done-${slot}`, kind: 'done' }
  }
  for (let slot = 0; slot < orangeBlocks; slot += 1) {
    blocks[blocks.length] = { uid: `${dayItem.isoDate}-pending-${slot}`, kind: 'pending' }
  }
  return blocks
}

// Graphique Bklit Squircle Ring Bars sur 7 jours (Onglet 1 — sous-vue Échéances)
function WeeklySquircleBarChart({ days = [], activeIndex = 0, onSelectDay }) {
  const rawUid = useId().replace(/:/g, '')
  const hatchId = `bklit-hatch-${rawUid}`

  const viewWidth = 490
  const viewHeight = 192
  const padX = 16
  const slotWidth = (viewWidth - padX * 2) / Math.max(1, days.length)
  const trackWidth = 34
  const trackTop = 28
  const trackHeight = 126
  const sqWidth = 26
  const sqHeight = 16
  const sqGap = 4
  const stackBottom = trackTop + trackHeight - 5

  return (
    <div>
      <svg
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        className="bklit-chart-svg"
        role="group"
        aria-label="Répartition des échéances sur les 7 prochains jours"
      >
        <defs>
          <pattern
            id={hatchId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>

        {days.map((dayItem, colPos) => {
          const isSelected = colPos === activeIndex
          const centerX = padX + slotWidth * (colPos + 0.5)
          const trackX = centerX - trackWidth / 2
          const sqX = centerX - sqWidth / 2
          const blocks = buildSquircleBlocks(dayItem)
          const topBlockY =
            blocks.length > 0
              ? stackBottom - blocks.length * sqHeight - (blocks.length - 1) * sqGap
              : stackBottom - sqHeight

          return (
            <g
              key={dayItem.isoDate}
              className="bklit-bar-hit"
              role="button"
              tabIndex={0}
              aria-label={`${dayItem.fullLabel} : ${dayItem.enCours} tâche${dayItem.enCours > 1 ? 's' : ''} en cours, ${dayItem.terminees} terminée${dayItem.terminees > 1 ? 's' : ''}`}
              aria-pressed={isSelected}
              onMouseEnter={() => onSelectDay(colPos)}
              onFocus={() => onSelectDay(colPos)}
              onClick={() => onSelectDay(colPos)}
              onKeyDown={(event) => handleSvgKeyDown(event, () => onSelectDay(colPos))}
            >
              {/* Zone cliquable généreuse sur toute la colonne */}
              <rect
                x={centerX - slotWidth / 2}
                y={0}
                width={slotWidth}
                height={viewHeight}
                fill="transparent"
              />

              {/* Piste fantôme hachurée en diagonale */}
              <rect
                x={trackX}
                y={trackTop}
                width={trackWidth}
                height={trackHeight}
                rx="10"
                fill={`url(#${hatchId})`}
                stroke={isSelected ? 'rgba(255, 154, 94, 0.42)' : 'rgba(255, 255, 255, 0.07)'}
                strokeWidth={isSelected ? '1.3' : '1'}
              />

              {/* Blocs Squircle empilés (Menthe en bas = terminées, Orange au-dessus = en cours) */}
              {blocks.map((blockItem, stackPos) => {
                const blockY = stackBottom - (stackPos + 1) * sqHeight - stackPos * sqGap
                const fillToken = blockItem.kind === 'done' ? 'var(--mint)' : 'var(--accent-500)'
                return (
                  <rect
                    key={blockItem.uid}
                    x={sqX}
                    y={blockY}
                    width={sqWidth}
                    height={sqHeight}
                    rx="4"
                    fill={fillToken}
                    fillOpacity={isSelected ? '1' : '0.86'}
                  />
                )
              })}

              {/* Anneau de sélection Ring autour du bloc supérieur de la colonne active */}
              {isSelected && (
                <rect
                  x={sqX - 4}
                  y={topBlockY - 4}
                  width={sqWidth + 8}
                  height={sqHeight + 8}
                  rx="7"
                  fill="none"
                  stroke={blocks.length > 0 ? 'var(--accent-text)' : 'rgba(255, 255, 255, 0.35)'}
                  strokeWidth="1.8"
                />
              )}

              {/* Étiquette numérique au sommet si total > 6 ou si colonne sélectionnée */}
              {(dayItem.total > MAX_SQUIRCLE_BLOCKS || (isSelected && dayItem.total > 0)) && (
                <text
                  x={centerX}
                  y={18}
                  textAnchor="middle"
                  fill={dayItem.total > MAX_SQUIRCLE_BLOCKS ? 'var(--accent-ink)' : 'var(--text)'}
                  fontSize="11"
                  fontWeight="700"
                >
                  {dayItem.total > MAX_SQUIRCLE_BLOCKS ? `${dayItem.total}+` : dayItem.total}
                </text>
              )}

              {/* Libellé du jour sur l'axe X */}
              <text
                x={centerX}
                y={176}
                textAnchor="middle"
                fill={
                  isSelected
                    ? 'var(--accent-ink)'
                    : dayItem.isToday
                      ? 'var(--text)'
                      : 'var(--text-subtle)'
                }
                fontSize="11.5"
                fontWeight={isSelected || dayItem.isToday ? '700' : '600'}
              >
                {dayItem.shortLabel}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="bklit-legend mt-2">
        <span className="bklit-legend-item">
          <span className="bklit-legend-swatch is-orange" aria-hidden="true"></span>
          <span>En cours</span>
        </span>
        <span className="bklit-legend-item">
          <span className="bklit-legend-swatch is-mint" aria-hidden="true"></span>
          <span>Terminées</span>
        </span>
        <span className="bklit-legend-item">
          <span className="bklit-legend-swatch is-ghost" aria-hidden="true"></span>
          <span>1 bloc = 1 tâche (6 max affichés)</span>
        </span>
      </div>
    </div>
  )
}

// Construit un chemin SVG fluide monotone entre des points [x, y] sans jamais passer sous la ligne de base
function buildSmoothCurvePath(points) {
  if (points.length === 0) {
    return ''
  }
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`
  }
  let path = `M ${points[0].x} ${points[0].y}`
  for (let step = 1; step < points.length; step += 1) {
    const prev = points[step - 1]
    const curr = points[step]
    const midX = (prev.x + curr.x) / 2
    path += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`
  }
  return path
}

// Graphique Bklit Courbe Dot-Grid avec masque fondu 4 bords sur 7 jours (Onglet 1 — sous-vue Activité Focus)
function FocusDotGridAreaChart({ series = [], activeIndex = 6, onSelectDay }) {
  const rawUid = useId().replace(/:/g, '')
  const dotsId = `bklit-dots-${rawUid}`
  const fadeMaskHId = `bklit-fade-mask-h-${rawUid}`
  const fadeMaskVId = `bklit-fade-mask-v-${rawUid}`
  const fadeHId = `bklit-fade-h-${rawUid}`
  const fadeVId = `bklit-fade-v-${rawUid}`
  const areaGradId = `bklit-area-grad-${rawUid}`

  const viewWidth = 490
  const viewHeight = 192
  const plotLeft = 40
  const plotRight = 468
  const plotTop = 24
  const plotBottom = 152
  const plotWidth = plotRight - plotLeft
  const plotHeight = plotBottom - plotTop

  let rawMax = 0
  for (const entry of series) {
    if (entry.minutes > rawMax) {
      rawMax = entry.minutes
    }
  }
  const scaleMax = Math.max(30, Math.ceil(rawMax / 15) * 15)

  const pointCount = Math.max(1, series.length)
  const points = series.map((dayEntry, pointPos) => {
    const xRatio = pointCount > 1 ? pointPos / (pointCount - 1) : 0.5
    const x = plotLeft + 14 + xRatio * (plotWidth - 28)
    const yRatio = Math.min(1, Math.max(0, dayEntry.minutes / scaleMax))
    const y = plotBottom - yRatio * (plotHeight - 8)
    return { ...dayEntry, x, y, pointPos }
  })

  const curvePath = buildSmoothCurvePath(points)
  const areaPath =
    points.length > 0
      ? `${curvePath} L ${points[points.length - 1].x} ${plotBottom} L ${points[0].x} ${plotBottom} Z`
      : ''

  const activePoint = points[activeIndex] || points[points.length - 1] || null
  const terminalPoint = points[points.length - 1] || null
  const colHitWidth = pointCount > 1 ? (plotWidth - 28) / (pointCount - 1) : plotWidth

  return (
    <div>
      <svg
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        className="bklit-chart-svg"
        role="group"
        aria-label="Courbe des minutes de concentration sur les 7 derniers jours"
      >
        <defs>
          <pattern id={dotsId} width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="1.15" fill="rgba(255, 255, 255, 0.17)" />
          </pattern>

          <linearGradient id={fadeHId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="black" />
            <stop offset="16%" stopColor="white" />
            <stop offset="84%" stopColor="white" />
            <stop offset="100%" stopColor="black" />
          </linearGradient>

          <linearGradient id={fadeVId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="black" />
            <stop offset="20%" stopColor="white" />
            <stop offset="82%" stopColor="white" />
            <stop offset="100%" stopColor="black" />
          </linearGradient>

          <mask id={fadeMaskHId}>
            <rect x={plotLeft} y={plotTop} width={plotWidth} height={plotHeight} fill={`url(#${fadeHId})`} />
          </mask>

          <mask id={fadeMaskVId}>
            <rect x={plotLeft} y={plotTop} width={plotWidth} height={plotHeight} fill={`url(#${fadeVId})`} />
          </mask>

          <linearGradient id={areaGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-500)" stopOpacity="0.34" />
            <stop offset="100%" stopColor="var(--accent-500)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Fond Dot-Grid avec fondu doux sur les 4 bords */}
        <g mask={`url(#${fadeMaskHId})`}>
          <rect
            x={plotLeft}
            y={plotTop}
            width={plotWidth}
            height={plotHeight}
            fill={`url(#${dotsId})`}
            mask={`url(#${fadeMaskVId})`}
          />
        </g>

        {/* Repères discrets sur l'axe Y */}
        <text x={plotLeft - 8} y={plotTop + 10} textAnchor="end" fill="var(--text-subtle)" fontSize="10">
          {scaleMax}m
        </text>
        <text
          x={plotLeft - 8}
          y={plotBottom}
          textAnchor="end"
          fill="var(--text-subtle)"
          fontSize="10"
        >
          0m
        </text>

        {/* Ligne de base discrète */}
        <line
          x1={plotLeft}
          y1={plotBottom}
          x2={plotRight}
          y2={plotBottom}
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="1"
        />

        {/* Aire dégradée douce + courbe fluide */}
        {areaPath && <path d={areaPath} fill={`url(#${areaGradId})`} />}
        {curvePath && (
          <path
            d={curvePath}
            fill="none"
            stroke="var(--accent-500)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Repère vertical pointillé sur le point inspecté */}
        {activePoint && (
          <line
            x1={activePoint.x}
            y1={plotTop + 4}
            x2={activePoint.x}
            y2={plotBottom}
            stroke="rgba(255, 154, 94, 0.35)"
            strokeWidth="1.2"
            strokeDasharray="3 4"
          />
        )}

        {/* Halo doux autour du point terminal (aujourd'hui) */}
        {terminalPoint && (
          <circle
            cx={terminalPoint.x}
            cy={terminalPoint.y}
            r="9"
            fill="rgba(255, 107, 44, 0.22)"
            pointerEvents="none"
          />
        )}

        {/* Nœuds interactifs jour par jour */}
        {points.map((dotDay) => {
          const isSelected = dotDay.pointPos === activeIndex
          const isTerminal = dotDay.pointPos === points.length - 1
          return (
            <g
              key={dotDay.isoDate}
              className="bklit-point-hit"
              role="button"
              tabIndex={0}
              aria-label={`${dotDay.fullLabel} : ${dotDay.minutes} minute${dotDay.minutes > 1 ? 's' : ''} Focus (${dotDay.sessionsCount} session${dotDay.sessionsCount > 1 ? 's' : ''})`}
              aria-pressed={isSelected}
              onMouseEnter={() => onSelectDay(dotDay.pointPos)}
              onFocus={() => onSelectDay(dotDay.pointPos)}
              onClick={() => onSelectDay(dotDay.pointPos)}
              onKeyDown={(event) => handleSvgKeyDown(event, () => onSelectDay(dotDay.pointPos))}
            >
              <rect
                x={dotDay.x - colHitWidth / 2}
                y={0}
                width={colHitWidth}
                height={viewHeight}
                fill="transparent"
              />
              <circle
                cx={dotDay.x}
                cy={dotDay.y}
                r={isSelected ? '5.5' : isTerminal ? '4.5' : '3.5'}
                fill={isSelected ? 'var(--mint)' : 'var(--accent-500)'}
                stroke="var(--canvas)"
                strokeWidth="2"
              />
              {isSelected && (
                <text
                  x={dotDay.x}
                  y={Math.max(14, dotDay.y - 11)}
                  textAnchor="middle"
                  fill="var(--text)"
                  fontSize="11"
                  fontWeight="700"
                >
                  {dotDay.minutes} min
                </text>
              )}
              <text
                x={dotDay.x}
                y={176}
                textAnchor="middle"
                fill={
                  isSelected
                    ? 'var(--accent-ink)'
                    : dotDay.isToday
                      ? 'var(--text)'
                      : 'var(--text-subtle)'
                }
                fontSize="11.5"
                fontWeight={isSelected || dotDay.isToday ? '700' : '600'}
              >
                {dotDay.shortLabel}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="bklit-legend mt-2">
        <span className="bklit-legend-item">
          <span className="bklit-legend-swatch is-orange" aria-hidden="true"></span>
          <span>Minutes Focus validées</span>
        </span>
        <span className="bklit-legend-item">
          <span className="bklit-legend-swatch is-mint" aria-hidden="true"></span>
          <span>Jour sélectionné</span>
        </span>
      </div>
    </div>
  )
}

// Calcule les coordonnées polaires d'un axe du Radar 6 branches (sommet en haut à -90°)
function getRadarCoords(cx, cy, maxRadius, axisIndex, totalAxes, ratio) {
  const angle = -Math.PI / 2 + (axisIndex * 2 * Math.PI) / Math.max(1, totalAxes)
  return {
    x: cx + maxRadius * ratio * Math.cos(angle),
    y: cy + maxRadius * ratio * Math.sin(angle),
  }
}

// Graphique Radar Compétences SVG 6 axes interactif (Onglet 2)
function CompetencyRadarChart({ axes = [], selectedKey, onSelectAxis }) {
  const cx = 130
  const cy = 120
  const maxRadius = 78
  const axisCount = Math.max(1, axes.length)

  const targetPolygonPoints = axes
    .map((_, axisPos) => {
      const pt = getRadarCoords(cx, cy, maxRadius, axisPos, axisCount, 0.75)
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`
    })
    .join(' ')

  const studentVertices = axes.map((axisItem, axisPos) => {
    // Plancher visuel à 12 % pour garder un hexagone lisible même à score 0
    const visualRatio = Math.max(12, Math.min(100, Number(axisItem.score) || 0)) / 100
    const vertex = getRadarCoords(cx, cy, maxRadius, axisPos, axisCount, visualRatio)
    const outer = getRadarCoords(cx, cy, maxRadius, axisPos, axisCount, 1)
    const labelPos = getRadarCoords(cx, cy, maxRadius, axisPos, axisCount, 1.24)
    return { ...axisItem, vertex, outer, labelPos }
  })

  const studentPolygonPoints = studentVertices
    .map((pt) => `${pt.vertex.x.toFixed(1)},${pt.vertex.y.toFixed(1)}`)
    .join(' ')

  return (
    <svg
      viewBox="0 0 260 240"
      className="home-radar-svg"
      role="group"
      aria-label="Radar des 6 compétences informatiques"
    >
      {/* 3 anneaux concentriques subtils (33 %, 66 %, 100 %) */}
      {RADAR_RINGS.map((ringRatio) => {
        const ringPoints = axes
          .map((_, axisPos) => {
            const pt = getRadarCoords(cx, cy, maxRadius, axisPos, axisCount, ringRatio)
            return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`
          })
          .join(' ')
        return (
          <polygon
            key={`ring-${ringRatio}`}
            points={ringPoints}
            fill="none"
            stroke="rgba(255, 255, 255, 0.09)"
            strokeWidth="1"
          />
        )
      })}

      {/* Rayons des 6 axes */}
      {studentVertices.map((axisPoint) => (
        <line
          key={`spoke-${axisPoint.key}`}
          x1={cx}
          y1={cy}
          x2={axisPoint.outer.x}
          y2={axisPoint.outer.y}
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="1"
        />
      ))}

      {/* Polygone objectif cible (75 %) en pointillés */}
      {targetPolygonPoints && (
        <polygon
          points={targetPolygonPoints}
          fill="none"
          stroke="rgba(143, 230, 201, 0.36)"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
      )}

      {/* Polygone réel de l'étudiant */}
      {studentPolygonPoints && (
        <polygon
          points={studentPolygonPoints}
          fill="var(--accent-500)"
          fillOpacity="0.22"
          stroke="var(--accent-500)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {/* Sommets interactifs et libellés des 6 domaines */}
      {studentVertices.map((axisPoint) => {
        const isSelected = axisPoint.key === selectedKey
        const dx = axisPoint.labelPos.x - cx
        const textAnchor = Math.abs(dx) < 8 ? 'middle' : dx > 0 ? 'start' : 'end'

        return (
          <g
            key={axisPoint.key}
            className="home-radar-node"
            role="button"
            tabIndex={0}
            aria-label={`${axisPoint.label} : score ${axisPoint.score} sur 100 (${axisPoint.levelLabel})`}
            aria-pressed={isSelected}
            onClick={() => onSelectAxis(axisPoint.key)}
            onFocus={() => onSelectAxis(axisPoint.key)}
            onKeyDown={(event) => handleSvgKeyDown(event, () => onSelectAxis(axisPoint.key))}
          >
            {/* Zone de clic agrandie */}
            <circle cx={axisPoint.vertex.x} cy={axisPoint.vertex.y} r="16" fill="transparent" />

            {isSelected && (
              <circle
                cx={axisPoint.vertex.x}
                cy={axisPoint.vertex.y}
                r="9.5"
                fill="none"
                stroke="var(--mint)"
                strokeOpacity="0.6"
                strokeWidth="1.6"
              />
            )}

            <circle
              cx={axisPoint.vertex.x}
              cy={axisPoint.vertex.y}
              r={isSelected ? '5.5' : '4'}
              fill={isSelected ? 'var(--mint)' : 'var(--accent-500)'}
              stroke="var(--canvas)"
              strokeWidth="2"
            />

            <text
              x={axisPoint.labelPos.x}
              y={axisPoint.labelPos.y + 4}
              textAnchor={textAnchor}
              fill={isSelected ? 'var(--text)' : 'var(--text-muted)'}
              fontSize="11"
              fontWeight={isSelected ? '700' : '600'}
            >
              {axisPoint.shortLabel}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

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
              <div className="d-flex flex-column gap-3" role="tabpanel" aria-label="Charge 7 jours">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div className="bklit-subtabs" role="group" aria-label="Sous-vues analytiques">
                    <button
                      type="button"
                      className={`bklit-subtab-btn ${chargeView === 'tasks' ? 'is-active' : ''}`}
                      onClick={() => setChargeView('tasks')}
                      aria-pressed={chargeView === 'tasks'}
                    >
                      Échéances 7j
                    </button>
                    <button
                      type="button"
                      className={`bklit-subtab-btn ${chargeView === 'focus' ? 'is-active' : ''}`}
                      onClick={() => setChargeView('focus')}
                      aria-pressed={chargeView === 'focus'}
                    >
                      Activité Focus 7j
                    </button>
                  </div>

                  {weeklyTaskLoad.overdueCount > 0 && (
                    <Link
                      to="/revisions"
                      state={{ filter: TASK_STATUS.EN_COURS, horizon: 'en_retard' }}
                      className="badge-en-retard text-decoration-none tabular-nums"
                    >
                      <i className="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
                      <span>
                        {weeklyTaskLoad.overdueCount} en retard
                      </span>
                    </Link>
                  )}
                </div>

                {chargeView === 'tasks' ? (
                  <>
                    <div className="bklit-chart-card">
                      <WeeklySquircleBarChart
                        days={weeklyTaskLoad.days}
                        activeIndex={safeTaskDayIdx}
                        onSelectDay={setSelectedTaskDayIdx}
                      />
                    </div>

                    {inspectedTaskDay && (
                      <div className="bklit-inspector">
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            <span className="fw-bold small text-capitalize">
                              {inspectedTaskDay.fullLabel}
                            </span>
                            {inspectedTaskDay.isToday && (
                              <span className="badge-categorie">Aujourd&apos;hui</span>
                            )}
                            <span className="text-subtle-skillup small tabular-nums">
                              {inspectedTaskDay.enCours} en cours · {inspectedTaskDay.terminees}{' '}
                              terminée{inspectedTaskDay.terminees > 1 ? 's' : ''}
                            </span>
                          </div>
                          <Link to="/revisions" className="link-accent small">
                            <span>Gérer dans Révisions</span>
                            <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
                          </Link>
                        </div>

                        {inspectedTaskDay.tasks.length === 0 ? (
                          <div className="text-muted-skillup small">
                            Aucune échéance planifiée ce jour — créneau idéal pour une session Deep
                            Work ou un Flash-Quiz.
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-2">
                            {inspectedTaskDay.tasks.slice(0, 3).map((taskItem) => {
                              const isDone = taskItem.status === TASK_STATUS.TERMINEE
                              return (
                                <div key={taskItem.id} className="bklit-inspector-task">
                                  <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
                                    {typeof onToggleStatus === 'function' && (
                                      <label className="task-check-wrap flex-shrink-0">
                                        <input
                                          type="checkbox"
                                          className="task-checkbox"
                                          checked={isDone}
                                          onChange={() => onToggleStatus(taskItem.id)}
                                          aria-label={
                                            isDone
                                              ? `Remettre « ${taskItem.title} » en cours`
                                              : `Marquer « ${taskItem.title} » comme terminée`
                                          }
                                        />
                                      </label>
                                    )}
                                    <span
                                      className={`small fw-semibold text-truncate ${isDone ? 'text-decoration-line-through text-muted-skillup' : ''}`}
                                      title={taskItem.title}
                                    >
                                      {taskItem.title}
                                    </span>
                                  </div>
                                  <span
                                    className={`${isDone ? 'badge-terminee' : 'badge-en-cours'} flex-shrink-0`}
                                  >
                                    {isDone ? 'Terminée' : 'En cours'}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="bklit-chart-card">
                      <FocusDotGridAreaChart
                        series={weeklyFocusSeries}
                        activeIndex={safeFocusDayIdx}
                        onSelectDay={setSelectedFocusDayIdx}
                      />
                    </div>

                    {inspectedFocusDay && (
                      <div className="bklit-inspector">
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                          <div>
                            <div className="d-flex flex-wrap align-items-center gap-2">
                              <span className="fw-bold small text-capitalize">
                                {inspectedFocusDay.fullLabel}
                              </span>
                              {inspectedFocusDay.isToday && (
                                <span className="badge-categorie">Aujourd&apos;hui</span>
                              )}
                            </div>
                            <div className="text-muted-skillup small tabular-nums mt-1">
                              <strong className="text-white">{inspectedFocusDay.minutes} min</strong>{' '}
                              enregistrées · {inspectedFocusDay.sessionsCount} session
                              {inspectedFocusDay.sessionsCount > 1 ? 's' : ''}
                            </div>
                          </div>
                          <div className="text-end tabular-nums">
                            <div className="small fw-bold text-accent">
                              {weeklyFocusTotalMin} min / 7j
                            </div>
                            <div className="text-subtle-skillup small">Cumul glissant</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Couverture des domaines favoris (top 4 barres proportionnelles cliquables) */}
                    <div className="home-domain-bar-card">
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                        <span className="eyebrow">Couverture de tes domaines favoris</span>
                        <Link to="/favoris" className="link-accent small">
                          <span>Voir favoris</span>
                          <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
                        </Link>
                      </div>

                      {favoriteDomains.length === 0 ? (
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                          <span className="text-muted-skillup small">
                            Ajoute des ouvrages en favoris pour visualiser tes domaines forts.
                          </span>
                          <Link to="/ressources" className="btn-glass btn-sm-pill">
                            <span>Parcourir le catalogue</span>
                          </Link>
                        </div>
                      ) : (
                        <div className="home-domain-bar-grid">
                          {favoriteDomains.map((domainItem) => (
                            <Link
                              key={domainItem.key}
                              to={domainItem.courseTo || domainItem.to}
                              state={{ fromHome: true, returnSection: 'home-section-focus' }}
                              className="home-domain-bar-link"
                              aria-label={`Ouvrir le cours ${domainItem.label} : ${domainItem.count} favori${domainItem.count > 1 ? 's' : ''} (${domainItem.percentage} %)`}
                            >
                              <div className="d-flex align-items-center justify-content-between gap-2 small">
                                <span className="fw-semibold text-truncate">{domainItem.label}</span>
                                <span className="text-subtle-skillup tabular-nums flex-shrink-0">
                                  {domainItem.count} · {domainItem.percentage} %
                                </span>
                              </div>
                              <div className="home-domain-bar-track" aria-hidden="true">
                                <div
                                  className="home-domain-bar-fill"
                                  style={{ width: `${Math.max(8, domainItem.percentage)}%` }}
                                ></div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ONGLET 2 : RADAR COMPÉTENCES & PARCOURS GUIDÉ */}
            {activeTab === 'radar' && selectedAxis && (
              <div
                className="d-flex flex-column gap-3"
                role="tabpanel"
                aria-label="Radar des compétences et parcours guidé"
              >
                <div
                  className="home-radar-axis-pills"
                  role="group"
                  aria-label="Sélectionner un axe de compétence"
                >
                  {radarAxes.map((axisItem) => {
                    const isSelected = axisItem.key === selectedAxis.key
                    return (
                      <button
                        key={axisItem.key}
                        type="button"
                        className={`home-radar-axis-pill tabular-nums ${isSelected ? 'is-active' : ''}`}
                        onClick={() => setSelectedRadarKey(axisItem.key)}
                        aria-pressed={isSelected}
                      >
                        {axisItem.shortLabel} · {axisItem.score}
                      </button>
                    )
                  })}
                </div>

                <div className="home-radar-layout">
                  <CompetencyRadarChart
                    axes={radarAxes}
                    selectedKey={selectedAxis.key}
                    onSelectAxis={setSelectedRadarKey}
                  />

                  <div className="home-radar-detail d-flex flex-column gap-3">
                    <div>
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                        <h3 className="h6 fw-bold mb-0">
                          <Link
                            to={selectedAxis.courseTo}
                            state={{ fromHome: true, returnSection: 'home-section-focus' }}
                            className="link-accent text-decoration-none"
                          >
                            {selectedAxis.label}
                          </Link>
                        </h3>
                        <span className="badge-categorie">{selectedAxis.levelLabel}</span>
                      </div>
                      <div className="d-flex align-items-baseline justify-content-between gap-2 mb-2">
                        <span className="text-subtle-skillup small">Indice de maîtrise</span>
                        <span className="fw-bold tabular-nums text-accent">
                          {selectedAxis.score} / 100
                        </span>
                      </div>
                      <div
                        className="home-radar-meter"
                        role="progressbar"
                        aria-label={`Maîtrise ${selectedAxis.label} : ${selectedAxis.score} sur 100`}
                        aria-valuenow={selectedAxis.score}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="home-radar-meter-fill"
                          style={{ width: `${selectedAxis.score}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="text-muted-skillup small tabular-nums">
                      <strong className="text-white">{selectedAxis.favoritesCount}</strong> favori
                      {selectedAxis.favoritesCount > 1 ? 's' : ''} ·{' '}
                      <strong className="text-white">{selectedAxis.tasksCount}</strong> tâche
                      {selectedAxis.tasksCount > 1 ? 's' : ''} ·{' '}
                      <strong className="text-white">{selectedAxis.focusMinutes}</strong> min Focus
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                      <Link
                        to={selectedAxis.courseTo}
                        state={{ fromHome: true, returnSection: 'home-section-focus' }}
                        className="btn-skillup btn-sm-pill"
                      >
                        <i className="bi bi-journal-richtext" aria-hidden="true"></i>
                        <span>Ouvrir le cours complet</span>
                      </Link>
                      <Link
                        to={`/ressources?subject=${encodeURIComponent(selectedAxis.domainQuery)}`}
                        className="btn-glass btn-sm-pill"
                      >
                        <i className="bi bi-book-half" aria-hidden="true"></i>
                        <span>Explorer les livres</span>
                      </Link>
                      <Link
                        to="/assistant"
                        state={{ initialPrompt: selectedAxis.recommendedPrompt }}
                        className="btn-glass btn-sm-pill"
                      >
                        <i className="bi bi-stars" aria-hidden="true"></i>
                        <span>Réviser avec l&apos;IA</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ONGLET 3 : ATELIER FLASH-QUIZ 60s INSTANTANÉ */}
            {activeTab === 'quiz' && (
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

