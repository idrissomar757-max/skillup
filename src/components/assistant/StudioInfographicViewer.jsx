import { withLocalization } from '../../i18n/withLocalization.jsx'
// Visionneuse d'Infographie visuelle en charte sombre SkillUp dans le Studio
function StudioInfographicViewer({ artifact, onExport }) {
  const data = artifact?.content && typeof artifact.content === 'object' ? artifact.content : {}
  const subtitle = typeof data.subtitle === 'string' ? data.subtitle.trim() : ''
  const takeaway = typeof data.takeaway === 'string' ? data.takeaway.trim() : ''

  const highlights = (Array.isArray(data.highlights) ? data.highlights : [])
    .filter((entry) => entry && typeof entry.value === 'string' && typeof entry.label === 'string')
    .map((entry, pos) => ({
      uid: entry.id || `hl-${pos}-${entry.value.slice(0, 8)}`,
      value: entry.value,
      label: entry.label,
    }))

  const steps = (Array.isArray(data.steps) ? data.steps : [])
    .filter((entry) => entry && typeof entry.title === 'string')
    .map((entry, pos) => ({
      uid: entry.id || `st-${pos}-${entry.title.slice(0, 8)}`,
      title: entry.title,
      detail: typeof entry.detail === 'string' ? entry.detail : '',
    }))

  const comparison =
    data.comparison && typeof data.comparison === 'object' ? data.comparison : null
  const leftPoints = Array.isArray(comparison?.leftPoints)
    ? comparison.leftPoints.filter((pt) => typeof pt === 'string' && pt.trim())
    : []
  const rightPoints = Array.isArray(comparison?.rightPoints)
    ? comparison.rightPoints.filter((pt) => typeof pt === 'string' && pt.trim())
    : []
  const hasComparison = leftPoints.length > 0 || rightPoints.length > 0

  const isEmpty = highlights.length === 0 && steps.length === 0 && !hasComparison && !takeaway

  return (
    <div className="glass-inner studio-viewer-card">
      <div className="studio-viewer-toolbar">
        <span className="pill-cat">
          <i className={`bi ${artifact.icon} me-1`} aria-hidden="true"></i>
          {artifact.formatLabel}
        </span>

        <button
          type="button"
          className="assistant-icon-btn"
          onClick={() => onExport(artifact)}
          aria-label="Exporter cette infographie en .txt"
          title="Exporter .txt"
        >
          <i className="bi bi-download" aria-hidden="true"></i>
        </button>
      </div>

      {isEmpty ? (
        <p className="text-muted-skillup small mb-0">
          Aucun bloc exploitable n’a été généré pour cette infographie. Essaie de la relancer.
        </p>
      ) : (
        <div className="d-flex flex-column gap-3">
          {/* En-tête infographique SkillUp */}
          <div className="studio-infog-hero">
            <div className="studio-slide-glow" aria-hidden="true" />
            <div className="eyebrow mb-1">Infographie SkillUp</div>
            <div className="fw-bold fs-6">{data.title || artifact.title}</div>
            {subtitle && <p className="text-muted-skillup small mb-0 mt-1">{subtitle}</p>}
          </div>

          {/* Cartes chiffres / repères clés */}
          {highlights.length > 0 && (
            <div className="studio-infog-kpis">
              {highlights.map((stat, pos) => (
                <div
                  key={stat.uid}
                  className={`studio-infog-kpi ${pos % 2 === 1 ? 'is-mint' : ''}`}
                >
                  <div className="studio-infog-kpi-val tabular-nums">{stat.value}</div>
                  <div className="studio-infog-kpi-label">{stat.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Frise numérotée des étapes clés */}
          {steps.length > 0 && (
            <div>
              <div className="eyebrow mb-2">Étapes essentielles</div>
              <div className="studio-infog-steps">
                {steps.map((stepEntry, pos) => (
                  <div key={stepEntry.uid} className="studio-infog-step">
                    <span className="studio-infog-step-num tabular-nums">
                      {String(pos + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="fw-bold small">{stepEntry.title}</div>
                      {stepEntry.detail && (
                        <p className="text-muted-skillup small mb-0 mt-1">{stepEntry.detail}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comparatif 2 colonnes si fourni */}
          {hasComparison && (
            <div className="studio-infog-compare">
              <div className="studio-infog-col is-left">
                <div className="small fw-bold mb-2">
                  <i className="bi bi-check-circle me-1 studio-feedback-ok" aria-hidden="true"></i>
                  {comparison?.leftTitle || 'Points forts'}
                </div>
                <ul className="studio-infog-list mb-0">
                  {leftPoints.map((pt, pos) => (
                    <li key={`left-${pos}-${pt.slice(0, 10)}`}>{pt}</li>
                  ))}
                </ul>
              </div>

              <div className="studio-infog-col is-right">
                <div className="small fw-bold mb-2">
                  <i
                    className="bi bi-exclamation-circle me-1 text-accent"
                    aria-hidden="true"
                  ></i>
                  {comparison?.rightTitle || 'Points de vigilance'}
                </div>
                <ul className="studio-infog-list mb-0">
                  {rightPoints.map((pt, pos) => (
                    <li key={`right-${pos}-${pt.slice(0, 10)}`}>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Encadré À retenir */}
          {takeaway && (
            <div className="studio-infog-takeaway">
              <div className="eyebrow mb-1">
                <i className="bi bi-stars me-1" aria-hidden="true"></i>À retenir
              </div>
              <div className="small">{takeaway}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const LocalizedStudioInfographicViewer = withLocalization(StudioInfographicViewer)

export default LocalizedStudioInfographicViewer

