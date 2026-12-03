import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useEffect, useRef, useState } from 'react'

// Lecteur d'artefacts texte du Studio (Résumés & Rapports) avec copie et export .txt
function StudioTextViewer({ artifact, onExport }) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  async function handleCopy() {
    const text = typeof artifact.content === 'string' ? artifact.content : ''
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      }
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      setCopied(true)
      timerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Presse-papiers indisponible
    }
  }

  return (
    <div className="studio-viewer-card glass-inner">
      <div className="studio-viewer-toolbar">
        <span className="badge-categorie">{artifact.formatLabel}</span>
        <div className="d-flex align-items-center gap-1">
          <button
            type="button"
            className={`chat-copy-btn ${copied ? 'is-copied' : ''}`}
            onClick={handleCopy}
            aria-label={copied ? 'Contenu copié' : 'Copier le contenu'}
            title={copied ? 'Copié' : 'Copier'}
          >
            <i className={`bi ${copied ? 'bi-check2' : 'bi-copy'}`} aria-hidden="true"></i>
          </button>
          <button
            type="button"
            className="chat-copy-btn"
            onClick={() => onExport(artifact)}
            aria-label="Exporter en fichier texte"
            title="Exporter .txt"
          >
            <i className="bi bi-download" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <div className="studio-text-body">{artifact.content}</div>
    </div>
  )
}

const LocalizedStudioTextViewer = withLocalization(StudioTextViewer)

export default LocalizedStudioTextViewer

