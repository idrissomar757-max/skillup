import { withLocalization } from '../i18n/withLocalization.jsx'
import { useId, useState } from 'react'
import { useLanguage } from '../i18n/languageCore.js'
import { translateText } from '../i18n/translations.js'

const MODE_LABELS = {
  flow: 'Diagramme de flux',
  architecture: "Diagramme d'architecture",
  comparison: 'Diagramme comparatif',
}

const STEP_TONES = [
  { stroke: 'var(--accent-500)', fill: 'rgba(255, 107, 44, 0.16)', text: 'var(--accent-ink)' },
  { stroke: 'var(--mint)', fill: 'rgba(143, 230, 201, 0.14)', text: 'var(--mint)' },
  { stroke: 'var(--amber)', fill: 'rgba(255, 201, 112, 0.14)', text: 'var(--amber)' },
  { stroke: 'var(--accent-text)', fill: 'rgba(255, 154, 94, 0.15)', text: 'var(--accent-ink)' },
]

function truncateSvgLabel(text, maxLen = 18) {
  const clean = typeof text === 'string' ? text.trim() : ''
  const chars = Array.from(clean)
  if (chars.length <= maxLen) {
    return clean
  }
  return `${chars.slice(0, maxLen - 1).join('')}…`
}

// Diagramme interactif de flux / architecture / comparatif (SVG déclaratif + tableau comparatif)
// Props : flowDiagram ({ title, subtitle, mode, steps, comparisons }), subjectTitle
function SubjectFlowDiagram({ flowDiagram = null, subjectTitle = '' }) {
  const { language } = useLanguage()
  const isRtl = language === 'ar'
  const headingId = useId()
  const gridId = `flow-grid-${headingId.replace(/:/g, '')}`

  const steps = Array.isArray(flowDiagram?.steps) ? flowDiagram.steps : []
  const comparisons = Array.isArray(flowDiagram?.comparisons) ? flowDiagram.comparisons : []

  const [viewMode, setViewMode] = useState('diagram')
  const [selectedStepId, setSelectedStepId] = useState(steps[0]?.id || '')
  const [flowAnnouncement, setFlowAnnouncement] = useState('')

  if (!flowDiagram || (steps.length === 0 && comparisons.length === 0)) {
    return null
  }

  const activeStep = steps.find((step) => step.id === selectedStepId) || steps[0] || null
  const activePos = activeStep ? steps.findIndex((step) => step.id === activeStep.id) : 0
  const modeLabel = MODE_LABELS[flowDiagram.mode] || 'Diagramme structuré'
  const showComparison = viewMode === 'comparison' && comparisons.length > 0

  function handleSelectStep(step, pos) {
    setSelectedStepId(step.id)
    const stepText = translateText(step.stepLabel || `Étape ${pos + 1}`, language)
    const stepTitle = translateText(step.title || '', language)
    const stepDetail = translateText(step.detail || '', language)
    setFlowAnnouncement(
      stepDetail ? `${stepText} — ${stepTitle}. ${stepDetail}` : `${stepText} — ${stepTitle}`,
    )
  }

  return (
    <section
      id="subject-section-visuels"
      className="glass p-4 mb-4"
      aria-labelledby={headingId}
    >
      <div className="subject-flow-header">
        <div>
          <div className="eyebrow mb-1">
            <span>{modeLabel}</span>
            {subjectTitle ? (
              <span translate="no">{` · ${translateText(subjectTitle, language)}`}</span>
            ) : null}
          </div>
          <h2 id={headingId} className="h5 fw-bold mb-1">
            {flowDiagram.title || 'Pipeline et architecture du sujet'}
          </h2>
          {flowDiagram.subtitle ? (
            <p className="text-muted-skillup small mb-0">{flowDiagram.subtitle}</p>
          ) : null}
        </div>

        {comparisons.length > 0 && steps.length > 0 ? (
          <div className="subject-flow-toggle" role="group" aria-label="Mode d'affichage du diagramme">
            <button
              type="button"
              className={`filter-pill-btn ${!showComparison ? 'is-active' : ''}`}
              aria-pressed={!showComparison}
              onClick={() => {
                setViewMode('diagram')
                setFlowAnnouncement(translateText('Vue Diagramme', language))
              }}
            >
              Vue Diagramme
            </button>
            <button
              type="button"
              className={`filter-pill-btn ${showComparison ? 'is-active' : ''}`}
              aria-pressed={showComparison}
              onClick={() => {
                setViewMode('comparison')
                setFlowAnnouncement(translateText('Tableau comparatif', language))
              }}
            >
              Tableau comparatif
            </button>
          </div>
        ) : null}
      </div>

      <p className="visually-hidden" role="status" aria-live="polite" translate="no">
        {flowAnnouncement}
      </p>

      {!showComparison && steps.length > 0 ? (
        <div className="glass-inner subject-flow-stage">
          {/* Diagramme SVG déclaratif thématisé (les contrôles clavier/lecteur d'écran sont dans .subject-flow-grid ci-dessous) */}
          <svg
            viewBox="0 0 880 156"
            className="subject-flow-svg"
            aria-hidden="true"
          >
            <defs>
              <pattern id={gridId} width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="12" cy="12" r="1" fill="var(--diagram-grid-dot)" />
              </pattern>
            </defs>

            <rect width="880" height="156" rx="16" fill="var(--diagram-bg)" />
            <rect width="880" height="156" rx="16" fill={`url(#${gridId})`} />

            {steps.slice(0, 4).map((step, pos) => {
              const nodeW = 188
              const nodeH = 104
              const gap = 28
              const startX = 22
              const x = startX + pos * (nodeW + gap)
              const y = 26
              const isSelected = activeStep && step.id === activeStep.id
              const tone = STEP_TONES[pos] || STEP_TONES[0]
              const nextX = x + nodeW
              const arrowEndX = nextX + gap - 4
              const svgStepLabel = translateText(step.stepLabel || `Étape ${pos + 1}`, language)
              const svgStepTitle = translateText(step.title || '', language)
              const svgMetricTag = translateText(step.metricTag || 'Étape clé', language)
              const stepTextX = isRtl ? x + nodeW - 14 : x + 14

              return (
                <g key={`flow-svg-${step.id}`}>
                  {pos < Math.min(steps.length, 4) - 1 ? (
                    <g>
                      <line
                        x1={nextX + 3}
                        y1={78}
                        x2={arrowEndX - 5}
                        y2={78}
                        stroke={isSelected ? 'var(--accent-500)' : 'var(--diagram-edge)'}
                        strokeWidth={isSelected ? '2.4' : '1.6'}
                      />
                      <polygon
                        points={`${arrowEndX},78 ${arrowEndX - 8},73 ${arrowEndX - 8},83`}
                        fill={isSelected ? 'var(--accent-500)' : 'var(--mint)'}
                      />
                    </g>
                  ) : null}

                  <g
                    translate="no"
                    className="subject-diagram-node"
                    onClick={() => handleSelectStep(step, pos)}
                  >
                    <title>{`${svgStepLabel} — ${svgStepTitle}${svgMetricTag ? ` (${svgMetricTag})` : ''}`}</title>
                    <rect
                      x={x}
                      y={y}
                      width={nodeW}
                      height={nodeH}
                      rx="14"
                      fill={isSelected ? tone.fill : 'var(--diagram-node-bg)'}
                      stroke={isSelected ? tone.stroke : 'var(--diagram-node-border)'}
                      strokeWidth={isSelected ? '2.2' : '1.2'}
                    />
                    <text
                      x={stepTextX}
                      y={y + 26}
                      textAnchor="start"
                      direction={isRtl ? 'rtl' : 'ltr'}
                      unicodeBidi={isRtl ? 'embed' : 'plaintext'}
                      fill={tone.text}
                      fontSize="11"
                      fontWeight="700"
                    >
                      {truncateSvgLabel(svgStepLabel, 22)}
                    </text>
                    <text
                      x={stepTextX}
                      y={y + 52}
                      textAnchor="start"
                      direction={isRtl ? 'rtl' : 'ltr'}
                      unicodeBidi={isRtl ? 'embed' : 'plaintext'}
                      fill="var(--diagram-text)"
                      fontSize="14"
                      fontWeight="700"
                    >
                      {truncateSvgLabel(svgStepTitle, 18)}
                    </text>
                    <text
                      x={stepTextX}
                      y={y + 82}
                      textAnchor="start"
                      direction={isRtl ? 'rtl' : 'ltr'}
                      unicodeBidi={isRtl ? 'embed' : 'plaintext'}
                      fill="var(--mint)"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {truncateSvgLabel(svgMetricTag, 22)}
                    </text>
                  </g>
                </g>
              )
            })}
          </svg>

          {/* Cartes d'étapes synchronisées */}
          <div className="subject-flow-grid mb-3">
            {steps.map((step, pos) => {
              const isSelected = activeStep && step.id === activeStep.id
              return (
                <button
                  key={step.id}
                  type="button"
                  className={`subject-flow-node text-start ${isSelected ? 'is-active' : ''}`}
                  aria-pressed={Boolean(isSelected)}
                  onClick={() => handleSelectStep(step, pos)}
                >
                  <span className="subject-flow-step-badge tabular-nums">
                    {step.stepLabel || `Étape ${pos + 1}`}
                  </span>
                  <span className="fw-bold small text-white">{step.title}</span>
                  {step.metricTag ? (
                    <span className="subject-flow-metric-tag">{step.metricTag}</span>
                  ) : null}
                </button>
              )
            })}
          </div>

          {/* Panneau de détail synchronisé */}
          {activeStep ? (
            <div className="subject-sim-explanation">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                <span className="fw-bold text-white">
                  <span>{activeStep.stepLabel || `Étape ${activePos + 1}`}</span>
                  {activeStep.title ? (
                    <span translate="no">{` — ${translateText(activeStep.title, language)}`}</span>
                  ) : null}
                </span>
                {activeStep.metricTag ? (
                  <span className="subject-flow-metric-tag mt-0">{activeStep.metricTag}</span>
                ) : null}
              </div>
              <p className="mb-0 text-muted-skillup small">{activeStep.detail}</p>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="table-responsive subject-flow-table-wrap">
          <table className="subject-flow-table">
            <thead>
              <tr>
                <th scope="col">Aspect</th>
                <th scope="col" className="is-naive">
                  Approche naïve
                </th>
                <th scope="col" className="is-structured">
                  Approche structurée
                </th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.aspect}</th>
                  <td>{row.naiveApproach}</td>
                  <td>{row.structuredApproach}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

const LocalizedSubjectFlowDiagram = withLocalization(SubjectFlowDiagram)

export default LocalizedSubjectFlowDiagram

