// Fonctions utilitaires de la vue détaillée d'un sujet : slugs sûrs, profil de cours, URLs et sujets connexes
import { resolveSubjectProfile } from './subjectBuilder.js'

export const EMPTY_SUBJECT_PROGRESS = {}

const FORBIDDEN_PROGRESS_SLUGS = new Set(['__proto__', 'constructor', 'prototype'])

const OBJECT_PROTO_SLUGS = new Set([
  'constructor',
  'prototype',
  'tostring',
  'valueof',
  'hasownproperty',
  'isprototypeof',
  'propertyisenumerable',
  'tolocalestring',
  '__proto__',
])

// Empreinte hexadécimale déterministe (8 caractères [0-9a-f]) pour borner les slugs > 80 caractères
function hashSlugSuffix(input) {
  let hash = 2166136261
  const text = String(input || '')
  for (let idx = 0; idx < text.length; idx += 1) {
    hash ^= text.charCodeAt(idx)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

// Garantit un slug non-interdit, déterministe et <= 80 caractères (aligné sur sanitizeSubjectProgress)
function clampSafeSlug(rawSlug) {
  const cleaned = typeof rawSlug === 'string' ? rawSlug.trim() : ''
  if (!cleaned) {
    return 'sujet-informatique'
  }
  if (FORBIDDEN_PROGRESS_SLUGS.has(cleaned) || Object.hasOwn(Object.prototype, cleaned)) {
    const remapped = `${cleaned}-concept`
    if (remapped.length <= 80 && !FORBIDDEN_PROGRESS_SLUGS.has(remapped)) {
      return remapped
    }
  }
  if (cleaned.length <= 80 && !FORBIDDEN_PROGRESS_SLUGS.has(cleaned)) {
    return cleaned
  }
  const hash8 = hashSlugSuffix(cleaned)
  const prefix = cleaned.slice(0, 71).replace(/-+$/, '')
  const clamped = prefix ? `${prefix}-${hash8}` : `sujet-${hash8}`
  if (FORBIDDEN_PROGRESS_SLUGS.has(clamped) || Object.hasOwn(Object.prototype, clamped)) {
    return `sujet-${hash8}`
  }
  return clamped
}

function isValidCourseProfile(candidate) {
  const trimmedSlug =
    candidate && typeof candidate.slug === 'string' ? candidate.slug.trim() : ''
  return Boolean(
    candidate &&
      typeof candidate === 'object' &&
      typeof candidate.displayTitle === 'string' &&
      candidate.displayTitle.trim() &&
      trimmedSlug &&
      trimmedSlug.length <= 80 &&
      !FORBIDDEN_PROGRESS_SLUGS.has(trimmedSlug) &&
      !Object.hasOwn(Object.prototype, trimmedSlug) &&
      Array.isArray(candidate.chapters) &&
      candidate.chapters.length > 0,
  )
}

// Protège resolveSubjectProfile contre les collisions Object.prototype (ex. "constructor", "prototype")
// et borne les slugs à 80 caractères sans modifier src/utils/subjectBuilder.js (périmètre M1)
export function resolveSafeCourseProfile(rawInput, options = {}) {
  const trimmedRaw = typeof rawInput === 'string' ? rawInput.trim() : ''
  const normalizedSlug = trimmedRaw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  const isProtoCollision =
    (trimmedRaw && Object.hasOwn(Object.prototype, trimmedRaw)) ||
    FORBIDDEN_PROGRESS_SLUGS.has(trimmedRaw.toLowerCase()) ||
    OBJECT_PROTO_SLUGS.has(normalizedSlug) ||
    normalizedSlug === 'proto'

  let candidate = null
  if (!isProtoCollision) {
    try {
      candidate = resolveSubjectProfile(rawInput, options)
    } catch {
      candidate = null
    }
  }

  // Si le profil généré dépasse 80 caractères sur son slug (hors clés interdites), on borne le slug sans perdre le contenu
  if (
    candidate &&
    typeof candidate === 'object' &&
    typeof candidate.slug === 'string' &&
    candidate.slug.trim().length > 80 &&
    !FORBIDDEN_PROGRESS_SLUGS.has(candidate.slug.trim()) &&
    !Object.hasOwn(Object.prototype, candidate.slug.trim())
  ) {
    candidate = {
      ...candidate,
      slug: clampSafeSlug(candidate.slug),
    }
  }

  if (!isValidCourseProfile(candidate)) {
    const safeBaseTitle = trimmedRaw || 'Informatique générale'
    // Utilise le slug normalisé (sans parenthèses ni "--") pour éviter que cleanSubjectLabel() ne retombe sur le mot-clé collisionnant
    const safeQuerySeed = normalizedSlug || safeBaseTitle
    const safeQueryInput = `${safeQuerySeed} concept`
    let fallback = null
    try {
      fallback = resolveSubjectProfile(safeQueryInput, options)
    } catch {
      fallback = null
    }
    if (
      fallback &&
      typeof fallback === 'object' &&
      typeof fallback.slug === 'string' &&
      fallback.slug.trim().length > 80 &&
      !FORBIDDEN_PROGRESS_SLUGS.has(fallback.slug.trim()) &&
      !Object.hasOwn(Object.prototype, fallback.slug.trim())
    ) {
      fallback = {
        ...fallback,
        slug: clampSafeSlug(fallback.slug),
      }
    }
    if (!isValidCourseProfile(fallback)) {
      fallback = resolveSubjectProfile('Informatique générale', options)
    }
    const fallbackTitle =
      typeof fallback?.displayTitle === 'string' && fallback.displayTitle.trim()
        ? fallback.displayTitle.trim()
        : 'Informatique générale'
    const fallbackRaw =
      typeof fallback?.rawSubject === 'string' && fallback.rawSubject.trim()
        ? fallback.rawSubject.trim()
        : fallbackTitle
    candidate = {
      ...fallback,
      rawSubject: trimmedRaw || fallbackRaw,
      displayTitle: trimmedRaw || fallbackTitle,
    }
  }

  const safeDisplayTitle =
    typeof candidate.displayTitle === 'string' && candidate.displayTitle.trim()
      ? candidate.displayTitle.trim()
      : 'Informatique générale'
  const safeRawSubject =
    typeof candidate.rawSubject === 'string' && candidate.rawSubject.trim()
      ? candidate.rawSubject.trim()
      : safeDisplayTitle
  const clampedSlug = clampSafeSlug(
    typeof candidate.slug === 'string' && candidate.slug.trim()
      ? candidate.slug.trim()
      : 'sujet-informatique',
  )
  const safeSlug =
    clampedSlug &&
    clampedSlug.length <= 80 &&
    !FORBIDDEN_PROGRESS_SLUGS.has(clampedSlug) &&
    !Object.hasOwn(Object.prototype, clampedSlug)
      ? clampedSlug
      : 'sujet-informatique'

  return {
    ...candidate,
    slug: safeSlug,
    rawSubject: safeRawSubject,
    displayTitle: safeDisplayTitle,
    subtitle: typeof candidate.subtitle === 'string' ? candidate.subtitle : '',
    qualifier: typeof candidate.qualifier === 'string' ? candidate.qualifier : '',
    domainLabel:
      typeof candidate.domainLabel === 'string' && candidate.domainLabel.trim()
        ? candidate.domainLabel
        : 'Informatique',
    axisLabel: typeof candidate.axisLabel === 'string' ? candidate.axisLabel : '',
    level: typeof candidate.level === 'string' ? candidate.level : 'Fondamental',
    estimatedDuration:
      typeof candidate.estimatedDuration === 'string' ? candidate.estimatedDuration : '4–6 h',
    summary: typeof candidate.summary === 'string' ? candidate.summary : '',
    searchQuery:
      typeof candidate.searchQuery === 'string' && candidate.searchQuery.trim()
        ? candidate.searchQuery
        : safeDisplayTitle,
    fallbackQuery:
      typeof candidate.fallbackQuery === 'string' && candidate.fallbackQuery.trim()
        ? candidate.fallbackQuery
        : 'programming',
    aiPrompt:
      typeof candidate.aiPrompt === 'string' && candidate.aiPrompt.trim()
        ? candidate.aiPrompt
        : `/expliquer Les concepts essentiels de « ${safeDisplayTitle} »`,
    keyConcepts: Array.isArray(candidate.keyConcepts) ? candidate.keyConcepts : [],
    studySteps: Array.isArray(candidate.studySteps) ? candidate.studySteps : [],
    pitfalls: Array.isArray(candidate.pitfalls) ? candidate.pitfalls : [],
    diagramNodes: Array.isArray(candidate.diagramNodes) ? candidate.diagramNodes : [],
    relatedTopics: Array.isArray(candidate.relatedTopics) ? candidate.relatedTopics : [],
    chapters: Array.isArray(candidate.chapters) ? candidate.chapters : [],
    visualGallery: Array.isArray(candidate.visualGallery) ? candidate.visualGallery : [],
    miniQuiz: Array.isArray(candidate.miniQuiz) ? candidate.miniQuiz : [],
  }
}

// Construit l'URL paramétrée vers un autre sujet en préservant la provenance (?from= et ?fromHome=)
export function buildSubjectUrl(topic, { fromId = '', homeOrigin = '' } = {}) {
  const params = [`sujet=${encodeURIComponent(topic)}`]
  if (fromId) {
    params[params.length] = `from=${encodeURIComponent(fromId)}`
  }
  if (homeOrigin) {
    params[params.length] = `fromHome=${encodeURIComponent(homeOrigin)}`
  }
  return `/ressources?${params.join('&')}`
}

// Nettoie et dédoublonne le fil de sujets visités en excluant le sujet courant
export function buildCleanedTrail(trail, currentTitle) {
  if (!Array.isArray(trail) || trail.length === 0) {
    return []
  }
  const currentLower = (currentTitle || '').trim().toLowerCase()
  const seen = new Set()
  const result = []
  for (const item of trail) {
    if (typeof item !== 'string') {
      continue
    }
    const clean = item.trim()
    if (!clean) {
      continue
    }
    const lower = clean.toLowerCase()
    if (lower === currentLower || seen.has(lower)) {
      continue
    }
    seen.add(lower)
    result[result.length] = clean
  }
  return result.slice(-8)
}

// Fusionne et dédoublonne sans casse les sujets connexes du profil et de l'ouvrage d'origine
export function buildRelatedTopicList(profileTopics, resourceTopics, currentRaw, currentTitle) {
  const seen = new Set()
  if (currentRaw) {
    seen.add(currentRaw.trim().toLowerCase())
  }
  if (currentTitle) {
    seen.add(currentTitle.trim().toLowerCase())
  }

  const combined = [
    ...(Array.isArray(profileTopics) ? profileTopics : []),
    ...(Array.isArray(resourceTopics) ? resourceTopics : []),
  ]

  const result = []
  for (const topic of combined) {
    if (typeof topic !== 'string') {
      continue
    }
    const clean = topic.trim()
    if (!clean) {
      continue
    }
    const lower = clean.toLowerCase()
    if (seen.has(lower)) {
      continue
    }
    seen.add(lower)
    result[result.length] = clean
    if (result.length >= 8) {
      break
    }
  }
  return result
}
