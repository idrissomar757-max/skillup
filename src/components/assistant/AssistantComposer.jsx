// Boîte d'envoi de l'Assistant : saisie, tags « / », fichier joint, dictée vocale et envoi
import { withLocalization } from '../../i18n/withLocalization.jsx'
import SkillUpLogo from '../SkillUpLogo.jsx'

function AssistantComposer({
  activeTag,
  attachment,
  composerNotice,
  fileInputRef,
  filteredTags,
  handleFileChange,
  handleKeyDown,
  handleQuestionChange,
  handleSelectTag,
  handleStopGeneration,
  handleSubmit,
  handleToggleVoice,
  isButtonDisabled,
  isListening,
  isLoading,
  question,
  safeTagIndex,
  setActiveTag,
  setAttachment,
  setHighlightedTagIndex,
  showTagMenu,
  textareaRef,
}) {
  return (
    <div className="assistant-composer-wrap">
      {/* Petite liste contextuelle des tags ouverte automatiquement quand l'utilisateur tape "/" */}
      {showTagMenu && (
        <div
          className="glass assistant-tag-menu"
          role="listbox"
          aria-label="Commandes disponibles"
        >
          <div className="assistant-tag-menu-header">
            <span className="eyebrow">Tags /</span>
            <span className="text-subtle-skillup">↑↓ · Entrée · Échap</span>
          </div>
          <div className="assistant-tag-menu-list">
            {filteredTags.map((command, idx) => {
              const isHighlighted = idx === safeTagIndex
              return (
                <button
                  key={command.tag}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  className={`assistant-tag-option ${isHighlighted ? 'is-highlighted' : ''}`}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    handleSelectTag(command)
                  }}
                  onMouseEnter={() => setHighlightedTagIndex(idx)}
                >
                  <span className="assistant-tag-option-icon" aria-hidden="true">
                    <i className={`bi ${command.icon}`}></i>
                  </span>
                  <span className="min-w-0 flex-grow-1 text-start">
                    <span className="d-block fw-bold small text-accent">{command.tag}</span>
                    <span className="d-block text-muted-skillup small text-truncate">
                      {command.description}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass assistant-composer">
        {/* Pilules actives : tag "/" sélectionné et/ou pièce jointe */}
        {(activeTag || attachment) && (
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            {activeTag && (
              <span className="assistant-tag-pill">
                <i className={`bi ${activeTag.icon}`} aria-hidden="true"></i>
                <span>{activeTag.tag}</span>
                <button
                  type="button"
                  className="assistant-attachment-remove"
                  onClick={() => setActiveTag(null)}
                  aria-label={`Retirer le tag ${activeTag.tag}`}
                >
                  <i className="bi bi-x" aria-hidden="true"></i>
                </button>
              </span>
            )}

            {attachment && (
              <span className="glass-inner assistant-attachment-pill">
                <i className="bi bi-file-earmark-text text-accent" aria-hidden="true"></i>
                <span className="text-truncate" style={{ maxWidth: '220px' }}>
                  {attachment.name}
                </span>
                <span className="text-subtle-skillup tabular-nums">({attachment.sizeKb} Ko)</span>
                <button
                  type="button"
                  className="assistant-attachment-remove"
                  onClick={() => setAttachment(null)}
                  aria-label="Retirer le fichier joint"
                >
                  <i className="bi bi-x" aria-hidden="true"></i>
                </button>
              </span>
            )}
          </div>
        )}

        {/* Message d'information éventuel (fichier invalide ou micro indisponible) */}
        {composerNotice && (
          <div className="skillup-field-error mb-2 mt-0" role="alert">
            <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
            <span>{composerNotice}</span>
          </div>
        )}

        {/* Transparence : les questions quittent l'appareil */}
        <p className="text-subtle-skillup small mb-2">
          Tes questions et fichiers joints sont envoyés à Google Gemini pour générer les réponses.
        </p>

        <label htmlFor="ai-question" className="visually-hidden">
          Ta question
        </label>

        <div className="assistant-input-row">
          <SkillUpLogo size={22} className="mt-1" />
          <textarea
            ref={textareaRef}
            id="ai-question"
            className="assistant-textarea"
            rows="2"
            placeholder="Pose ta question ou tape / pour choisir un tag…"
            value={question}
            onChange={(e) => handleQuestionChange(e.target.value)}
            onKeyDown={handleKeyDown}
          ></textarea>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          className="visually-hidden"
          accept=".txt,.md,.js,.jsx,.ts,.tsx,.html,.css,.json,.py,.sql,.java,.c,.cpp,.csv,.xml"
          onChange={handleFileChange}
          aria-label="Importer un fichier texte ou code"
        />

        <div className="assistant-composer-bar">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              className="composer-tool-btn"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Joindre un fichier texte ou code"
              title="Joindre un fichier texte ou code (max 50 Ko)"
            >
              <i className="bi bi-paperclip" aria-hidden="true"></i>
              <span className="d-none d-sm-inline">Fichier</span>
            </button>

            <button
              type="button"
              className={`composer-tool-btn ${isListening ? 'is-listening' : ''}`}
              onClick={handleToggleVoice}
              aria-label={
                isListening ? 'Arrêter la dictée vocale' : 'Démarrer la dictée vocale'
              }
              aria-pressed={isListening}
              title="Dictée vocale (français)"
            >
              <i
                className={`bi ${isListening ? 'bi-mic-fill' : 'bi-mic'}`}
                aria-hidden="true"
              ></i>
              <span className="d-none d-sm-inline">
                {isListening ? 'Écoute…' : 'Vocal'}
              </span>
            </button>
          </div>

          {isLoading ? (
            <button
              type="button"
              className="assistant-stop-btn"
              onClick={handleStopGeneration}
              aria-label="Arrêter la génération en cours"
            >
              <i className="bi bi-stop-fill" aria-hidden="true"></i>
              <span>Arrêter</span>
            </button>
          ) : (
            <button
              type="submit"
              className="btn-skillup assistant-send-btn"
              disabled={isButtonDisabled}
            >
              <span>Poser la question</span>
              <i className="bi bi-arrow-up" aria-hidden="true"></i>
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

const LocalizedAssistantComposer = withLocalization(AssistantComposer)

export default LocalizedAssistantComposer
