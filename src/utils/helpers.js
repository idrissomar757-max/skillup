import { COVERS_BASE_URL, DOMAINS, TASK_STATUS } from './constants.js'

// Vérifie qu'une chaîne est une date ISO valide "YYYY-MM-DD" réellement existante au calendrier
// (bloque par exemple "2026-11-", "2026-02-31" ou des types non-string).
export function parseIsoDateParts(dateString) {
  if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return null
  }
  const [annee, mois, jour] = dateString.split('-').map(Number)
  if (annee < 1000) {
    return null
  }
  const dateObj = new Date(annee, mois - 1, jour)
  if (
    dateObj.getFullYear() !== annee ||
    dateObj.getMonth() !== mois - 1 ||
    dateObj.getDate() !== jour
  ) {
    return null
  }
  return {
    annee: String(annee).padStart(4, '0'),
    mois: String(mois).padStart(2, '0'),
    jour: String(jour).padStart(2, '0'),
    dateObj,
  }
}

// Booléen indiquant si la chaîne est une date ISO "YYYY-MM-DD" calendairement valide
export function isValidIsoDate(dateString) {
  return Boolean(parseIsoDateParts(dateString))
}

// Règle 8.1.4 : détermine la catégorie affichée sur une carte.
// 1. un domaine est choisi dans le filtre -> son libellé
// 2. sinon le premier sujet qui correspond (sans tenir compte de la casse)
//    à une valeur de la liste des domaines -> son libellé
// 3. sinon -> "Général"
export function getCategoryLabel(subjects, selectedSubject) {
  const cleanSelected = typeof selectedSubject === 'string' ? selectedSubject.trim() : ''
  // Cas 1 : domaine choisi dans le filtre
  if (cleanSelected) {
    const domaineChoisi = DOMAINS.find(
      (domain) => domain.value !== '' && domain.value.toLowerCase() === cleanSelected.toLowerCase(),
    )
    if (domaineChoisi) {
      return domaineChoisi.label
    }
  }

  // Cas 2 : on cherche un sujet connu parmi ceux de l'ouvrage
  if (Array.isArray(subjects)) {
    for (const subject of subjects) {
      if (typeof subject !== 'string' && typeof subject !== 'number') {
        continue
      }
      const sujetMinuscule = String(subject).trim().toLowerCase()
      if (!sujetMinuscule) {
        continue
      }
      const domaineTrouve = DOMAINS.find(
        (domain) => domain.value !== '' && domain.value.toLowerCase() === sujetMinuscule,
      )
      if (domaineTrouve) {
        return domaineTrouve.label
      }
    }
  }

  // Cas 3 : aucun domaine reconnu
  return 'Général'
}

