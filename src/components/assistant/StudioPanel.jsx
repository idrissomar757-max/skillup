import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useState } from 'react'
import { EMPTY_LIST, STUDIO_FORMATS } from '../../utils/constants.js'
import ErrorMessage from '../ErrorMessage.jsx'
import AssistantThinkingLoader from './AssistantThinkingLoader.jsx'
import StudioTextViewer from './StudioTextViewer.jsx'
import StudioQuizViewer from './StudioQuizViewer.jsx'
import StudioFlashcardsViewer from './StudioFlashcardsViewer.jsx'
import StudioSlidesViewer from './StudioSlidesViewer.jsx'
import StudioMindMapViewer from './StudioMindMapViewer.jsx'
import StudioInfographicViewer from './StudioInfographicViewer.jsx'
import StudioAudioViewer from './StudioAudioViewer.jsx'
import StudioVideoViewer from './StudioVideoViewer.jsx'
import StudioImageViewer from './StudioImageViewer.jsx'

// Panneau Studio pédagogique (façon NotebookLM) : génération et consultation d'artefacts
function StudioPanel({
  isOpen,
  isExpanded,
  onClose,
  onToggleExpand,
  artifacts = EMPTY_LIST,
  activeArtifactId,
  onSelectArtifact,
  onDeleteArtifact,
  onGenerateArtifact,
  onExportArtifact,
  isGenerating,
  generatingFormatId,
  studioError,
  hasConversationSource,
  // Sans clé IA configurée, les formats sont grisés au lieu d'échouer au clic
  isAvailable = true,
  unavailableMessage = '',
}) {
  const [studioTopic, setStudioTopic] = useState('')

  const activeArtifact = artifacts.find((art) => art.id === activeArtifactId) || null
  const generatingFormat = STUDIO_FORMATS.find((fmt) => fmt.id === generatingFormatId) || null
  const generatingLabel = generatingFormat
    ? `Création : ${generatingFormat.label}…`
    : 'Création du support…'

  function handleFormatClick(format) {
    onGenerateArtifact(format, studioTopic.trim())
  }

  function renderViewer(artifact) {
    if (!artifact) {
      return null
    }
    if (artifact.formatId === 'quiz') {
      return (
        <StudioQuizViewer key={artifact.id} artifact={artifact} onExport={onExportArtifact} />
      )
    }
    if (artifact.formatId === 'flashcards') {
      return (
        <StudioFlashcardsViewer
          key={artifact.id}
          artifact={artifact}
          onExport={onExportArtifact}
        />
      )
    }
    if (artifact.formatId === 'slides') {
      return (
        <StudioSlidesViewer key={artifact.id} artifact={artifact} onExport={onExportArtifact} />
      )
    }
    if (artifact.formatId === 'mindmap') {
      return (
        <StudioMindMapViewer key={artifact.id} artifact={artifact} onExport={onExportArtifact} />
      )
    }
    if (artifact.formatId === 'infographie') {
      return (
        <StudioInfographicViewer
          key={artifact.id}
          artifact={artifact}
          onExport={onExportArtifact}
        />
      )
    }
    if (artifact.formatId === 'audio') {
      return (
        <StudioAudioViewer key={artifact.id} artifact={artifact} onExport={onExportArtifact} />
      )
    }
    if (artifact.formatId === 'video') {
      return (
        <StudioVideoViewer key={artifact.id} artifact={artifact} onExport={onExportArtifact} />
      )
    }
    if (artifact.formatId === 'image') {
      return (
        <StudioImageViewer key={artifact.id} artifact={artifact} onExport={onExportArtifact} />
      )
    }
    return <StudioTextViewer key={artifact.id} artifact={artifact} onExport={onExportArtifact} />
  }

  return (
    <aside
      id="assistant-studio-panel"
      aria-label="Studio pédagogique SkillUp"
      className={`glass studio-panel ${isOpen ? 'is-open' : ''} ${
        isExpanded ? 'is-expanded' : ''
      }`}
    >
      <div className="studio-panel-header">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <span className="ai-badge-icon" aria-hidden="true">
            <i className="bi bi-grid-1x2-fill"></i>
          </span>
          <div className="min-w-0">
            <div className="fw-bold text-truncate">Studio</div>
            <div className="text-subtle-skillup text-truncate">
              {hasConversationSource ? 'Basé sur cette discussion' : 'Saisis un sujet ci-dessous'}
            </div>
          </div>
        </div>

        <div className="d-flex align-items-center gap-1">
          <button
            type="button"
            className="assistant-icon-btn d-none d-xl-inline-flex"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Réduire le Studio' : 'Agrandir le Studio'}
            title={isExpanded ? 'Réduire' : 'Agrandir'}
          >
            <i
              className={`bi ${
                isExpanded ? 'bi-arrows-angle-contract' : 'bi-arrows-angle-expand'
              }`}
              aria-hidden="true"
            ></i>
          </button>
          <button
            type="button"
            className="assistant-icon-btn"
            onClick={onClose}
            aria-label="Fermer le Studio"
            title="Fermer"
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <div className="studio-panel-body">
        {/* Vue détaillée d'un artefact sélectionné */}
        {activeArtifact ? (
          <div className="d-flex flex-column gap-3">
            <div className="d-flex align-items-center justify-content-between gap-2">
              <button
                type="button"
                className="studio-back-btn"
                onClick={() => onSelectArtifact(null)}
              >
                <i className="bi bi-arrow-left" aria-hidden="true"></i>
                <span>Tous les formats</span>
              </button>
              <span className="text-subtle-skillup tabular-nums">{activeArtifact.createdAt}</span>
            </div>

            <h2 className="h6 fw-bold mb-0">{activeArtifact.title}</h2>
            {renderViewer(activeArtifact)}
          </div>
        ) : (
          <>
            {/* Sujet optionnel pour générer un artefact même sans conversation préalable */}
            <div className="mb-3">
              <label htmlFor="studio-topic-input" className="eyebrow d-block mb-1">
                Sujet cible (facultatif)
              </label>
              <input
                id="studio-topic-input"
                type="text"
                className="studio-topic-input"
                placeholder={
                  hasConversationSource
                    ? 'Laisser vide pour utiliser la discussion…'
                    : 'Ex. Les hooks React, les jointures SQL…'
                }
                value={studioTopic}
                onChange={(e) => setStudioTopic(e.target.value)}
                disabled={isGenerating || !isAvailable}
              />
            </div>

            {/* Grille des formats générateurs */}
            <div className="eyebrow mb-2">Créer un support</div>
            {!isAvailable && unavailableMessage && (
              <p className="text-subtle-skillup small mb-2" role="status">
                {unavailableMessage}
              </p>
            )}
            <div className="studio-formats-grid mb-3">
              {STUDIO_FORMATS.map((fmt) => {
                const isBusy = isGenerating && generatingFormatId === fmt.id
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    className={`studio-format-btn ${isBusy ? 'is-generating' : ''}`}
                    onClick={() => handleFormatClick(fmt)}
                    disabled={isGenerating || !isAvailable}
                    title={fmt.description}
                  >
                    <span className="studio-format-icon" aria-hidden="true">
                      <i className={`bi ${fmt.icon}`}></i>
                    </span>
                    <span className="min-w-0 text-start">
                      <span className="d-block small fw-bold">{fmt.label}</span>
                      <span className="d-block studio-format-desc">{fmt.description}</span>
                    </span>
                  </button>
                )
              })}
            </div>

            {isGenerating && (
              <div className="mb-3 py-2">
                <AssistantThinkingLoader label={generatingLabel} compact />
              </div>
            )}

            {studioError && !isGenerating && (
              <div className="mb-3">
                <ErrorMessage message={studioError} />
              </div>
            )}

            {/* Liste des artefacts enregistrés dans cette conversation */}
            <div className="eyebrow mb-2">Supports enregistrés</div>
            {artifacts.length === 0 ? (
              <p className="text-subtle-skillup mb-0">
                Choisis un format ci-dessus pour générer un support pédagogique à partir de ton
                cours.
              </p>
            ) : (
              <div className="studio-artifacts-list">
                {artifacts.map((art) => (
                  <div key={art.id} className="studio-artifact-row">
                    <button
                      type="button"
                      className="studio-artifact-open"
                      onClick={() => onSelectArtifact(art.id)}
                    >
                      <span className="studio-format-icon" aria-hidden="true">
                        <i className={`bi ${art.icon}`}></i>
                      </span>
                      <span className="min-w-0 flex-grow-1 text-start">
                        <span className="d-block small fw-bold text-truncate">{art.title}</span>
                        <span className="d-block text-subtle-skillup tabular-nums">
                          {art.formatLabel} · {art.createdAt}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className="assistant-history-action"
                      onClick={() => onExportArtifact(art)}
                      aria-label={`Exporter ${art.title}`}
                      title="Exporter .txt"
                    >
                      <i className="bi bi-download" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      className="assistant-history-delete"
                      onClick={() => onDeleteArtifact(art.id)}
                      aria-label={`Supprimer ${art.title}`}
                      title="Supprimer"
                    >
                      <i className="bi bi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  )
}

const LocalizedStudioPanel = withLocalization(StudioPanel)

export default LocalizedStudioPanel

