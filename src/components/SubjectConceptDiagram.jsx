import { withLocalization } from '../i18n/withLocalization.jsx'
import { useId, useState } from 'react'
import { useLanguage } from '../i18n/languageCore.js'
import { translateText } from '../i18n/translations.js'

// Positions des 4 pôles pédagogiques autour du nœud central dans le viewBox 680x340
const NODE_LAYOUTS = [
  { cx: 136, cy: 76, tone: 'accent', stroke: 'var(--accent-500)', labelColor: 'var(--accent-ink)', soft: 'rgba(255, 107, 44, 0.18)' },
  { cx: 544, cy: 76, tone: 'mint', stroke: 'var(--mint)', labelColor: 'var(--mint)', soft: 'rgba(143, 230, 201, 0.16)' },
  { cx: 136, cy: 264, tone: 'amber', stroke: 'var(--amber)', labelColor: 'var(--amber)', soft: 'rgba(255, 201, 112, 0.16)' },
  { cx: 544, cy: 264, tone: 'ink', stroke: 'var(--accent-text)', labelColor: 'var(--accent-ink)', soft: 'rgba(255, 154, 94, 0.16)' },
]

// Tronque proprement un libellé pour tenir dans une boîte SVG fixe (par points de code Unicode)
function truncateDiagramText(text, maxLen = 22) {
  const clean = typeof text === 'string' ? text.trim() : ''
  const chars = Array.from(clean)
  if (chars.length <= maxLen) {
    return clean
  }
  return `${chars.slice(0, maxLen - 1).join('')}…`
}