// Normalise un identifiant d'ouvrage Open Library (retire /works/ et .json,
// rejette les caractères de chemin, requête, ancre ou espace, et met en majuscules OL...W).
export function normalizeWorkId(rawId) {
  if (typeof rawId !== 'string' && !(typeof rawId === 'number' && Number.isFinite(rawId))) {
    return ''
  }
  const cleaned = String(rawId)
    .trim()
    .replace(/^\/+works\//i, '')
    .replace(/\.json$/i, '')
    .trim()
  if (!cleaned || /[/?#\s]/.test(cleaned)) {
    return ''
  }
  return /^ol\d+w$/i.test(cleaned) ? cleaned.toUpperCase() : cleaned
}

const NOISY_RESOURCE_SUBJECT_PATTERNS = [
  /^[a-z]{1,3}\s*\d/i,
  /^\d{3}(?:\.\d+)?(?:\/\d+)?$/,
  /\bprotected\s+daisy\b/i,
  /\baccessible\s+book\b/i,
  /\bin\s+library\b/i,
  /\binternet\s+archive\b/i,
  /\boverdrive\b/i,
  /\blarge\s+type\s+books?\b/i,
  /\bstaff\s+picks\b/i,
  /\blending\s+library\b/i,
  /\bnon[\s-]?fiction\b/i,
  /\bfiction\b/i,
  /\bjuvenile\b/i,
  /\bbibliograph/i,
]

// Nettoie et dédoublonne une liste de sujets Open Library (exclut non-chaînes, vides, cotes LC et tags bruités)
export function sanitizeResourceSubjects(rawSubjects, maxItems = 8) {
  if (!Array.isArray(rawSubjects)) {
    return []
  }
  const safeMax = Number.isFinite(maxItems) ? Math.max(0, Math.trunc(maxItems)) : 8
  if (safeMax <= 0) {
    return []
  }
  const seenLower = new Set()
  const cleaned = []

  for (const raw of rawSubjects) {
    if (typeof raw !== 'string') {
      continue
    }
    const trimmed = raw.replace(/\s+/g, ' ').trim()
    if (
      !trimmed ||
      trimmed.length > 90 ||
      NOISY_RESOURCE_SUBJECT_PATTERNS.some((pattern) => pattern.test(trimmed))
    ) {
      continue
    }
    const lower = trimmed.toLowerCase()
    if (seenLower.has(lower)) {
      continue
    }
    seenLower.add(lower)
    cleaned[cleaned.length] = trimmed
    if (cleaned.length >= safeMax) {
      break
    }
  }

  return cleaned
}

// Section 7.1 : transforme un document Open Library en ressource normalisée.
export function normalizeResource(doc, selectedSubject) {
  if (!doc || typeof doc !== 'object') {
    return {
      id: '',
      title: 'Sans titre',
      author: 'Auteur inconnu',
      category: 'Général',
      year: null,
      coverId: null,
      subjects: [],
    }
  }
  const rawKey = typeof doc.key === 'string' ? doc.key.trim() : ''
  const workMatch = rawKey.match(/^\/works\/([^/\s?#]+)$/i)
  const cleanId = workMatch ? normalizeWorkId(workMatch[1]) : ''

  const rawTitle =
    typeof doc.title === 'string'
      ? doc.title.trim()
      : typeof doc.title === 'number' && Number.isFinite(doc.title)
        ? String(doc.title)
        : ''
  const firstAuthor = Array.isArray(doc.author_name)
    ? doc.author_name.find((a) => typeof a === 'string' && a.trim())?.trim() || ''
    : ''

  const rawCoverStr = typeof doc.cover_i === 'string' ? doc.cover_i.trim() : doc.cover_i
  const rawCover =
    rawCoverStr !== null &&
    rawCoverStr !== undefined &&
    rawCoverStr !== '' &&
    typeof rawCoverStr !== 'boolean'
      ? Number(rawCoverStr)
      : NaN

  const rawYear =
    typeof doc.first_publish_year === 'number' && Number.isFinite(doc.first_publish_year)
      ? Math.trunc(doc.first_publish_year)
      : 0

  return {
    // "/works/OL45883W" devient "OL45883W" ; toute clé non-/works/ est rejetée (id: '')
    id: cleanId,
    title: rawTitle || 'Sans titre',
    author: firstAuthor || 'Auteur inconnu',
    category: getCategoryLabel(doc.subject, selectedSubject),
    year: rawYear > 0 && rawYear <= 9999 ? rawYear : null,
    coverId: Number.isSafeInteger(rawCover) && rawCover > 0 ? rawCover : null,
    subjects: sanitizeResourceSubjects(doc.subject, 8),
  }
}

// Transforme "YYYY-MM-DD" valide en "JJ/MM/AAAA" sans décalage de fuseau horaire.
export function formatDate(dateString) {
  if (!dateString || typeof dateString !== 'string') {
    return ''
  }
  const parsed = parseIsoDateParts(dateString.trim())
  if (!parsed) {
    return ''
  }
  return `${parsed.jour}/${parsed.mois}/${parsed.annee}`
}

// Adresse de la couverture (size : "S", "M" ou "L"), ou null si coverId est absent ou invalide (ex. -1, 0.5, 1e30, NaN, "abc").
export function getCoverUrl(coverId, size = 'M') {
  if (coverId === null || coverId === undefined || coverId === '' || typeof coverId === 'boolean') {
    return null
  }
  const trimmed = typeof coverId === 'string' ? coverId.trim() : coverId
  if (trimmed === '') {
    return null
  }
  const intId = Number(trimmed)
  if (!Number.isSafeInteger(intId) || intId <= 0) {
    return null
  }
  const validSize = size === 'S' || size === 'M' || size === 'L' ? size : 'M'
  return `${COVERS_BASE_URL}/${intId}-${validSize}.jpg`
}

// Extrait une année plausible sur 4 chiffres depuis un nombre ou une chaîne libre (ex. "October 1996" -> 1996).
export function extractYear(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const intYear = Math.trunc(value)
    return intYear > 0 && intYear <= 9999 ? intYear : null
  }
  if (typeof value === 'string') {
    const match = value.match(/\b(\d{4})\b/)
    if (!match) {
      return null
    }
    const parsedYear = Number(match[1])
    return parsedYear > 0 && parsedYear <= 9999 ? parsedYear : null
  }
  return null
}

// Filtre défensif : ne conserve que les tâches objets non nulles.
function getValidTaskObjects(taches) {
  if (!Array.isArray(taches)) {
    return []
  }
  return taches.filter((t) => Boolean(t) && typeof t === 'object')
}

// Calcule la progression des tâches de révision (total, terminées, pourcentage arrondi).
// Réutilisé dans le Module 3 (Révisions) et le Module 5 (Accueil).
export function getProgress(taches = []) {
  const validTasks = getValidTaskObjects(taches)
  const terminees = validTasks.filter((t) => t.status === TASK_STATUS.TERMINEE).length
  const enCours = validTasks.filter((t) => t.status === TASK_STATUS.EN_COURS).length
  const total = terminees + enCours
  const pourcentage = total === 0 ? 0 : Math.round((terminees / total) * 100)
  return { terminees, total, pourcentage }
}

// Date du jour formatée en français (section 9.6 Accueil).
export function formatTodayFrench(referenceDate = new Date()) {
  const safeDate =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate
      : new Date()
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(safeDate)
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

// Calcule le nombre de jours entre aujourd'hui (minuit local) et une date ISO "YYYY-MM-DD" valide.
export function getDaysUntil(dateString, referenceDate = new Date()) {
  if (!dateString || typeof dateString !== 'string') {
    return null
  }
  const parsed = parseIsoDateParts(dateString.trim())
  if (!parsed) {
    return null
  }
  const safeRef =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate
      : new Date()
  const aujourdhui = new Date(
    safeRef.getFullYear(),
    safeRef.getMonth(),
    safeRef.getDate(),
  )
  return Math.round((parsed.dateObj - aujourdhui) / 86400000)
}

// Libellé relatif lisible à partir d'un écart en jours (section 9.6).
export function formatRelativeDays(days) {
  if (days === null || days === undefined || typeof days === 'boolean' || !Number.isFinite(days)) {
    return ''
  }
  if (days < -1) {
    return `En retard de ${Math.abs(days)} jours`
  }
  if (days === -1) {
    return 'En retard de 1 jour'
  }
  if (days === 0) {
    return "Aujourd'hui"
  }
  if (days === 1) {
    return 'Dans 1 jour'
  }
  return `Dans ${days} jours`
}

// Trie immuablement un tableau de tâches par échéance ISO valide croissante.
// Les tâches sans date valide sont placées en fin de liste (ordre stable préservé en cas d'égalité).
export function sortTasksByDueDate(taches = []) {
  if (!Array.isArray(taches)) {
    return []
  }
  return taches.toSorted((a, b) => {
    const rawA = typeof a?.dueDate === 'string' ? a.dueDate.trim() : ''
    const rawB = typeof b?.dueDate === 'string' ? b.dueDate.trim() : ''
    const dateA = parseIsoDateParts(rawA) ? rawA : null
    const dateB = parseIsoDateParts(rawB) ? rawB : null
    if (dateA && dateB) {
      return dateA.localeCompare(dateB)
    }
    if (dateA) {
      return -1
    }
    if (dateB) {
      return 1
    }
    return 0
  })
}

// Vérifie si une tâche correspond à un horizon d'échéance (partagé entre Home et Revisions).
export function matchesTaskHorizon(task, horizon, referenceDate = new Date()) {
  if (!horizon) {
    return true
  }
  const days = getDaysUntil(task?.dueDate, referenceDate)
  if (horizon === 'en_retard') {
    return days !== null && days < 0
  }
  if (horizon === 'cette_semaine') {
    return days !== null && days >= 0 && days <= 7
  }
  if (horizon === 'plus_tard') {
    return days === null || days > 7
  }
  return true
}

// Retourne les N prochaines tâches "en_cours" triées par échéance croissante, sans muter l'état.
// Les tâches dont la date est absente ou invalide sont reléguées en fin de liste.
export function getUpcomingTasks(taches = [], limit = 3) {
  const safeLimit = Number.isFinite(limit) ? Math.trunc(limit) : 0
  if (!Array.isArray(taches) || safeLimit <= 0) {
    return []
  }
  return sortTasksByDueDate(
    getValidTaskObjects(taches).filter((t) => t.status === TASK_STATUS.EN_COURS),
  ).slice(0, safeLimit)
}

// Calcule la répartition des tâches par statut et par horizon d'échéance (section 9.6).
export function getDueDateBreakdown(taches = [], referenceDate = new Date()) {
  const validTasks = getValidTaskObjects(taches)
  const enCours = validTasks.filter((t) => t.status === TASK_STATUS.EN_COURS)
  const terminees = validTasks.filter((t) => t.status === TASK_STATUS.TERMINEE)
  let enRetard = 0
  let cetteSemaine = 0
  let plusTard = 0

  for (const tache of enCours) {
    const days = getDaysUntil(tache.dueDate, referenceDate)
    if (days === null) {
      plusTard += 1
    } else if (days < 0) {
      enRetard += 1
    } else if (days <= 7) {
      cetteSemaine += 1
    } else {
      plusTard += 1
    }
  }

  return {
    enCours: enCours.length,
    terminees: terminees.length,
    enRetard,
    cetteSemaine,
    plusTard,
  }
}

// Retourne les N derniers favoris ajoutés (du plus récent au plus ancien), sans muter l'état.
export function getRecentFavorites(favoris = [], limit = 3) {
  const safeLimit = Number.isFinite(limit) ? Math.trunc(limit) : 0
  if (!Array.isArray(favoris) || safeLimit <= 0) {
    return []
  }
  const validFavorites = favoris.filter(
    (f) => Boolean(f) && typeof f === 'object' && typeof f.id === 'string' && f.id.trim() !== '',
  )
  return validFavorites.slice(-safeLimit).toReversed()
}

// Nettoie et dédoublonne un tableau de favoris issu du localStorage (idempotent).
export function sanitizeFavoris(raw) {
  if (!Array.isArray(raw)) {
    return []
  }
  const seenIds = new Set()
  const sanitized = []

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue
    }
    const cleanId = normalizeWorkId(item.id)
    const dedupKey = cleanId.toLowerCase()
    if (!cleanId || seenIds.has(dedupKey)) {
      continue
    }
    seenIds.add(dedupKey)
    const rawCoverStr = typeof item.coverId === 'string' ? item.coverId.trim() : item.coverId
    const intCover =
      typeof rawCoverStr === 'boolean' ||
      rawCoverStr === '' ||
      rawCoverStr === null ||
      rawCoverStr === undefined
        ? NaN
        : Number(rawCoverStr)

    const rawYearStr = typeof item.year === 'string' ? item.year.trim() : item.year
    const rawYear =
      typeof rawYearStr === 'boolean' ||
      rawYearStr === '' ||
      rawYearStr === null ||
      rawYearStr === undefined
        ? NaN
        : Number(rawYearStr)

    const intYear = Number.isFinite(rawYear) ? Math.trunc(rawYear) : 0
    const rawTitle =
      typeof item.title === 'string'
        ? item.title.trim()
        : typeof item.title === 'number' && Number.isFinite(item.title)
          ? String(item.title)
          : ''

    const cleanSubjects = sanitizeResourceSubjects(item.subjects, 8)

    sanitized[sanitized.length] = {
      id: cleanId,
      title: rawTitle || 'Sans titre',
      author:
        typeof item.author === 'string' && item.author.trim()
          ? item.author.trim()
          : 'Auteur inconnu',
      category:
        typeof item.category === 'string' && item.category.trim()
          ? item.category.trim()
          : 'Général',
      year: intYear > 0 && intYear <= 9999 ? intYear : null,
      coverId: Number.isSafeInteger(intCover) && intCover > 0 ? intCover : null,
      subjects: cleanSubjects,
    }
  }

  return sanitized
}

// Nettoie et dédoublonne un tableau de tâches issu du localStorage (idempotent).
export function sanitizeTaches(raw) {
  if (!Array.isArray(raw)) {
    return []
  }
  const seenIds = new Set()
  const sanitized = []

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue
    }
    const cleanId =
      typeof item.id === 'string' || (typeof item.id === 'number' && Number.isFinite(item.id))
        ? String(item.id).trim()
        : ''
    const cleanTitle = typeof item.title === 'string' ? item.title.trim() : ''
    if (!cleanId || !cleanTitle || seenIds.has(cleanId)) {
      continue
    }
    seenIds.add(cleanId)
    const rawDate = typeof item.dueDate === 'string' ? item.dueDate.trim() : ''
    const validDate = parseIsoDateParts(rawDate) ? rawDate : ''
    const validStatus =
      item.status === TASK_STATUS.TERMINEE ? TASK_STATUS.TERMINEE : TASK_STATUS.EN_COURS

    sanitized[sanitized.length] = {
      id: cleanId,
      title: cleanTitle,
      description: typeof item.description === 'string' ? item.description.trim() : '',
      dueDate: validDate,
      status: validStatus,
    }
  }

  return sanitized
}

// Extrait un résumé léger et sécurisé de l'activité Assistant IA depuis le localStorage.
export function getAssistantActivitySummary(rawConversations) {
  let list = rawConversations
  if (list === undefined && typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem('skillup_conversations')
      list = stored ? JSON.parse(stored) : []
    } catch {
      list = []
    }
  }
  if (!Array.isArray(list)) {
    return {
      totalConversations: 0,
      totalMessages: 0,
      totalArtifacts: 0,
      lastConversation: null,
    }
  }

  const validConvs = list.filter(
    (c) => Boolean(c) && typeof c === 'object' && typeof c.id === 'string' && c.id.trim() !== '',
  )
  let totalMessages = 0
  let totalArtifacts = 0

  for (const conv of validConvs) {
    if (Array.isArray(conv.messages)) {
      totalMessages += conv.messages.length
    }
    if (Array.isArray(conv.artifacts)) {
      totalArtifacts += conv.artifacts.length
    } else if (Array.isArray(conv.studioArtifacts)) {
      totalArtifacts += conv.studioArtifacts.length
    }
  }

  const sortedByDate = validConvs.toSorted((a, b) =>
    String(b.updatedAt || b.createdAt || '').localeCompare(
      String(a.updatedAt || a.createdAt || ''),
    ),
  )
  const latest = sortedByDate[0] || null

  return {
    totalConversations: validConvs.length,
    totalMessages,
    totalArtifacts,
    lastConversation: latest
      ? {
          id: latest.id.trim(),
          title:
            typeof latest.title === 'string' && latest.title.trim()
              ? latest.title.trim()
              : 'Conversation récente',
          updatedAt:
            typeof latest.updatedAt === 'string' && latest.updatedAt.trim()
              ? latest.updatedAt.trim()
              : typeof latest.createdAt === 'string' && latest.createdAt.trim()
                ? latest.createdAt.trim()
                : '',
          messageCount: Array.isArray(latest.messages) ? latest.messages.length : 0,
        }
      : null,
  }
}

