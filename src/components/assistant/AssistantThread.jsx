// Fil de conversation de l'Assistant : accueil, messages, visuels générés et indicateur de chargement
import { withLocalization } from '../../i18n/withLocalization.jsx'
import ErrorMessage from '../ErrorMessage.jsx'
import SkillUpLogo from '../SkillUpLogo.jsx'
import AssistantThinkingLoader from './AssistantThinkingLoader.jsx'
import { downloadSvgAsPng, downloadSvgFile, svgToDataUrl } from '../../utils/mediaExport.js'

function AssistantThread({
  activeMessages,
  copiedMessageId,
  handleCopyAnswer,
  isLoading,
  loadingLabel,
  messagesEndRef,
  setActiveArtifactId,
  setComposerNotice,
  setIsStudioOpen,
  showWelcomeStage,
  threadRef,
}) {
  return (
    <section
      ref={threadRef}
      className={`assistant-thread ${showWelcomeStage ? 'is-welcome' : ''}`}
      aria-label="Conversation avec l'assistant"
    >
      {showWelcomeStage ? (
        <div className="assistant-welcome">
          {/* Logo officiel SkillUp lumineux au centre de l'écran d'accueil */}
          <div className="assistant-ember-emblem" aria-hidden="true">
            <div className="assistant-ember-aura"></div>
            <SkillUpLogo size={72} className="position-relative" />
          </div>

          <h1 className="assistant-welcome-title">Assistant pédagogique</h1>
          <p className="assistant-welcome-subtitle">
            Comment puis-je t&apos;aider dans tes cours aujourd&apos;hui ?
          </p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {activeMessages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="chat-row is-user">
                  <div className="chat-bubble-user">
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span className="chat-bubble-meta">Vous</span>
                      {msg.tag && <span className="chat-tag-badge">{msg.tag}</span>}
                    </div>
                    {msg.attachmentName && (
                      <div className="chat-attachment-tag mb-2">
                        <i className="bi bi-paperclip" aria-hidden="true"></i>
                      <span className="text-truncate" translate="no">{msg.attachmentName}</span>
                      </div>
                    )}
                    <div className="chat-bubble-text" translate="no" dir="auto">{msg.text}</div>
                  </div>
                </div>
              )
            }

            if (msg.role === 'error') {
              return (
                <div key={msg.id} className="chat-row is-assistant">
                  <div className="chat-bubble-error">
                    <ErrorMessage message={msg.text} />
                  </div>
                </div>
              )
            }

            const isCopied = copiedMessageId === msg.id

            return (
              <div key={msg.id} className="chat-row is-assistant">
                <article className="glass ai-answer chat-bubble-assistant">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <SkillUpLogo size={34} />
                      <span className="fw-bold">Assistant SkillUp</span>
                    </div>
                    <span className="text-subtle-skillup">
                      Générée par l&apos;IA · vérifie les points importants
                    </span>
                  </div>

                  {msg.imageSvg && (
                    <div className="chat-image-frame mb-3">
                      <img
                        src={svgToDataUrl(msg.imageSvg)}
                        alt={msg.imageTitle || 'Visuel pédagogique SkillUp'}
                        translate="no"
                        className="studio-image-preview"
                      />
                    </div>
                  )}

                  <div translate="no" dir="auto">{msg.text}</div>

                  {(msg.imageSvg || msg.mediaKind === 'video') && (
                    <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
                      {msg.imageSvg && (
                        <>
                          <button
                            type="button"
                            className="btn-skillup btn-sm"
                            onClick={() => {
                              downloadSvgAsPng(msg.imageSvg, msg.imageTitle || 'visuel').catch(
                                () => {
                                  setComposerNotice(
                                    "Impossible d'exporter le PNG. Essaie l'export .svg.",
                                  )
                                },
                              )
                            }}
                          >
                            <i className="bi bi-download me-1" aria-hidden="true"></i>
                            PNG
                          </button>
                          <button
                            type="button"
                            className="btn-glass btn-sm"
                            onClick={() =>
                              downloadSvgFile(msg.imageSvg, msg.imageTitle || 'visuel')
                            }
                          >
                            <i className="bi bi-filetype-svg me-1" aria-hidden="true"></i>
                            SVG
                          </button>
                        </>
                      )}
                      {msg.artifactId && (
                        <button
                          type="button"
                          className="btn-glass btn-sm"
                          onClick={() => {
                            setIsStudioOpen(true)
                            setActiveArtifactId(msg.artifactId)
                          }}
                        >
                          <i
                            className={`bi ${
                              msg.mediaKind === 'video' ? 'bi-play-btn' : 'bi-grid-1x2'
                            } me-1 text-accent`}
                            aria-hidden="true"
                          ></i>
                          {msg.mediaKind === 'video'
                            ? 'Ouvrir la vidéo dans le Studio'
                            : 'Ouvrir dans le Studio'}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="chat-answer-actions">
                    <button
                      type="button"
                      className={`chat-copy-btn ${isCopied ? 'is-copied' : ''}`}
                      onClick={() => handleCopyAnswer(msg)}
                      aria-label={
                        isCopied
                          ? 'Réponse copiée dans le presse-papiers'
                          : 'Copier la réponse'
                      }
                      title={isCopied ? 'Copié' : 'Copier'}
                    >
                      <i
                        className={`bi ${isCopied ? 'bi-check2' : 'bi-copy'}`}
                        aria-hidden="true"
                      ></i>
                    </button>
                  </div>
                </article>
              </div>
            )
          })}

          {/* Animation vectorielle sans fond (logo SkillUp animé + texte shimmer + barre lumineuse) */}
          {isLoading && (
            <div className="chat-row is-assistant">
              <AssistantThinkingLoader label={loadingLabel} />
            </div>
          )}
        </div>
      )}
      <div ref={messagesEndRef} />
    </section>
  )
}

const LocalizedAssistantThread = withLocalization(AssistantThread)

export default LocalizedAssistantThread