// Schéma conceptuel interactif à 4 pôles avec Mode Exploration et Mode Simulation pas-à-pas
// Props : profile (objet retourné par resolveSubjectProfile)
function SubjectConceptDiagram({ profile }) {
  const { language } = useLanguage()
  const isRtl = language === 'ar'
  const rawUid = useId().replace(/:/g, '')
  const centerGlowId = `subject-diagram-glow-${rawUid}`
  const gridPatternId = `subject-diagram-grid-${rawUid}`

  const nodes = Array.isArray(profile?.diagramNodes) ? profile.diagramNodes.slice(0, 4) : []
  const scenario = profile?.interactiveScenario || null
  const simSteps = Array.isArray(scenario?.steps) ? scenario.steps : []
  const hasSimulation = simSteps.length > 0

  const [selectedNodeId, setSelectedNodeId] = useState(nodes[0]?.id || '')
  const [interactionMode, setInteractionMode] = useState('explore')
  const [simStepIndex, setSimStepIndex] = useState(0)
  const [diagramAnnouncement, setDiagramAnnouncement] = useState('')

  if (nodes.length === 0) {
    return null
  }

  const isSimulateMode = interactionMode === 'simulate' && hasSimulation
  const safeSimIndex =
    simStepIndex >= 0 && simStepIndex < simSteps.length ? simStepIndex : 0
  const activeSimStep = isSimulateMode ? simSteps[safeSimIndex] : null
  const effectiveSelectedNodeId = activeSimStep?.nodeId || selectedNodeId

  const activeNode =
    nodes.find((node) => node.id === effectiveSelectedNodeId) || nodes[0]
  const activeIndex = nodes.findIndex((node) => node.id === activeNode.id)
  const activeLayout = NODE_LAYOUTS[activeIndex] || NODE_LAYOUTS[0]
  const fullCenterTitle = translateText(profile.displayTitle, language)
  const fullCenterDomain = translateText(profile.domainLabel, language)
  const centerTitle = truncateDiagramText(fullCenterTitle, 18)
  const centerDomain = truncateDiagramText(fullCenterDomain, 24)

  function handleSelectNode(nodeId) {
    setSelectedNodeId(nodeId)
    const matchedNodeIdx = nodes.findIndex((n) => n.id === nodeId)
    const matchedNode = nodes[matchedNodeIdx]
    if (isSimulateMode) {
      const matchedStepPos = simSteps.findIndex((step) => step.nodeId === nodeId)
      if (matchedStepPos >= 0) {
        setSimStepIndex(matchedStepPos)
        const stepObj = simSteps[matchedStepPos]
        const stepLabel = translateText(
          `Étape ${matchedStepPos + 1} / ${simSteps.length} · ${matchedNode?.title || ''}`,
          language,
        )
        const actionLabel = translateText(stepObj?.actionLabel || '', language)
        setDiagramAnnouncement(actionLabel ? `${stepLabel} — ${actionLabel}` : stepLabel)
        return
      }
    }
    if (matchedNode) {
      const poleHeader = translateText(
        `Pôle ${String(matchedNodeIdx + 1).padStart(2, '0')} · ${matchedNode.role}`,
        language,
      )
      const nodeTitle = translateText(matchedNode.title || '', language)
      setDiagramAnnouncement(`${poleHeader} — ${nodeTitle}`)
    }
  }

  function handleStepChange(nextIndex) {
    setSimStepIndex(nextIndex)
    const stepObj = simSteps[nextIndex]
    const nodeObj = nodes.find((n) => n.id === stepObj?.nodeId)
    const stepLabel = translateText(
      `Étape ${nextIndex + 1} / ${simSteps.length} · ${nodeObj?.title || ''}`,
      language,
    )
    const actionLabel = translateText(stepObj?.actionLabel || '', language)
    setDiagramAnnouncement(actionLabel ? `${stepLabel} — ${actionLabel}` : stepLabel)
  }

  return (
    <section
      id="subject-section-schema"
      className="glass p-4 p-md-4 mb-4"
      aria-labelledby={`diagram-heading-${rawUid}`}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <div className="eyebrow mb-1">Architecture pédagogique</div>
          <h2 id={`diagram-heading-${rawUid}`} className="h5 fw-bold mb-1">
            Schéma conceptuel interactif
          </h2>
          <p className="text-muted-skillup small mb-0">
            {isSimulateMode
              ? scenario?.prompt ||
                'Simule le scénario pas à pas pour observer l’évolution des états sur chaque pôle.'
              : 'Sélectionne l’un des 4 pôles du schéma (clic ou clavier) pour explorer les notions clés et un exemple concret.'}
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="pill-cat tabular-nums">
            <i className="bi bi-diagram-3 text-accent" aria-hidden="true"></i>
            <span>{`${nodes.length} pôles interactifs`}</span>
          </span>

          {hasSimulation ? (
            <div
              className="subject-sim-mode-bar"
              role="group"
              aria-label="Mode du schéma conceptuel"
            >
              <button
                type="button"
                className={`filter-pill-btn ${!isSimulateMode ? 'is-active' : ''}`}
                aria-pressed={!isSimulateMode}
                onClick={() => {
                  setInteractionMode('explore')
                  setDiagramAnnouncement(translateText('Mode Exploration', language))
                }}
              >
                Mode Exploration
              </button>
              <button
                type="button"
                className={`filter-pill-btn ${isSimulateMode ? 'is-active' : ''}`}
                aria-pressed={isSimulateMode}
                onClick={() => {
                  setInteractionMode('simulate')
                  setDiagramAnnouncement(translateText('Mode Simulation', language))
                }}
              >
                Mode Simulation
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite" translate="no">
        {diagramAnnouncement}
      </p>

      {/* Sélecteur rapide en pilules synchronisé avec les nœuds SVG (cibles tactiles >= 44px sur mobile) */}
      <div className="d-flex flex-wrap gap-2 mb-3" role="toolbar" aria-label="Pôles du schéma">
        {nodes.map((node, pos) => {
          const isSelected = node.id === activeNode.id
          return (
            <button
              key={node.id}
              type="button"
              className={`subject-diagram-tab ${isSelected ? 'is-active' : ''}`}
              aria-pressed={isSelected}
              onClick={() => handleSelectNode(node.id)}
            >
              <span className="subject-diagram-tab-num tabular-nums">
                {String(pos + 1).padStart(2, '0')}
              </span>
              <span>{node.title}</span>
            </button>
          )
        })}
      </div>

      {/* Barre de pilotage de simulation pas-à-pas */}
      {isSimulateMode ? (
        <div className="subject-sim-controls mb-3">
          <div className="subject-sim-step-pills" role="group" aria-label="Étapes de simulation">
            {simSteps.map((step, stepPos) => {
              const isCurrent = stepPos === safeSimIndex
              return (
                <button
                  key={step.id}
                  type="button"
                  className={`subject-sim-step-btn ${isCurrent ? 'is-active' : ''}`}
                  aria-pressed={isCurrent}
                  onClick={() => handleStepChange(stepPos)}
                >
                  <span className="tabular-nums">
                    {String(stepPos + 1).padStart(2, '0')}
                  </span>
                  <span>{step.actionLabel}</span>
                </button>
              )
            })}
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              className="btn-glass btn-sm subject-back-btn"
              disabled={safeSimIndex <= 0}
              onClick={() => handleStepChange(Math.max(0, safeSimIndex - 1))}
            >
              <i className="bi bi-arrow-left" aria-hidden="true"></i>
              <span>Précédent</span>
            </button>
            <button
              type="button"
              className="btn-skillup btn-sm subject-back-btn"
              disabled={safeSimIndex >= simSteps.length - 1}
              onClick={() =>
                handleStepChange(Math.min(simSteps.length - 1, safeSimIndex + 1))
              }
            >
              <span>Étape suivante</span>
              <i className="bi bi-arrow-right" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className="btn-glass btn-sm subject-back-btn"
              onClick={() => handleStepChange(0)}
            >
              <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
              <span>Réinitialiser</span>
            </button>
          </div>
        </div>
      ) : null}

      <div className="subject-diagram-layout">
        {/* Canevas SVG déclaratif centré sur le sujet (navigation clavier/AT via les pilules ci-dessus) */}
        <div className="glass-inner subject-diagram-canvas-wrap">
          <svg
            viewBox="0 0 680 340"
            className="subject-diagram-svg"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id={centerGlowId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FF6B2C" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#FF6B2C" stopOpacity="0" />
              </radialGradient>
              <pattern
                id={gridPatternId}
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="14" cy="14" r="1" fill="var(--diagram-grid-dot)" />
              </pattern>
            </defs>

            <rect width="680" height="340" rx="16" fill="var(--diagram-surface)" />
            <rect width="680" height="340" rx="16" fill={`url(#${gridPatternId})`} />
            <circle cx="340" cy="170" r="145" fill={`url(#${centerGlowId})`} />

            {/* Courbes de liaison entre le nœud central et les 4 pôles */}
            {nodes.map((node, pos) => {
              const layout = NODE_LAYOUTS[pos] || NODE_LAYOUTS[0]
              const isSelected = node.id === activeNode.id
              const ctrlX = layout.cx < 340 ? 255 : 425
              const pathD = `M 340 170 C ${ctrlX} 170, ${ctrlX} ${layout.cy}, ${layout.cx} ${layout.cy}`

              return (
                <path
                  key={`edge-${node.id}`}
                  d={pathD}
                  fill="none"
                  stroke={isSelected ? layout.stroke : 'var(--diagram-edge)'}
                  strokeWidth={isSelected ? '2.6' : '1.4'}
                  strokeDasharray={isSelected ? undefined : '5 5'}
                />
              )
            })}

            {/* Nœud central du sujet */}
            <g translate="no">
              <title>{`${fullCenterDomain} — ${fullCenterTitle}`}</title>
              <rect
                x="246"
                y="126"
                width="188"
                height="88"
                rx="20"
                fill="var(--diagram-center-bg)"
                stroke="var(--accent-500)"
                strokeWidth="2"
              />
              <text
                x="340"
                y="156"
                textAnchor="middle"
                direction={isRtl ? 'rtl' : 'ltr'}
                unicodeBidi={isRtl ? 'embed' : 'plaintext'}
                fill="var(--accent-ink)"
                fontSize="11"
                fontWeight="700"
              >
                {centerDomain}
              </text>
              <text
                x="340"
                y="182"
                textAnchor="middle"
                direction={isRtl ? 'rtl' : 'ltr'}
                unicodeBidi={isRtl ? 'embed' : 'plaintext'}
                fill="var(--diagram-text)"
                fontSize="16"
                fontWeight="800"
              >
                {centerTitle}
              </text>
              <text
                x="340"
                y="201"
                textAnchor="middle"
                direction={isRtl ? 'rtl' : 'ltr'}
                unicodeBidi={isRtl ? 'embed' : 'plaintext'}
                fill="var(--diagram-text-muted)"
                fontSize="11"
                fontWeight="600"
              >
                {translateText(
                  isSimulateMode ? `Simulation · ${safeSimIndex + 1}/${simSteps.length}` : 'Cœur du sujet',
                  language,
                )}
              </text>
            </g>

            {/* 4 nœuds pôles cliquables */}
            {nodes.map((node, pos) => {
              const layout = NODE_LAYOUTS[pos] || NODE_LAYOUTS[0]
              const isSelected = node.id === activeNode.id
              const boxW = 204
              const boxH = 74
              const boxX = layout.cx - boxW / 2
              const boxY = layout.cy - boxH / 2
              const poleTextX = isRtl ? boxX + boxW - 16 : boxX + 16
              const fullNodeRole = translateText(node.role, language)
              const fullNodeTitle = translateText(node.title, language)

              return (
                <g
                  key={node.id}
                  translate="no"
                  className={`subject-diagram-node ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleSelectNode(node.id)}
                >
                  <title>{`${String(pos + 1).padStart(2, '0')} · ${fullNodeRole} — ${fullNodeTitle}`}</title>
                  <rect
                    x={boxX}
                    y={boxY}
                    width={boxW}
                    height={boxH}
                    rx="16"
                    fill={isSelected ? layout.soft : 'var(--diagram-node-alt)'}
                    stroke={isSelected ? layout.stroke : 'var(--diagram-node-border)'}
                    strokeWidth={isSelected ? '2.2' : '1.2'}
                  />
                  <text
                    x={poleTextX}
                    y={boxY + 25}
                    textAnchor="start"
                    direction={isRtl ? 'rtl' : 'ltr'}
                    unicodeBidi={isRtl ? 'embed' : 'plaintext'}
                    fill={layout.labelColor}
                    fontSize="11"
                    fontWeight="700"
                  >
                    {`${String(pos + 1).padStart(2, '0')} · ${truncateDiagramText(fullNodeRole, 20)}`}
                  </text>
                  <text
                    x={poleTextX}
                    y={boxY + 48}
                    textAnchor="start"
                    direction={isRtl ? 'rtl' : 'ltr'}
                    unicodeBidi={isRtl ? 'embed' : 'plaintext'}
                    fill="var(--diagram-text)"
                    fontSize="14"
                    fontWeight="700"
                  >
                    {truncateDiagramText(fullNodeTitle, 19)}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Panneau de détail synchronisé : exploration libre ou simulation pas-à-pas */}
        <div className={`glass-inner subject-diagram-panel is-${activeLayout.tone}`}>
          {isSimulateMode && activeSimStep ? (
            <>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <span className="pill-cat tabular-nums">
                  {`Étape ${safeSimIndex + 1} / ${simSteps.length} · ${activeNode.title}`}
                </span>
              </div>

              <h3 className="h5 fw-bold mb-1">
                {scenario?.title || 'Simulation interactive'}
              </h3>
              <p className="text-accent small fw-semibold mb-3">
                {`Action : ${activeSimStep.actionLabel}`}
              </p>

              <div className="subject-sim-diff mb-3">
                <div className="subject-sim-state-card is-input">
                  <div className="eyebrow mb-1">État d&apos;entrée</div>
                  <div className="small text-white">{activeSimStep.inputState}</div>
                </div>
                <div className="subject-sim-state-card is-output">
                  <div className="eyebrow mb-1">État de sortie</div>
                  <div className="small text-white">{activeSimStep.outputState}</div>
                </div>
              </div>

              <div className="subject-sim-explanation mt-auto">
                <div className="eyebrow mb-1">Observation</div>
                <p className="mb-0 small text-muted-skillup">{activeSimStep.explanation}</p>
              </div>
            </>
          ) : (
            <>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span className="pill-cat tabular-nums">
                  {`Pôle ${String(activeIndex + 1).padStart(2, '0')} · ${activeNode.role}`}
                </span>
              </div>

              <h3 className="h5 fw-bold mb-2">{activeNode.title}</h3>
              <p className="text-muted-skillup small mb-3">{activeNode.description}</p>

              {activeNode.example ? (
                <div className="subject-diagram-example mb-3">
                  <div className="eyebrow mb-1">Exemple concret</div>
                  <p className="small mb-0 text-white">{activeNode.example}</p>
                </div>
              ) : null}

              {Array.isArray(activeNode.keywords) && activeNode.keywords.length > 0 ? (
                <div className="mt-auto">
                  <div className="eyebrow mb-2">Mots-clés associés</div>
                  <div className="d-flex flex-wrap gap-2">
                    {activeNode.keywords.map((kw) => (
                      <span key={`${activeNode.id}-${kw}`} className="studio-video-chip">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  )
}

const LocalizedSubjectConceptDiagram = withLocalization(SubjectConceptDiagram)

export default LocalizedSubjectConceptDiagram