const VALID_FOCUS_MODES = new Set(['focus', 'deep', 'sprint', 'pause'])
const MAX_FOCUS_SESSIONS = 120
const MAX_FOCUS_MINUTES = 240

// Retourne une instance Date valide (repli sur la date courante si invalide).
function toSafeReferenceDate(referenceDate) {
  return referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
    ? referenceDate
    : new Date()
}

// Formate une date locale en chaîne ISO "YYYY-MM-DD" sans conversion UTC.
function toLocalIsoDate(dateObj) {
  const year = String(dateObj.getFullYear()).padStart(4, '0')
  const month = String(dateObj.getMonth() + 1).padStart(2, '0')
  const day = String(dateObj.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Construit les libellés court et complet en français pour un jour donné.
function buildFrenchDayLabels(dateObj, dayOffset) {
  const fullLabel = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(dateObj)

  if (dayOffset === 0) {
    return { shortLabel: 'Auj.', fullLabel }
  }
  if (dayOffset === 1) {
    return { shortLabel: 'Dem.', fullLabel }
  }
  if (dayOffset === -1) {
    return { shortLabel: 'Hier', fullLabel }
  }
  const rawShort = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(dateObj)
  const shortLabel = rawShort.charAt(0).toUpperCase() + rawShort.slice(1)
  return { shortLabel, fullLabel }
}

// Convertit une valeur brute en entier sûr >= 0 plafonné à max (repli sur 0).
function toSafeNonNegativeInt(value, max = Number.MAX_SAFE_INTEGER) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return 0
  }
  const trimmed = typeof value === 'string' ? value.trim() : value
  if (trimmed === '') {
    return 0
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num) || num < 0) {
    return 0
  }
  const intVal = Math.trunc(num)
  if (!Number.isSafeInteger(intVal)) {
    return 0
  }
  return Math.min(intVal, max)
}

