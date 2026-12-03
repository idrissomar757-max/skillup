// Validation des données de l'Assistant relues depuis le localStorage
// (conversations, dossiers d'étude, outils activés), sur le modèle de sanitizeFavoris / sanitizeTaches.
// Une donnée corrompue ou modifiée à la main est ignorée au lieu de faire planter la page.
import { ASSISTANT_TOOLS } from './constants.js'
import { sanitizeSvgMarkup } from './mediaExport.js'

const MESSAGE_ROLES = new Set(['user', 'assistant', 'error'])
const KNOWN_TOOL_IDS = new Set(ASSISTANT_TOOLS.map((tool) => tool.id))

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== ''
}

function cleanString(value, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

// Un message doit avoir un identifiant, un rôle connu et un texte
function sanitizeMessage(raw) {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  if (!isNonEmptyString(raw.id) || !MESSAGE_ROLES.has(raw.role) || typeof raw.text !== 'string') {
    return null
  }
  const message = { ...raw }
  // Le visuel SVG est nettoyé à nouveau : il a pu être modifié dans le localStorage
  if ('imageSvg' in message) {
    message.imageSvg = sanitizeSvgMarkup(message.imageSvg)
  }
  return message
}

// Un artefact du Studio doit avoir un identifiant, un format et un titre
function sanitizeArtifact(raw) {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.formatId) || typeof raw.title !== 'string') {
    return null
  }
  return raw
}

// Nettoie et dédoublonne la liste des conversations (idempotent)
export function sanitizeConversations(raw) {
  if (!Array.isArray(raw)) {
    return []
  }
  const seenIds = new Set()
  const sanitized = []

  for (const item of raw) {
    if (!item || typeof item !== 'object' || !isNonEmptyString(item.id) || seenIds.has(item.id)) {
      continue
    }
    seenIds.add(item.id)

    const messages = Array.isArray(item.messages)
      ? item.messages.map(sanitizeMessage).filter(Boolean)
      : []
    const artifacts = Array.isArray(item.artifacts)
      ? item.artifacts.map(sanitizeArtifact).filter(Boolean)
      : []

    sanitized.push({
      ...item,
      title: isNonEmptyString(item.title) ? item.title : 'Conversation',
      projectId: isNonEmptyString(item.projectId) ? item.projectId : null,
      updatedAt: cleanString(item.updatedAt),
      messages,
      artifacts,
    })
  }

  return sanitized
}

// Nettoie la liste des dossiers d'étude : { id, name } non vides et uniques
export function sanitizeProjects(raw) {
  if (!Array.isArray(raw)) {
    return []
  }
  const seenIds = new Set()
  return raw
    .filter(
      (project) =>
        project &&
        typeof project === 'object' &&
        isNonEmptyString(project.id) &&
        isNonEmptyString(project.name),
    )
    .filter((project) => {
      if (seenIds.has(project.id)) {
        return false
      }
      seenIds.add(project.id)
      return true
    })
    .map((project) => ({ id: project.id, name: project.name.trim() }))
}

// Ne garde que les identifiants d'outils qui existent dans ASSISTANT_TOOLS, sans doublon
export function sanitizeEnabledTools(raw) {
  if (!Array.isArray(raw)) {
    return []
  }
  return [...new Set(raw.filter((id) => KNOWN_TOOL_IDS.has(id)))]
}
