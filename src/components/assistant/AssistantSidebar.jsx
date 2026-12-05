import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useState } from 'react'
import { EMPTY_LIST, ASSISTANT_TAGS, ASSISTANT_TOOLS } from '../../utils/constants.js'
import SkillUpLogo from '../SkillUpLogo.jsx'

// Barre latérale autonome de l'Assistant IA (Projets, Outils IA, Aide-mémoire tags, Historique complet)
function AssistantSidebar({
  isOpen,
  onClose,
  projects,
  selectedProjectId,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  enabledTools = EMPTY_LIST,
  onToggleTool,
  onActivateTag,
  conversations,
  activeConversationId,
  onNewConversation,
  onSelectConversation,
  onDeleteConversation,
  onTogglePinConversation,
  onRenameConversation,
  onExportConversation,
}) {
  const [isAddingProject, setIsAddingProject] = useState(false)
  const [projectName, setProjectName] = useState('')
  const [projectError, setProjectError] = useState('')
  const [isToolsOpen, setIsToolsOpen] = useState(false)
  const [isTagsOpen, setIsTagsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')

  function handleProjectSubmit(e) {
    e.preventDefault()
    const trimmed = projectName.trim()
    if (!trimmed) {
      setProjectError('Saisis un nom de projet.')
      return
    }
    onCreateProject(trimmed)
    setProjectName('')
    setProjectError('')
    setIsAddingProject(false)
  }

  function startRename(conv) {
    setEditingId(conv.id)
    setEditingTitle(conv.title)
  }

  function confirmRename(id) {
    const trimmed = editingTitle.trim()
    if (trimmed) {
      onRenameConversation(id, trimmed)
    }
    setEditingId(null)
    setEditingTitle('')
  }

  function cancelRename() {
    setEditingId(null)
    setEditingTitle('')
  }

  // Filtrage par projet puis recherche texte (titre ou contenu des messages)
  const projectScoped = selectedProjectId
    ? conversations.filter((conv) => conv.projectId === selectedProjectId)
    : conversations

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredConversations = normalizedQuery
    ? projectScoped.filter((conv) => {
        const titleMatch = conv.title.toLowerCase().includes(normalizedQuery)
        const msgMatch = (conv.messages || []).some(
          (m) => typeof m.text === 'string' && m.text.toLowerCase().includes(normalizedQuery),
        )
        return titleMatch || msgMatch
      })
    : projectScoped

  // Conversations épinglées placées en tête de manière immuable
  const orderedConversations = [
    ...filteredConversations.filter((conv) => Boolean(conv.pinned)),
    ...filteredConversations.filter((conv) => !conv.pinned),
  ]

  function getProjectName(projectId) {
    if (!projectId) {
      return ''
    }
    return projects.find((p) => p.id === projectId)?.name || ''
  }

  return (
    <aside
      id="assistant-sidebar"
      aria-label="Projets, outils IA et historique des conversations"
      className={`glass assistant-sidebar ${isOpen ? 'is-open' : ''}`}
    >
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <SkillUpLogo size={34} />
          <span className="fw-bold text-truncate">Assistant IA</span>
        </div>

        <button
          type="button"
          className="assistant-icon-btn d-lg-none"
          onClick={onClose}
          aria-label="Fermer le panneau latéral"
        >
          <i className="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </div>

      <button
        type="button"
        className="btn-skillup w-100 mb-3"
        onClick={onNewConversation}
      >
        <i className="bi bi-plus-lg" aria-hidden="true"></i>
        <span>Nouvelle conversation</span>
      </button>

      {/* Corps défilant sans scrollbar visible : garde l'historique accessible même si tous les blocs sont ouverts */}
      <div className="assistant-sidebar-scroll">
        {/* Section Dossiers / Projets d'étude */}
        <div className="assistant-sidebar-block mb-3">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <span className="eyebrow">Projets</span>
          <button
            type="button"
            className="assistant-mini-btn"
            onClick={() => {
              setIsAddingProject((prev) => !prev)
              setProjectError('')
            }}
            aria-label={isAddingProject ? 'Annuler la création de projet' : 'Créer un projet'}
            title="Nouveau projet"
          >
            <i className={`bi ${isAddingProject ? 'bi-x' : 'bi-folder-plus'}`} aria-hidden="true"></i>
          </button>
        </div>

        {isAddingProject && (
          <form onSubmit={handleProjectSubmit} className="assistant-project-form mb-2" noValidate>
            <label htmlFor="assistant-project-input" className="visually-hidden">
              Nom du projet
            </label>
            <div className="d-flex gap-1">
              <input
                id="assistant-project-input"
                type="text"
                className="assistant-project-input"
                placeholder="Ex. Révision React…"
                value={projectName}
                onChange={(e) => {
                  setProjectName(e.target.value)
                  if (projectError) {
                    setProjectError('')
                  }
                }}
              />
              <button
                type="submit"
                className="assistant-mini-submit"
                aria-label="Valider le projet"
              >
                <i className="bi bi-check2" aria-hidden="true"></i>
              </button>
            </div>
            {projectError && (
              <div className="skillup-field-error mt-1" role="alert">
                <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                <span>{projectError}</span>
              </div>
            )}
          </form>
        )}

        <div className="assistant-project-list">
          <button
            type="button"
            className={`assistant-project-btn ${selectedProjectId === null ? 'is-active' : ''}`}
            onClick={() => onSelectProject(null)}
          >
            <i className="bi bi-collection" aria-hidden="true"></i>
            <span className="text-truncate">Toutes les discussions</span>
          </button>

          {projects.map((project) => {
            const isSelected = selectedProjectId === project.id
            return (
              <div
                key={project.id}
                className={`assistant-project-item ${isSelected ? 'is-active' : ''}`}
              >
                <button
                  type="button"
                  className="assistant-project-select"
                  onClick={() => onSelectProject(project.id)}
                  aria-current={isSelected ? 'true' : undefined}
                >
                  <i
                    className={`bi ${isSelected ? 'bi-folder2-open' : 'bi-folder2'} flex-shrink-0`}
                    aria-hidden="true"
                  ></i>
                  <span className="text-truncate">{project.name}</span>
                </button>
                <button
                  type="button"
                  className="assistant-history-delete"
                  onClick={() => onDeleteProject(project.id)}
                  aria-label={`Supprimer le projet ${project.name}`}
                  title="Supprimer le projet"
                >
                  <i className="bi bi-trash" aria-hidden="true"></i>
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Section Outils / Modes IA activables */}
      <div className="assistant-sidebar-block mb-3">
        <button
          type="button"
          className="assistant-collapse-header"
          onClick={() => setIsToolsOpen((prev) => !prev)}
          aria-expanded={isToolsOpen}
        >
          <span className="d-flex align-items-center gap-2">
            <span className="eyebrow">Outils IA</span>
            {enabledTools.length > 0 && (
              <span className="assistant-active-dot" aria-hidden="true"></span>
            )}
          </span>
          <i
            className={`bi ${isToolsOpen ? 'bi-chevron-up' : 'bi-chevron-down'} text-subtle-skillup`}
            aria-hidden="true"
          ></i>
        </button>

        {isToolsOpen && (
          <div className="assistant-tools-list mt-2">
            {ASSISTANT_TOOLS.map((tool) => {
              const isEnabled = enabledTools.includes(tool.id)
              return (
                <button
                  key={tool.id}
                  type="button"
                  className={`assistant-tool-toggle ${isEnabled ? 'is-active' : ''}`}
                  onClick={() => onToggleTool(tool.id)}
                  aria-pressed={isEnabled}
                  title={tool.description}
                >
                  <i className={`bi ${tool.icon} flex-shrink-0`} aria-hidden="true"></i>
                  <span className="min-w-0 flex-grow-1 text-start">
                    <span className="d-block small fw-semibold text-truncate">{tool.label}</span>
                  </span>
                  <span className={`assistant-switch ${isEnabled ? 'is-on' : ''}`} aria-hidden="true">
                    <span className="assistant-switch-thumb"></span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Aide-mémoire repliable des tags "/" */}
      <div className="assistant-sidebar-block mb-3">
        <button
          type="button"
          className="assistant-collapse-header"
          onClick={() => setIsTagsOpen((prev) => !prev)}
          aria-expanded={isTagsOpen}
        >
          <span className="eyebrow">Aide-mémoire /</span>
          <i
            className={`bi ${isTagsOpen ? 'bi-chevron-up' : 'bi-chevron-down'} text-subtle-skillup`}
            aria-hidden="true"
          ></i>
        </button>

        {isTagsOpen && (
          <div className="assistant-tags-ref mt-2">
            {ASSISTANT_TAGS.map((command) => (
              <button
                key={command.tag}
                type="button"
                className="assistant-tag-ref-btn"
                onClick={() => {
                  onActivateTag(command)
                  onClose()
                }}
                title={command.description}
              >
                <i className={`bi ${command.icon}`} aria-hidden="true"></i>
                <span>{command.tag}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Historique des conversations avec recherche, épinglage, renommage et export .txt */}
      <div className="assistant-history-section">
        <div className="eyebrow mb-2">Historique</div>

        {conversations.length > 0 && (
          <div className="assistant-search-wrap mb-2">
            <label htmlFor="assistant-history-search" className="visually-hidden">
              Rechercher dans les conversations
            </label>
            <i className="bi bi-search text-subtle-skillup" aria-hidden="true"></i>
            <input
              id="assistant-history-search"
              type="text"
              className="assistant-search-input"
              placeholder="Rechercher…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="assistant-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Effacer la recherche"
              >
                <i className="bi bi-x" aria-hidden="true"></i>
              </button>
            )}
          </div>
        )}

        {orderedConversations.length === 0 ? (
          <p className="text-subtle-skillup mb-0">
            {normalizedQuery
              ? 'Aucune discussion trouvée.'
              : selectedProjectId
                ? 'Aucune discussion dans ce projet.'
                : 'Tes conversations apparaîtront ici automatiquement.'}
          </p>
        ) : (
          <div className="assistant-history-list">
            {orderedConversations.map((conv) => {
              const isActive = conv.id === activeConversationId
              const isEditing = editingId === conv.id
              const projLabel = !selectedProjectId ? getProjectName(conv.projectId) : ''

              if (isEditing) {
                return (
                  <form
                    key={conv.id}
                    className="assistant-history-item is-active p-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      confirmRename(conv.id)
                    }}
                  >
                    <label htmlFor={`rename-${conv.id}`} className="visually-hidden">
                      Renommer la conversation
                    </label>
                    <input
                      id={`rename-${conv.id}`}
                      type="text"
                      className="assistant-project-input"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          cancelRename()
                        }
                      }}
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="assistant-mini-submit"
                      aria-label="Enregistrer le nouveau titre"
                    >
                      <i className="bi bi-check2" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      className="assistant-mini-btn"
                      onClick={cancelRename}
                      aria-label="Annuler le renommage"
                    >
                      <i className="bi bi-x" aria-hidden="true"></i>
                    </button>
                  </form>
                )
              }

              return (
                <div
                  key={conv.id}
                  className={`assistant-history-item ${isActive ? 'is-active' : ''}`}
                >
                  <button
                    type="button"
                    className="assistant-history-select"
                    onClick={() => onSelectConversation(conv.id)}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <i
                      className={`bi ${
                        conv.pinned ? 'bi-pin-angle-fill text-accent' : 'bi-chat-left-text'
                      } flex-shrink-0`}
                      aria-hidden="true"
                    ></i>
                    <span className="min-w-0 flex-grow-1 text-start">
                      <span className="d-block text-truncate fw-semibold small">
                        {conv.title}
                      </span>
                      <span className="d-flex align-items-center gap-1 text-subtle-skillup tabular-nums">
                        <span>{conv.updatedAt}</span>
                        {projLabel && (
                          <span className="assistant-history-proj text-truncate">
                            · {projLabel}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>

                  <div className="assistant-history-actions">
                    <button
                      type="button"
                      className={`assistant-history-action ${conv.pinned ? 'is-pinned' : ''}`}
                      onClick={() => onTogglePinConversation(conv.id)}
                      aria-label={
                        conv.pinned
                          ? `Désépingler ${conv.title}`
                          : `Épingler ${conv.title}`
                      }
                      title={conv.pinned ? 'Désépingler' : 'Épingler'}
                    >
                      <i
                        className={`bi ${conv.pinned ? 'bi-pin-angle-fill' : 'bi-pin-angle'}`}
                        aria-hidden="true"
                      ></i>
                    </button>
                    <button
                      type="button"
                      className="assistant-history-action"
                      onClick={() => startRename(conv)}
                      aria-label={`Renommer ${conv.title}`}
                      title="Renommer"
                    >
                      <i className="bi bi-pencil" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      className="assistant-history-action"
                      onClick={() => onExportConversation(conv)}
                      aria-label={`Exporter ${conv.title} en fichier texte`}
                      title="Exporter en .txt"
                    >
                      <i className="bi bi-download" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      className="assistant-history-delete"
                      onClick={() => onDeleteConversation(conv.id)}
                      aria-label={`Supprimer la conversation ${conv.title}`}
                      title="Supprimer"
                    >
                      <i className="bi bi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      </div>

      {/* Pied de barre latérale : identité étudiante SkillUp */}
      <div className="glass-inner assistant-account-card mt-3">
        <span className="assistant-account-avatar" aria-hidden="true">
          <i className="bi bi-mortarboard-fill"></i>
        </span>
        <div className="min-w-0">
          <div className="small fw-bold text-truncate">Espace étudiant</div>
          <div className="text-subtle-skillup text-truncate">SkillUp · IIT GLSI3</div>
        </div>
      </div>
    </aside>
  )
}

const LocalizedAssistantSidebar = withLocalization(AssistantSidebar)

export default LocalizedAssistantSidebar