// Normalise une chaîne pour le matching lexical (sans accents, minuscules).
function normalizeMatchText(value) {
  if (typeof value !== 'string') {
    return ''
  }
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

// Construit l'URL de cours d'un sujet depuis le cockpit Focus / Analytics
function buildCourseSubjectPath(subject, origin = 'focus') {
  const cleanSubject =
    typeof subject === 'string' && subject.trim() ? subject.trim() : 'Science informatique'
  const basePath = `/ressources?fiche=${encodeURIComponent(cleanSubject)}`
  return origin ? `${basePath}&fromHome=${encodeURIComponent(origin)}` : basePath
}

// Configuration fixe des 6 axes du Radar Compétences (ordre contractuel).
export const COMPETENCY_AXES = [
  {
    key: 'web',
    label: 'Web & React',
    shortLabel: 'Web',
    domainQuery: 'javascript',
    courseSubject: 'Web & React',
    recommendedPrompt: '/quiz Les fondamentaux de React (hooks, props et gestion d’état)',
    exactTokens: ['html', 'css', 'web', 'js', 'dom', 'vite', 'ui', 'ux', 'next', 'vue'],
    prefixTokens: [
      'react',
      'html5',
      'css3',
      'javascript',
      'frontend',
      'front-end',
      'hook',
      'bootstrap',
      'nextjs',
      'vuejs',
      'angular',
      'typescript',
    ],
  },
  {
    key: 'algo',
    label: 'Algo & Code',
    shortLabel: 'Algo',
    domainQuery: 'programming',
    courseSubject: 'Algo & Code',
    recommendedPrompt: '/quiz Complexité algorithmique, tris et structures de données',
    exactTokens: ['java', 'c++', 'c#', 'tri', 'tris', 'code', 'langage c'],
    prefixTokens: [
      'algo',
      'programmation',
      'programming',
      'python',
      'structure',
      'complexit',
      'graphe',
      'arbre',
      'clean code',
      'software',
      'design pattern',
    ],
  },
  {
    key: 'db',
    label: 'Bases de données',
    shortLabel: 'BDD',
    domainQuery: 'databases',
    courseSubject: 'Bases de données',
    recommendedPrompt: '/quiz Modélisation relationnelle, jointures SQL et indexation',
    exactTokens: ['sql', 'base', 'bases', 'bdd', 'uml', 'sgbd', 'nosql'],
    prefixTokens: [
      'database',
      'mysql',
      'postgres',
      'mongo',
      'jointure',
      'requete',
      'merise',
      'index',
      'oracle',
    ],
  },
  {
    key: 'net',
    label: 'Réseaux & Sécu',
    shortLabel: 'Réseaux',
    domainQuery: 'computer networks',
    courseSubject: 'Réseaux & Sécu',
    recommendedPrompt: '/quiz Modèle TCP/IP, protocole HTTP/HTTPS et bonnes pratiques sécurité',
    exactTokens: ['http', 'https', 'tcp', 'ip', 'dns', 'tls', 'ssl', 'api', 'rest', 'restful'],
    prefixTokens: ['reseau', 'network', 'securit', 'owasp', 'cyber', 'firewall', 'protocol'],
  },
  {
    key: 'ai',
    label: 'IA & Data',
    shortLabel: 'IA/Data',
    domainQuery: 'artificial intelligence',
    courseSubject: 'IA & Data',
    recommendedPrompt: '/quiz Bases du Machine Learning, préparation des données et évaluation',
    exactTokens: ['ia', 'ai', 'data', 'spss', 'llm', 'nlp'],
    prefixTokens: [
      'intelligence',
      'machine learning',
      'deep learning',
      'statistique',
      'analyse',
      'multivariate',
      'neural',
      'gemini',
      'python data',
    ],
  },
  {
    key: 'sys',
    label: 'Systèmes & Git',
    shortLabel: 'Systèmes',
    domainQuery: 'operating systems',
    courseSubject: 'Systèmes & Git',
    recommendedPrompt: '/quiz Commandes Linux, gestion des processus et workflow Git',
    exactTokens: ['os', 'git'],
    prefixTokens: [
      'linux',
      'unix',
      'systeme',
      'operating',
      'github',
      'docker',
      'devops',
      'shell',
      'bash',
      'processus',
      'thread',
      'memoire',
      'cloud',
      'architecture',
    ],
  },
]

function escapeRegexLiteral(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Précompile une expression régulière fiable par axe (évite les faux positifs sur les mots courts).
const COMPETENCY_AXIS_PATTERNS = COMPETENCY_AXES.map((axis) => {
  const exactPart = axis.exactTokens.map((tok) => `${escapeRegexLiteral(tok)}(?=$|[^a-z0-9])`)
  const prefixPart = axis.prefixTokens.map((tok) => escapeRegexLiteral(tok))
  const combined = exactPart.concat(prefixPart).join('|')
  return {
    axis,
    regex: new RegExp(`(?:^|[^a-z0-9])(?:${combined})`),
  }
})

// Libellé de niveau pédagogique à partir du score 0..100.
function getCompetencyLevelLabel(score) {
  if (score <= 0) {
    return 'À explorer'
  }
  if (score <= 34) {
    return 'Découverte'
  }
  if (score <= 64) {
    return 'En progression'
  }
  if (score <= 84) {
    return 'Solide'
  }
  return 'Maîtrisé'
}

// Nettoie et dédoublonne les sessions Focus issues du localStorage (idempotent, max 120 entrées).
export function sanitizeFocusSessions(raw) {
  if (!Array.isArray(raw)) {
    return []
  }
  const seenIds = new Set()
  const sanitized = []

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue
    }
    const cleanId = typeof item.id === 'string' ? item.id.trim() : ''
    if (!cleanId || seenIds.has(cleanId)) {
      continue
    }
    const rawDate = typeof item.date === 'string' ? item.date.trim() : ''
    if (!isValidIsoDate(rawDate)) {
      continue
    }
    const rawMinutes = typeof item.minutes === 'string' ? item.minutes.trim() : item.minutes
    const parsedMinutes =
      typeof rawMinutes === 'boolean' ||
      rawMinutes === null ||
      rawMinutes === undefined ||
      rawMinutes === ''
        ? NaN
        : Number(rawMinutes)
    if (!Number.isSafeInteger(parsedMinutes) || parsedMinutes < 1 || parsedMinutes > MAX_FOCUS_MINUTES) {
      continue
    }

    seenIds.add(cleanId)
    const rawMode = typeof item.mode === 'string' ? item.mode.trim().toLowerCase() : ''
    const validMode = VALID_FOCUS_MODES.has(rawMode) ? rawMode : 'focus'
    const cleanTaskId = typeof item.taskId === 'string' ? item.taskId.trim() : ''
    const cleanTaskTitle = typeof item.taskTitle === 'string' ? item.taskTitle.trim() : ''

    sanitized[sanitized.length] = {
      id: cleanId,
      date: rawDate,
      minutes: parsedMinutes,
      mode: validMode,
      taskId: cleanTaskId,
      taskTitle: cleanTaskTitle,
    }
  }

  return sanitized.slice(-MAX_FOCUS_SESSIONS)
}

