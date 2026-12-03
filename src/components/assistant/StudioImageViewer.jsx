import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useState } from 'react'
import {
  downloadSvgAsPng,
  downloadSvgFile,
  sanitizeSvgMarkup,
  svgToDataUrl,
} from '../../utils/mediaExport.js'

// Visionneuse d'Image / Visuel pédagogique (SVG nettoyé affiché dans <img> + export PNG/SVG)
function StudioImageViewer({ artifact, onExport }) {
  const data = artifact?.content && typeof artifact.content === 'object' ? artifact.content : {}
  const title = (typeof data.title === 'string' && data.title.trim()) || artifact?.title || 'Visuel'
  const caption = typeof data.caption === 'string' ? data.caption.trim() : ''
  const cleanSvg = sanitizeSvgMarkup(data.svg)
  const imageSrc = svgToDataUrl(cleanSvg)

  const [isExportingPng, setIsExportingPng] = useState(false)
  const [exportNotice, setExportNotice] = useState('')

  async function handleDownloadPng() {
    if (!cleanSvg || isExportingPng) {
      return
    }
    setIsExportingPng(true)
    setExportNotice('')
    try {
      await downloadSvgAsPng(cleanSvg, title)
    } catch {
      setExportNotice("Impossible d'exporter en PNG. Utilise l'export .svg.")
    } finally {
      setIsExportingPng(false)
    }
  }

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
          aria-label="Exporter la description en .txt"
          title="Exporter .txt"
        >
          <i className="bi bi-file-text" aria-hidden="true"></i>
        </button>
      </div>

      {!imageSrc ? (
        <p className="text-muted-skillup small mb-0">
          Le visuel n’a pas pu être assemblé correctement. Essaie de relancer ce format.
        </p>
      ) : (
        <div className="d-flex flex-column gap-3">
          {/* Cadre visuel sécurisé : SVG nettoyé rendu dans <img> (zéro injection DOM) */}
          <div className="studio-image-frame">
            <img src={imageSrc} alt={title} className="studio-image-preview" />
          </div>

          {caption && <p className="text-muted-skillup small mb-0">{caption}</p>}

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              className="btn-skillup btn-sm"
              onClick={handleDownloadPng}
              disabled={isExportingPng}
            >
              <i className="bi bi-download me-1" aria-hidden="true"></i>
              {isExportingPng ? 'Export PNG…' : 'Télécharger .png'}
            </button>

            <button
              type="button"
              className="btn-glass btn-sm"
              onClick={() => downloadSvgFile(cleanSvg, title)}
            >
              <i className="bi bi-filetype-svg me-1" aria-hidden="true"></i>
              Télécharger .svg
            </button>
          </div>

          {exportNotice && (
            <div className="skillup-field-error mt-0" role="alert">
              <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
              <span>{exportNotice}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const LocalizedStudioImageViewer = withLocalization(StudioImageViewer)

export default LocalizedStudioImageViewer

