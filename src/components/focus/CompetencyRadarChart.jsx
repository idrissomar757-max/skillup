// Radar des compétences à 6 axes
import { RADAR_RINGS, handleSvgKeyDown } from './focusUtils.js'
import { EMPTY_LIST } from '../../utils/constants.js'

// Calcule les coordonnées polaires d'un axe du Radar 6 branches (sommet en haut à -90°)
function getRadarCoords(cx, cy, maxRadius, axisIndex, totalAxes, ratio) {
  const angle = -Math.PI / 2 + (axisIndex * 2 * Math.PI) / Math.max(1, totalAxes)
  return {
    x: cx + maxRadius * ratio * Math.cos(angle),
    y: cy + maxRadius * ratio * Math.sin(angle),
  }
}

// Graphique Radar Compétences SVG 6 axes interactif (Onglet 2)
function CompetencyRadarChart({ axes = EMPTY_LIST, selectedKey, onSelectAxis }) {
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

export default CompetencyRadarChart