// Nettoie les statistiques persistées du Flash-Quiz 60s (idempotent).
export function sanitizeFlashQuizStats(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      bestScore: 0,
      totalPlayed: 0,
      totalCorrect: 0,
      totalQuestions: 0,
      lastPlayedDate: '',
    }
  }
  const rawLastDate = typeof raw.lastPlayedDate === 'string' ? raw.lastPlayedDate.trim() : ''
  return {
    bestScore: toSafeNonNegativeInt(raw.bestScore, 100),
    totalPlayed: toSafeNonNegativeInt(raw.totalPlayed),
    totalCorrect: toSafeNonNegativeInt(raw.totalCorrect),
    totalQuestions: toSafeNonNegativeInt(raw.totalQuestions),
    lastPlayedDate: isValidIsoDate(rawLastDate) ? rawLastDate : '',
  }
}

const FORBIDDEN_PROGRESS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
])

// Valide une date ISO calendrier ("YYYY-MM-DD") ou un horodatage ISO-8601 complet.
function sanitizeIsoTimestampOrDate(rawValue) {
  if (typeof rawValue !== 'string') {
    return ''
  }
  const trimmed = rawValue.trim()
  if (!trimmed) {
    return ''
  }
  if (isValidIsoDate(trimmed)) {
    return trimmed
  }
  if (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(trimmed) &&
    isValidIsoDate(trimmed.slice(0, 10)) &&
    !Number.isNaN(Date.parse(trimmed))
  ) {
    return trimmed
  }
  return ''
}

