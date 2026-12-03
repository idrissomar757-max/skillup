import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useState } from 'react'

const BRANCH_TONES = ['tone-ember', 'tone-mint', 'tone-amber', 'tone-peach']

// Visionneuse de Mind Map (carte mentale visuelle à branches repliables) dans le Studio SkillUp
function StudioMindMapViewer({ artifact, onExport }) {
  const centerLabel =
    (typeof artifact?.content?.center === 'string' && artifact.content.center.trim()) ||
    artifact?.title ||
    'Notion centrale'

  const branches = (Array.isArray(artifact?.content?.branches) ? artifact.content.branches : [])
    .filter((branch) => branch && typeof branch.title === 'string')
    .map((branch, pos) => ({
      uid: branch.id || `mm-branch-${pos}-${branch.title.slice(0, 12)}`,
      title: branch.title,
      tone: BRANCH_TONES[pos % BRANCH_TONES.length],
      subItems: Array.isArray(branch.items)
        ? branch.items.filter((sub) => typeof sub === 'string' && sub.trim())
        : [],
    }))

  const [collapsedIds, setCollapsedIds] = useState([])

  const allCollapsed = branches.length > 0 && collapsedIds.length === branches.length

  function handleToggleBranch(uid) {
    setCollapsedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid],
    )
  }

  function handleToggleAll() {
    if (allCollapsed) {
      setCollapsedIds([])
    } else {
      setCollapsedIds(branches.map((branch) => branch.uid))
    }
  }

  return (
    <div className="glass-inner studio-viewer-card">
      <div className="studio-viewer-toolbar">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="pill-cat">
            <i className={`bi ${artifact.icon} me-1`} aria-hidden="true"></i>
            {artifact.formatLabel}
          </span>
          {branches.length > 0 && (
            <span className="studio-score-pill tabular-nums">
              {branches.length} branche{branches.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        <div className="d-flex align-items-center gap-1">
          {branches.length > 0 && (
            <button
              type="button"
              className="assistant-icon-btn"
              onClick={handleToggleAll}
              aria-label={allCollapsed ? 'Tout déplier' : 'Tout replier'}
              title={allCollapsed ? 'Tout déplier' : 'Tout replier'}
            >
              <i
                className={`bi ${allCollapsed ? 'bi-arrows-expand' : 'bi-arrows-collapse'}`}
                aria-hidden="true"
              ></i>
            </button>
          )}
          <button
            type="button"
            className="assistant-icon-btn"
            onClick={() => onExport(artifact)}
            aria-label="Exporter cette mind map en .txt"
            title="Exporter .txt"
          >
            <i className="bi bi-download" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      {branches.length === 0 ? (
        <p className="text-muted-skillup small mb-0">
          Aucune branche exploitable n’a été générée pour cette carte mentale.
        </p>
      ) : (
        <div className="studio-mindmap-canvas">
          {/* Nœud central SkillUp */}
          <div className="studio-mindmap-root">
            <span className="studio-mindmap-root-icon" aria-hidden="true">
              <i className="bi bi-diagram-3-fill"></i>
            </span>
            <span className="fw-bold">{centerLabel}</span>
          </div>

          <div className="studio-mindmap-trunk" aria-hidden="true" />

          {/* Branches reliées */}
          <div className="studio-mindmap-branches">
            {branches.map((branch, bPos) => {
              const isCollapsed = collapsedIds.includes(branch.uid)
              return (
                <div key={branch.uid} className={`studio-mindmap-branch ${branch.tone}`}>
                  <button
                    type="button"
                    className="studio-mindmap-branch-head"
                    onClick={() => handleToggleBranch(branch.uid)}
                    aria-expanded={!isCollapsed}
                  >
                    <span className="studio-mindmap-index tabular-nums">
                      {String(bPos + 1).padStart(2, '0')}
                    </span>
                    <span className="fw-bold small flex-grow-1 text-start">{branch.title}</span>
                    <i
                      className={`bi ${isCollapsed ? 'bi-chevron-down' : 'bi-chevron-up'} small`}
                      aria-hidden="true"
                    ></i>
                  </button>

                  {!isCollapsed && branch.subItems.length > 0 && (
                    <ul className="studio-mindmap-leaves mb-0">
                      {branch.subItems.map((leafText, leafPos) => (
                        <li
                          key={`${branch.uid}-leaf-${leafPos}-${leafText.slice(0, 10)}`}
                          className="studio-mindmap-leaf"
                        >
                          {leafText}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

const LocalizedStudioMindMapViewer = withLocalization(StudioMindMapViewer)

export default LocalizedStudioMindMapViewer

