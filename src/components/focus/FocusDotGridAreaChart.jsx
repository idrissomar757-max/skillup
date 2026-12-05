// Courbe de l'activité Focus sur 7 jours
import { useId } from 'react'
import { handleSvgKeyDown } from './focusUtils.js'
import { EMPTY_LIST } from '../../utils/constants.js'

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
function FocusDotGridAreaChart({ series = EMPTY_LIST, activeIndex = 6, onSelectDay }) {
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

export default FocusDotGridAreaChart