// Nettoie et borne la progression persistée des cours de sujets (idempotent, anti-pollution de prototype).
export function sanitizeSubjectProgress(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }

  const validEntries = []

  for (const [rawSlug, entry] of Object.entries(raw)) {
    const cleanSlug = typeof rawSlug === 'string' ? rawSlug.trim() : ''
    if (
      !cleanSlug ||
      cleanSlug.length > 80 ||
      FORBIDDEN_PROGRESS_KEYS.has(cleanSlug) ||
      Object.hasOwn(Object.prototype, cleanSlug)
    ) {
      continue
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      continue
    }

    const seenChapterIds = new Set()
    const completedChapterIds = []
    if (Array.isArray(entry.completedChapterIds)) {
      for (const rawChapterId of entry.completedChapterIds) {
        if (typeof rawChapterId !== 'string') {
          continue
        }
        const cleanChapterId = rawChapterId.trim()
        if (!cleanChapterId || seenChapterIds.has(cleanChapterId)) {
          continue
        }
        seenChapterIds.add(cleanChapterId)
        completedChapterIds[completedChapterIds.length] = cleanChapterId
        if (completedChapterIds.length >= 20) {
          break
        }
      }
    }

    const quizTotal = toSafeNonNegativeInt(entry.quizTotal, 50)
    const rawBestScore = toSafeNonNegativeInt(entry.bestQuizScore, 50)
    const bestQuizScore = quizTotal > 0 ? Math.min(rawBestScore, quizTotal) : 0
    const lastVisitedAt = sanitizeIsoTimestampOrDate(entry.lastVisitedAt)
    const displayTitle =
      typeof entry.displayTitle === 'string'
        ? entry.displayTitle.replace(/\s+/g, ' ').trim().slice(0, 120)
        : ''

    const parsedVisited = lastVisitedAt ? Date.parse(lastVisitedAt) : NaN
    validEntries[validEntries.length] = {
      slug: cleanSlug,
      visitedMs: Number.isFinite(parsedVisited) ? parsedVisited : 0,
      order: validEntries.length,
      value: {
        completedChapterIds,
        bestQuizScore,
        quizTotal,
        lastVisitedAt,
        displayTitle,
      },
    }
  }

  const keptEntries =
    validEntries.length > 100
      ? validEntries
          .toSorted((a, b) => (b.visitedMs - a.visitedMs) || (b.order - a.order))
          .slice(0, 100)
          .toSorted((a, b) => a.order - b.order)
      : validEntries

  const sanitized = {}
  for (const item of keptEntries) {
    sanitized[item.slug] = item.value
  }

  return sanitized
}

