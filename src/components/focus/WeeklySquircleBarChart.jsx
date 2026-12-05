// Graphique en barres des échéances sur 7 jours
import { useId } from 'react'
import { MAX_SQUIRCLE_BLOCKS, handleSvgKeyDown } from './focusUtils.js'
import { EMPTY_LIST } from '../../utils/constants.js'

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
function WeeklySquircleBarChart({ days = EMPTY_LIST, activeIndex = 0, onSelectDay }) {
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

export default WeeklySquircleBarChart