// Calcule la charge de tâches sur les 7 prochains jours locaux (J0 à J+6) et les retards.
export function getWeeklyTaskLoad(taches = [], referenceDate = new Date()) {
  const safeRef = toSafeReferenceDate(referenceDate)
  const validTasks = getValidTaskObjects(taches)
  const baseYear = safeRef.getFullYear()
  const baseMonth = safeRef.getMonth()
  const baseDay = safeRef.getDate()

  let overdueCount = 0
  const tasksByIsoDate = new Map()

  for (const task of validTasks) {
    const isEnCours = task.status === TASK_STATUS.EN_COURS
    const isTerminee = task.status === TASK_STATUS.TERMINEE
    if (!isEnCours && !isTerminee) {
      continue
    }
    const rawDueDate = typeof task.dueDate === 'string' ? task.dueDate.trim() : ''
    if (!isValidIsoDate(rawDueDate)) {
      continue
    }
    if (isEnCours) {
      const daysUntil = getDaysUntil(rawDueDate, safeRef)
      if (daysUntil !== null && daysUntil < 0) {
        overdueCount += 1
      }
    }
    const existing = tasksByIsoDate.get(rawDueDate)
    if (existing) {
      existing[existing.length] = task
    } else {
      tasksByIsoDate.set(rawDueDate, [task])
    }
  }

  const days = []
  let maxDayTotal = 0

  for (let j = 0; j < 7; j += 1) {
    const dayDate = new Date(baseYear, baseMonth, baseDay + j)
    const isoDate = toLocalIsoDate(dayDate)
    const { shortLabel, fullLabel } = buildFrenchDayLabels(dayDate, j)
    const rawDayTasks = tasksByIsoDate.get(isoDate) || []
    const orderedTasks = rawDayTasks.toSorted((a, b) => {
      const rankA = a.status === TASK_STATUS.EN_COURS ? 0 : 1
      const rankB = b.status === TASK_STATUS.EN_COURS ? 0 : 1
      return rankA - rankB
    })
    let enCours = 0
    let terminees = 0
    for (const task of orderedTasks) {
      if (task.status === TASK_STATUS.EN_COURS) {
        enCours += 1
      } else if (task.status === TASK_STATUS.TERMINEE) {
        terminees += 1
      }
    }
    const total = enCours + terminees
    if (total > maxDayTotal) {
      maxDayTotal = total
    }

    days[days.length] = {
      isoDate,
      shortLabel,
      fullLabel,
      isToday: j === 0,
      enCours,
      terminees,
      total,
      tasks: orderedTasks,
    }
  }

  return { days, overdueCount, maxDayTotal }
}

// Construit la série quotidienne Focus sur les 7 derniers jours locaux (de J-6 à J0).
export function getWeeklyFocusSeries(sessions = [], referenceDate = new Date()) {
  const safeRef = toSafeReferenceDate(referenceDate)
  const cleanSessions = sanitizeFocusSessions(sessions)
  const baseYear = safeRef.getFullYear()
  const baseMonth = safeRef.getMonth()
  const baseDay = safeRef.getDate()

  const totalsByDate = new Map()
  for (const session of cleanSessions) {
    const prev = totalsByDate.get(session.date)
    if (prev) {
      totalsByDate.set(session.date, {
        minutes: prev.minutes + session.minutes,
        sessionsCount: prev.sessionsCount + 1,
      })
    } else {
      totalsByDate.set(session.date, {
        minutes: session.minutes,
        sessionsCount: 1,
      })
    }
  }

  const series = []
  for (let offset = -6; offset <= 0; offset += 1) {
    const dayDate = new Date(baseYear, baseMonth, baseDay + offset)
    const isoDate = toLocalIsoDate(dayDate)
    const { shortLabel, fullLabel } = buildFrenchDayLabels(dayDate, offset)
    const bucket = totalsByDate.get(isoDate)

    series[series.length] = {
      isoDate,
      shortLabel,
      fullLabel,
      isToday: offset === 0,
      minutes: bucket ? bucket.minutes : 0,
      sessionsCount: bucket ? bucket.sessionsCount : 0,
    }
  }

  return series
}

// Calcule la série de jours consécutifs Focus et les totaux du jour / cumulés.
export function getFocusStreak(sessions = [], referenceDate = new Date()) {
  const safeRef = toSafeReferenceDate(referenceDate)
  const cleanSessions = sanitizeFocusSessions(sessions)
  const baseYear = safeRef.getFullYear()
  const baseMonth = safeRef.getMonth()
  const baseDay = safeRef.getDate()
  const todayIso = toLocalIsoDate(new Date(baseYear, baseMonth, baseDay))

  let todayMinutes = 0
  let todaySessions = 0
  let totalMinutes = 0
  const minutesByDate = new Map()

  for (const session of cleanSessions) {
    totalMinutes += session.minutes
    minutesByDate.set(session.date, (minutesByDate.get(session.date) || 0) + session.minutes)
    if (session.date === todayIso) {
      todayMinutes += session.minutes
      todaySessions += 1
    }
  }

  let streakDays = 0
  const yesterdayIso = toLocalIsoDate(new Date(baseYear, baseMonth, baseDay - 1))
  let startOffset = null
  if ((minutesByDate.get(todayIso) || 0) >= 1) {
    startOffset = 0
  } else if ((minutesByDate.get(yesterdayIso) || 0) >= 1) {
    startOffset = -1
  }

  if (startOffset !== null) {
    const maxSteps = minutesByDate.size + 1
    for (let step = 0; step < maxSteps; step += 1) {
      const checkDate = new Date(baseYear, baseMonth, baseDay + startOffset - step)
      const checkIso = toLocalIsoDate(checkDate)
      if ((minutesByDate.get(checkIso) || 0) >= 1) {
        streakDays += 1
      } else {
        break
      }
    }
  }

  return {
    streakDays,
    todayMinutes,
    todaySessions,
    totalSessions: cleanSessions.length,
    totalMinutes,
  }
}

// Calcule les scores des 6 axes du Radar Compétences à partir des favoris, tâches et sessions Focus.
export function getCompetencyRadarData(favoris = [], taches = [], sessions = []) {
  const validFavorites = Array.isArray(favoris)
    ? favoris.filter((item) => Boolean(item) && typeof item === 'object')
    : []
  const validTasks = getValidTaskObjects(taches)
  const cleanSessions = sanitizeFocusSessions(sessions)

  const favoriteTexts = validFavorites.map((fav) => {
    const parts = [
      typeof fav.title === 'string' ? fav.title : '',
      typeof fav.category === 'string' ? fav.category : '',
    ]
    if (Array.isArray(fav.subjects)) {
      for (const subj of fav.subjects) {
        if (typeof subj === 'string') {
          parts[parts.length] = subj
        }
      }
    }
    return normalizeMatchText(parts.join(' '))
  })

  const taskTextById = new Map()
  const taskRecords = validTasks
    .filter((t) => t.status === TASK_STATUS.EN_COURS || t.status === TASK_STATUS.TERMINEE)
    .map((task) => {
      const text = normalizeMatchText(
        `${typeof task.title === 'string' ? task.title : ''} ${typeof task.description === 'string' ? task.description : ''}`,
      )
      const taskId =
        typeof task.id === 'string' || (typeof task.id === 'number' && Number.isFinite(task.id))
          ? String(task.id).trim()
          : ''
      if (taskId) {
        taskTextById.set(taskId, text)
      }
      return {
        text,
        isCompleted: task.status === TASK_STATUS.TERMINEE,
      }
    })

  const sessionRecords = cleanSessions.map((session) => {
    const linkedTaskText = session.taskId ? taskTextById.get(session.taskId) || '' : ''
    const text = `${normalizeMatchText(session.taskTitle)} ${linkedTaskText}`.trim()
    return {
      text,
      minutes: session.minutes,
    }
  })

  return COMPETENCY_AXIS_PATTERNS.map(({ axis, regex }) => {
    let favoritesCount = 0
    for (const favText of favoriteTexts) {
      if (favText && regex.test(favText)) {
        favoritesCount += 1
      }
    }

    let tasksCount = 0
    let completedTasksCount = 0
    for (const record of taskRecords) {
      if (record.text && regex.test(record.text)) {
        tasksCount += 1
        if (record.isCompleted) {
          completedTasksCount += 1
        }
      }
    }

    let focusMinutes = 0
    for (const record of sessionRecords) {
      if (record.text && regex.test(record.text)) {
        focusMinutes += record.minutes
      }
    }

    const score = Math.min(
      100,
      favoritesCount * 18 +
        tasksCount * 15 +
        completedTasksCount * 15 +
        Math.round(focusMinutes / 5) * 4,
    )

    return {
      key: axis.key,
      label: axis.label,
      shortLabel: axis.shortLabel,
      domainQuery: axis.domainQuery,
      courseSubject: axis.courseSubject || axis.label,
      courseTo: buildCourseSubjectPath(axis.courseSubject || axis.label, 'focus'),
      score,
      levelLabel: getCompetencyLevelLabel(score),
      favoritesCount,
      tasksCount,
      completedTasksCount,
      focusMinutes,
      recommendedPrompt: axis.recommendedPrompt,
    }
  })
}

// Agrège les catégories des favoris en top N domaines (tri immuable .toSorted(), pourcentage et lien catalogue).
export function getFavoriteDomainBreakdown(favoris = [], maxItems = 4) {
  const safeMax = Number.isFinite(maxItems) ? Math.trunc(maxItems) : 4
  if (!Array.isArray(favoris) || safeMax <= 0) {
    return []
  }

  const validFavorites = favoris.filter((item) => Boolean(item) && typeof item === 'object')
  if (validFavorites.length === 0) {
    return []
  }

  const buckets = new Map()
  for (const fav of validFavorites) {
    const rawCategory =
      typeof fav.category === 'string' && fav.category.trim() ? fav.category.trim() : 'Général'
    const normalizedKey = normalizeMatchText(rawCategory) || 'general'

    const matchedDomain = DOMAINS.find(
      (domain) =>
        domain.value !== '' &&
        (normalizeMatchText(domain.label) === normalizedKey ||
          normalizeMatchText(domain.value) === normalizedKey),
    )

    const displayLabel = matchedDomain ? matchedDomain.label : rawCategory
    const subjectQuery = matchedDomain ? matchedDomain.value : ''
    const bucketKey = matchedDomain ? matchedDomain.value : normalizedKey
    const existing = buckets.get(bucketKey)

    if (existing) {
      buckets.set(bucketKey, {
        ...existing,
        count: existing.count + 1,
      })
    } else {
      const isGeneral = normalizedKey === 'general'
      const to = subjectQuery
        ? `/ressources?subject=${encodeURIComponent(subjectQuery)}`
        : isGeneral
          ? '/ressources'
          : `/ressources?q=${encodeURIComponent(displayLabel)}`
      const courseSubject = isGeneral ? 'Informatique générale' : displayLabel
      const courseTo = buildCourseSubjectPath(courseSubject, 'focus')

      buckets.set(bucketKey, {
        key: bucketKey,
        label: displayLabel,
        subjectQuery,
        to,
        courseSubject,
        courseTo,
        count: 1,
      })
    }
  }

  const totalValid = validFavorites.length
  const sortedEntries = Array.from(buckets.values()).toSorted(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr'),
  )

  return sortedEntries.slice(0, safeMax).map((entry) => ({
    ...entry,
    percentage: Math.round((entry.count / totalValid) * 100),
  }))
}
