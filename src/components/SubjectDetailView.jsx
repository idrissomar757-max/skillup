import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import SubjectCourseChapters from './SubjectCourseChapters.jsx'
import SubjectFlowDiagram from './SubjectFlowDiagram.jsx'
import SubjectConceptDiagram from './SubjectConceptDiagram.jsx'
import SubjectMiniQuiz from './SubjectMiniQuiz.jsx'
import SubjectMemoCard from './SubjectMemoCard.jsx'
import ResourceCard from './ResourceCard.jsx'
import Spinner from './Spinner.jsx'
import ErrorMessage from './ErrorMessage.jsx'
import EmptyState from './EmptyState.jsx'
import useLocalStorage from '../hooks/useLocalStorage.js'
import { getOpenLibraryErrorMessage, getSubjectResources } from '../services/openLibraryService.js'
import { STORAGE_KEYS } from '../utils/constants.js'
import {
  normalizeResource,
  normalizeWorkId,
  sanitizeSubjectProgress,
} from '../utils/helpers.js'
import {
  buildSubjectIllustrationSvg,
  resolveSubjectProfile,
} from '../utils/subjectBuilder.js'
import {
  downloadSvgAsPng,
  downloadSvgFile,
  sanitizeSvgMarkup,
  svgToDataUrl,
} from '../utils/mediaExport.js'
import { useLanguage } from '../i18n/languageCore.js'

const EMPTY_SUBJECT_PROGRESS = {}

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
function resolveSafeCourseProfile(rawInput, options = {}) {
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
function buildSubjectUrl(topic, { fromId = '', homeOrigin = '' } = {}) {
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
function buildCleanedTrail(trail, currentTitle) {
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
function buildRelatedTopicList(profileTopics, resourceTopics, currentRaw, currentTitle) {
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

// Page complète de cours d'un sujet (sans 7e route, montée dans /ressources?sujet=...)
// Props : rawSubject, fromWorkId, fromHome, returnSection, subjectTrail, fromResource, relatedSubjects, isFavorite, onToggleFavorite
function SubjectDetailView({
  rawSubject,
  fromWorkId = '',
  fromHome = '',
  returnSection = '',
  subjectTrail = [],
  fromResource = null,
  relatedSubjects = [],
  isFavorite,
  onToggleFavorite,
}) {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const heroTitleRef = useRef(null)
  const [theme, setTheme] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'
      ? 'light'
      : 'dark',
  )

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver !== 'function') {
      return undefined
    }
    const observer = new MutationObserver(() => {
      const nextTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
      setTheme((prev) => (prev === nextTheme ? prev : nextTheme))
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
    return () => observer.disconnect()
  }, [])

  // Dérivation mémoïsée du profil de cours complet et de la galerie multi-planches
  const profile = useMemo(
    () => resolveSafeCourseProfile(rawSubject, { theme, language }),
    [rawSubject, theme, language],
  )
  const gallery = useMemo(
    () => (Array.isArray(profile.visualGallery) ? profile.visualGallery : []),
    [profile],
  )

  const cleanFromId = normalizeWorkId(fromWorkId || fromResource?.id || '')
  const fromTitle =
    typeof fromResource?.title === 'string' &&
    fromResource.title.trim() &&
    !['Sans titre', 'Untitled', 'بلا عنوان'].includes(fromResource.title.trim())
      ? fromResource.title.trim()
      : ''

  const [subjectProgress, setSubjectProgress] = useLocalStorage(
    STORAGE_KEYS.SUBJECT_PROGRESS,
    EMPTY_SUBJECT_PROGRESS,
    sanitizeSubjectProgress,
  )
  const [selectedPlateId, setSelectedPlateId] = useState(gallery[0]?.id || 'overview')
  const [resources, setResources] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isExportingPng, setIsExportingPng] = useState(false)
  const [exportNotice, setExportNotice] = useState('')

  const lastRecordedSlugRef = useRef('')
  const currentSlug = profile.slug
  const currentDisplayTitle = profile.displayTitle

  // Remonte en haut de page et place le focus sur le titre principal lors de la navigation sujet
  useEffect(() => {
    window.scrollTo(0, 0)
    heroTitleRef.current?.focus({ preventScroll: true })
  }, [rawSubject])

  // Enregistre la date de dernière visite une seule fois par montage de sujet
  useEffect(() => {
    if (!currentSlug || lastRecordedSlugRef.current === currentSlug) {
      return
    }
    lastRecordedSlugRef.current = currentSlug
    const visitedAt = new Date().toISOString()
    setSubjectProgress((prev) => {
      const safePrev = prev && typeof prev === 'object' ? prev : {}
      const existing = safePrev[currentSlug] || {
        completedChapterIds: [],
        bestQuizScore: 0,
        quizTotal: 0,
        lastVisitedAt: '',
        displayTitle: currentDisplayTitle,
      }
      return sanitizeSubjectProgress({
        ...safePrev,
        [currentSlug]: {
          ...existing,
          lastVisitedAt: visitedAt,
          displayTitle: currentDisplayTitle,
        },
      })
    })
  }, [currentSlug, currentDisplayTitle, setSubjectProgress])

  // Charge les documents et ressources Open Library associés au sujet avec stratégie multi-paliers
  useEffect(() => {
    const controller = new AbortController()

    async function chargerRessourcesSujet() {
      setIsLoading(true)
      setError(null)
      try {
        const docs = await getSubjectResources({
          rawSubject: profile.rawSubject,
          query: profile.searchQuery,
          fallbackQuery: profile.fallbackQuery,
          limit: 8,
          signal: controller.signal,
        })
        if (controller.signal.aborted) {
          return
        }

        const normalized = docs
          .map((doc) => normalizeResource(doc, ''))
          .filter((entry) => Boolean(entry.id))
        const seenIds = new Set()
        const unique = normalized.filter((entry) => {
          if (seenIds.has(entry.id)) {
            return false
          }
          seenIds.add(entry.id)
          return true
        })

        setResources(unique)
        setIsLoading(false)
      } catch (err) {
        if (controller.signal.aborted || axios.isCancel(err)) {
          return
        }
        setResources([])
        setError(getOpenLibraryErrorMessage(err, 'subject'))
        setIsLoading(false)
      }
    }

    chargerRessourcesSujet()

    return () => controller.abort()
  }, [profile.rawSubject, profile.searchQuery, profile.fallbackQuery])

  const activePlate = gallery.find((plate) => plate.id === selectedPlateId) || gallery[0] || null
  const activeCleanSvg =
    activePlate?.svgMarkup ||
    sanitizeSvgMarkup(buildSubjectIllustrationSvg(profile, { theme, language }))
  const activeVisualSrc = activePlate?.dataUrl || svgToDataUrl(activeCleanSvg)
  const exportTitle = `${profile.displayTitle}-${activePlate?.id || 'visuel'}`

  async function handleDownloadPng() {
    if (!activeCleanSvg || isExportingPng) {
      return
    }
    setIsExportingPng(true)
    setExportNotice('')
    try {
      await downloadSvgAsPng(
        activeCleanSvg,
        exportTitle,
        1600,
        1000,
        theme === 'light' ? '#F5F6F8' : '#07080A',
      )
    } catch {
      setExportNotice("Export PNG indisponible dans ce navigateur. Utilise l'export .svg.")
    } finally {
      setIsExportingPng(false)
    }
  }

  function handleFallbackBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1)
    } else {
      navigate('/ressources')
    }
  }

  function handleToggleChapterComplete(chapterId) {
    if (!chapterId || !currentSlug) {
      return
    }
    setSubjectProgress((prev) => {
      const safePrev = prev && typeof prev === 'object' ? prev : {}
      const existing = safePrev[currentSlug] || {
        completedChapterIds: [],
        bestQuizScore: 0,
        quizTotal: 0,
        lastVisitedAt: new Date().toISOString(),
        displayTitle: currentDisplayTitle,
      }
      const existingIds = Array.isArray(existing.completedChapterIds)
        ? existing.completedChapterIds
        : []
      const alreadyDone = existingIds.includes(chapterId)
      const nextCompleted = alreadyDone
        ? existingIds.filter((id) => id !== chapterId)
        : [...existingIds, chapterId]
      return sanitizeSubjectProgress({
        ...safePrev,
        [currentSlug]: {
          ...existing,
          completedChapterIds: nextCompleted,
          displayTitle: currentDisplayTitle,
        },
      })
    })
  }

  function handleQuizComplete(score, total) {
    if (!currentSlug || !Number.isFinite(total) || total <= 0) {
      return
    }
    const safeTotal = Math.max(1, Math.trunc(total))
    const safeScore = Math.max(0, Math.min(safeTotal, Math.trunc(score)))
    setSubjectProgress((prev) => {
      const safePrev = prev && typeof prev === 'object' ? prev : {}
      const existing = safePrev[currentSlug] || {
        completedChapterIds: [],
        bestQuizScore: 0,
        quizTotal: 0,
        lastVisitedAt: new Date().toISOString(),
        displayTitle: currentDisplayTitle,
      }
      const prevBest = Number(existing.bestQuizScore) || 0
      const nextBest = Math.min(safeTotal, Math.max(prevBest, safeScore))
      return sanitizeSubjectProgress({
        ...safePrev,
        [currentSlug]: {
          ...existing,
          bestQuizScore: nextBest,
          quizTotal: safeTotal,
          displayTitle: currentDisplayTitle,
        },
      })
    })
  }

  const currentProgress = subjectProgress?.[currentSlug] || {
    completedChapterIds: [],
    bestQuizScore: 0,
    quizTotal: 0,
    lastVisitedAt: '',
  }
  const chaptersCount = Array.isArray(profile.chapters) ? profile.chapters.length : 0
  const completedChaptersCount = Array.isArray(currentProgress.completedChapterIds)
    ? currentProgress.completedChapterIds.filter((id) =>
        profile.chapters.some((ch) => ch.id === id),
      ).length
    : 0
  const masteryPercent =
    chaptersCount > 0 ? Math.round((completedChaptersCount / chaptersCount) * 100) : 0
  const quizQuestionsCount = Array.isArray(profile.miniQuiz) ? profile.miniQuiz.length : 0
  const persistedQuizTotal = currentProgress.quizTotal || quizQuestionsCount

  const showRawDescriptorBadge =
    profile.rawSubject &&
    profile.rawSubject.toLowerCase() !== profile.displayTitle.toLowerCase()

  const nextTopics = buildRelatedTopicList(
    profile.relatedTopics,
    relatedSubjects,
    profile.rawSubject,
    profile.displayTitle,
  )

  const cleanedTrail = buildCleanedTrail(subjectTrail, profile.displayTitle)
  const previousTrailSubject =
    cleanedTrail.length > 0 ? cleanedTrail[cleanedTrail.length - 1] : ''
  const nextTrail = [...cleanedTrail, profile.displayTitle].slice(-8)
  const focusTargetUrl = returnSection
    ? `/#${encodeURIComponent(returnSection)}`
    : '/#home-section-focus'
  const focusTargetState = { returnSection: returnSection || 'home-section-focus' }
  const homeReturnLabel = fromHome === 'resume' ? 'Retour à l’accueil' : 'Retour au cockpit Accueil'
  const homeBreadcrumbLabel = fromHome === 'resume' ? 'Accueil' : 'Accueil · Focus'

  // Élément de retour principal partagé entre la barre supérieure et la barre inférieure
  function renderReturnControls(isBottom = false) {
    return (
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 w-100">
        <div className="d-flex flex-wrap align-items-center gap-2">
          {previousTrailSubject ? (
            <Link
              to={buildSubjectUrl(previousTrailSubject, {
                fromId: cleanFromId,
                homeOrigin: fromHome,
              })}
              state={{
                fromResource: fromResource || undefined,
                relatedSubjects,
                fromHome: fromHome || undefined,
                returnSection: returnSection || undefined,
                subjectTrail: cleanedTrail.slice(0, -1),
              }}
              className="btn-snow text-decoration-none subject-back-btn subject-origin-link"
            >
              <i className="bi bi-arrow-left" aria-hidden="true"></i>
              <span>Retour à « {previousTrailSubject} »</span>
            </Link>
          ) : cleanFromId ? (
            <Link
              to={`/ressources/${encodeURIComponent(cleanFromId)}`}
              state={fromResource ? { resource: fromResource } : undefined}
              className="btn-snow text-decoration-none subject-back-btn subject-origin-link"
            >
              <i className="bi bi-arrow-left" aria-hidden="true"></i>
              <span>
                {fromTitle ? `Retour à « ${fromTitle} »` : 'Retour à la ressource'}
              </span>
            </Link>
          ) : fromHome ? (
            <Link
              to={focusTargetUrl}
              state={focusTargetState}
              className="btn-snow text-decoration-none subject-back-btn subject-origin-link"
            >
              <i className="bi bi-arrow-left" aria-hidden="true"></i>
              <span>{homeReturnLabel}</span>
            </Link>
          ) : (
            <button
              type="button"
              className="btn-snow subject-back-btn"
              onClick={handleFallbackBack}
            >
              <i className="bi bi-arrow-left" aria-hidden="true"></i>
              <span>Retour</span>
            </button>
          )}

          {fromHome && (previousTrailSubject || cleanFromId) ? (
            <Link
              to={focusTargetUrl}
              state={focusTargetState}
              className="btn-glass text-decoration-none subject-back-btn"
            >
              <i className="bi bi-compass" aria-hidden="true"></i>
              <span>Cockpit Accueil</span>
            </Link>
          ) : null}

          <Link to="/ressources" className="btn-glass text-decoration-none subject-back-btn">
            <i className="bi bi-grid" aria-hidden="true"></i>
            <span>Catalogue des ressources</span>
          </Link>
        </div>

        {isBottom ? (
          <button
            type="button"
            className="btn-glass btn-sm subject-back-btn"
            onClick={() => {
              const prefersReduced =
                typeof window !== 'undefined' &&
                window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
              window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' })
            }}
          >
            <i className="bi bi-arrow-up" aria-hidden="true"></i>
            <span>Haut de page</span>
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="py-1">
      {/* Barre supérieure d'actions retour (résiliente à F5 via ?from= et ?fromHome=) */}
      <div className="subject-course-topbar mb-3">{renderReturnControls(false)}</div>

      {/* Fil d'Ariane accessible (gère Accueil Focus, ouvrage d'origine et pile de sujets) */}
      <nav aria-label="Fil d'Ariane" className="subject-breadcrumb mb-4">
        <ol className="subject-breadcrumb-list">
          {fromHome ? (
            <>
              <li>
                <Link
                  to={focusTargetUrl}
                  state={focusTargetState}
                  className="subject-breadcrumb-link"
                >
                  {homeBreadcrumbLabel}
                </Link>
              </li>
              <li className="subject-breadcrumb-item">
                <i className="bi bi-chevron-right subject-breadcrumb-sep" aria-hidden="true"></i>
                <Link to="/ressources" className="subject-breadcrumb-link">
                  Ressources
                </Link>
              </li>
            </>
          ) : (
            <li>
              <Link to="/ressources" className="subject-breadcrumb-link">
                Ressources
              </Link>
            </li>
          )}

          {cleanFromId ? (
            <li className="subject-breadcrumb-item">
              <i className="bi bi-chevron-right subject-breadcrumb-sep" aria-hidden="true"></i>
              <Link
                to={`/ressources/${encodeURIComponent(cleanFromId)}`}
                state={fromResource ? { resource: fromResource } : undefined}
                className="subject-breadcrumb-link"
              >
                {fromTitle || 'Ressource précédente'}
              </Link>
            </li>
          ) : null}

          {cleanedTrail.map((trailTopic, trailPos) => (
            <li key={`trail-${trailTopic}`} className="subject-breadcrumb-item">
              <i className="bi bi-chevron-right subject-breadcrumb-sep" aria-hidden="true"></i>
              <Link
                to={buildSubjectUrl(trailTopic, {
                  fromId: cleanFromId,
                  homeOrigin: fromHome,
                })}
                state={{
                  fromResource: fromResource || undefined,
                  relatedSubjects,
                  fromHome: fromHome || undefined,
                  returnSection: returnSection || undefined,
                  subjectTrail: cleanedTrail.slice(0, trailPos),
                }}
                className="subject-breadcrumb-link subject-trail-pill"
              >
                {trailTopic}
              </Link>
            </li>
          ))}

          <li className="subject-breadcrumb-item">
            <i className="bi bi-chevron-right subject-breadcrumb-sep" aria-hidden="true"></i>
            <span className="subject-breadcrumb-current" aria-current="page">
              {profile.displayTitle}
            </span>
          </li>
        </ol>
      </nav>

      {/* Hero Split : synthèse pédagogique & maîtrise à gauche + galerie multi-planches exportable à droite */}
      <section className="glass p-4 p-md-5 mb-4" aria-labelledby="subject-hero-title">
        <div className="row g-4 g-lg-5 align-items-center">
          <div className="col-12 col-lg-7 min-w-0">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              <span className="badge-categorie">
                <span className="badge-categorie-text">{profile.domainLabel}</span>
              </span>
              {profile.axisLabel ? (
                <span className="pill-cat">
                  <i className="bi bi-bullseye text-accent" aria-hidden="true"></i>
                  <span>{profile.axisLabel}</span>
                </span>
              ) : null}
              <span className="pill-cat">
                <i
                  className={`bi ${profile.isCurated ? 'bi-patch-check' : 'bi-cpu'} text-accent`}
                  aria-hidden="true"
                ></i>
                <span>{profile.isCurated ? 'Cours curé' : 'Cours structuré'}</span>
              </span>
              {showRawDescriptorBadge ? (
                <span className="pill-cat subject-raw-descriptor">
                  {`Descripteur : ${profile.rawSubject}`}
                </span>
              ) : null}
            </div>

            <h1
              ref={heroTitleRef}
              tabIndex={-1}
              id="subject-hero-title"
              className="subject-hero-title fw-bold mb-2"
            >
              {profile.displayTitle}
              {profile.qualifier ? (
                <span className="subject-hero-qualifier"> · {profile.qualifier}</span>
              ) : null}
            </h1>

            <p className="text-muted-skillup mb-4 subject-hero-summary">{profile.summary}</p>

            {/* Repères d'étude chiffrés */}
            <div className="subject-metrics-strip mb-3">
              <div className="glass-inner subject-metric-pill">
                <span className="subject-metric-label">Niveau</span>
                <span className="subject-metric-value">{profile.level}</span>
              </div>
              <div className="glass-inner subject-metric-pill">
                <span className="subject-metric-label">Temps conseillé</span>
                <span className="subject-metric-value tabular-nums">
                  {profile.estimatedDuration}
                </span>
              </div>
              <div className="glass-inner subject-metric-pill">
                <span className="subject-metric-label">Contenu du cours</span>
                <span className="subject-metric-value tabular-nums">
                  {`${chaptersCount} chapitres · ${profile.keyConcepts.length} notions`}
                </span>
              </div>
            </div>

            {/* Ruban de progression persistée (chapitres lus + meilleur score mini-quiz) */}
            <div className="glass-inner subject-course-progress mb-4">
              <div className="subject-course-progress-meter">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                  <span className="small fw-bold text-white">Maîtrise du cours</span>
                  <span className="small text-muted-skillup tabular-nums">
                    {`${completedChaptersCount}/${chaptersCount} chapitres · Meilleur quiz ${currentProgress.bestQuizScore}/${persistedQuizTotal || 4}`}
                  </span>
                </div>
                <div
                  className="subject-course-progress-track"
                  role="progressbar"
                  aria-valuenow={masteryPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progression du cours"
                >
                  <div
                    className="subject-course-progress-fill"
                    style={{ width: `${masteryPercent}%` }}
                  ></div>
                </div>
              </div>

              <div className="subject-course-progress-badges">
                <span className="badge-terminee tabular-nums">
                  <i className="bi bi-award" aria-hidden="true"></i>
                  <span>{`${masteryPercent}% lu`}</span>
                </span>
              </div>
            </div>

            {/* Doubles actions : Assistant IA contextuel + Recherche élargie catalogue */}
            <div className="d-flex flex-wrap align-items-center gap-2">
              <Link
                to="/assistant"
                state={{ initialPrompt: profile.aiPrompt }}
                className="btn-skillup text-decoration-none"
              >
                <i className="bi bi-stars" aria-hidden="true"></i>
                <span>Étudier ce sujet avec l&apos;IA</span>
              </Link>

              <Link
                to={`/ressources?q=${encodeURIComponent(profile.searchQuery)}`}
                className="btn-glass text-decoration-none"
              >
                <i className="bi bi-search" aria-hidden="true"></i>
                <span>Explorer dans le catalogue</span>
              </Link>
            </div>
          </div>

          {/* Galerie multi-planches SVG sécurisée dans <img> + export PNG / SVG */}
          <div className="col-12 col-lg-5">
            <div className="glass-inner p-3 subject-visual-card subject-visual-gallery">
              <div className="d-flex align-items-center justify-content-between gap-2">
                <span className="eyebrow">
                  {activePlate?.title || 'Visuel thématique'}
                </span>
                <span className="text-subtle-skillup small tabular-nums">
                  {gallery.length > 0
                    ? `${Math.max(
                        1,
                        gallery.findIndex((p) => p.id === activePlate?.id) + 1,
                      )}/${gallery.length} · 800 × 500`
                    : '800 × 500'}
                </span>
              </div>

              {activeVisualSrc ? (
                <div className="studio-image-frame subject-visual-stage">
                  <img
                    src={activeVisualSrc}
                    alt={
                      activePlate?.alt ||
                      `Illustration pédagogique pour ${profile.displayTitle}`
                    }
                    className="studio-image-preview"
                    width="800"
                    height="500"
                  />
                </div>
              ) : null}

              {activePlate?.caption ? (
                <p className="subject-visual-caption mb-0">{activePlate.caption}</p>
              ) : null}

              {/* Sélecteur de planches visuelles (Vue globale / Flux / Feuille de route) */}
              {gallery.length > 1 ? (
                <div
                  className="subject-visual-thumbs"
                  role="group"
                  aria-label="Planches visuelles du cours"
                >
                  {gallery.map((plate) => {
                    const isActivePlate = plate.id === activePlate?.id
                    return (
                      <button
                        key={plate.id}
                        type="button"
                        className={`subject-visual-thumb ${isActivePlate ? 'is-active' : ''}`}
                        aria-pressed={isActivePlate}
                        title={plate.title}
                        onClick={() => setSelectedPlateId(plate.id)}
                      >
                        <img
                          src={plate.dataUrl}
                          alt=""
                          aria-hidden="true"
                          className="subject-visual-thumb-img"
                          width="160"
                          height="100"
                        />
                        <span className="subject-visual-thumb-label">{plate.title}</span>
                      </button>
                    )
                  })}
                </div>
              ) : null}

              <div className="subject-visual-export-bar">
                <button
                  type="button"
                  className="btn-glass btn-sm subject-export-btn"
                  onClick={handleDownloadPng}
                  disabled={!activeCleanSvg || isExportingPng}
                >
                  <i className="bi bi-download" aria-hidden="true"></i>
                  <span>{isExportingPng ? 'Export PNG…' : 'Télécharger .png'}</span>
                </button>

                <button
                  type="button"
                  className="btn-glass btn-sm subject-export-btn"
                  onClick={() => downloadSvgFile(activeCleanSvg, exportTitle)}
                  disabled={!activeCleanSvg}
                >
                  <i className="bi bi-filetype-svg" aria-hidden="true"></i>
                  <span>.svg</span>
                </button>
              </div>

              {exportNotice ? (
                <div className="skillup-field-error mt-1" role="alert">
                  <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                  <span>{exportNotice}</span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Barre d'accès rapide aux sections du cours */}
      <nav aria-label="Sections du cours" className="glass-inner subject-course-nav mb-4">
        <a href="#subject-section-cours" className="subject-course-nav-link">
          <i className="bi bi-book" aria-hidden="true"></i>
          <span>Cours</span>
        </a>
        <a href="#subject-section-visuels" className="subject-course-nav-link">
          <i className="bi bi-bar-chart-steps" aria-hidden="true"></i>
          <span>Visuels &amp; Diagramme</span>
        </a>
        <a href="#subject-section-schema" className="subject-course-nav-link">
          <i className="bi bi-diagram-3" aria-hidden="true"></i>
          <span>Schéma interactif</span>
        </a>
        <a href="#subject-section-quiz-memo" className="subject-course-nav-link">
          <i className="bi bi-patch-question" aria-hidden="true"></i>
          <span>Mini-Quiz &amp; Mémo</span>
        </a>
        <a href="#subject-section-ressources" className="subject-course-nav-link">
          <i className="bi bi-journals" aria-hidden="true"></i>
          <span>Sujets &amp; Ouvrages</span>
        </a>
      </nav>

      {/* 1. Chapitres de cours structurés */}
      <SubjectCourseChapters
        key={`${profile.slug}-chapters`}
        chapters={profile.chapters}
        subjectTitle={profile.displayTitle}
        completedChapterIds={currentProgress.completedChapterIds}
        onToggleChapterComplete={handleToggleChapterComplete}
      />

      {/* 2. Notions fondamentales du sujet */}
      <section className="mb-4" aria-labelledby="subject-concepts-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 id="subject-concepts-heading" className="h5 fw-bold mb-0">
            Notions fondamentales à maîtriser
          </h2>
          <span className="text-muted-skillup small">
            {`Synthèse de référence pour « ${profile.displayTitle} »`}
          </span>
        </div>

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">
          {profile.keyConcepts.map((concept, pos) => (
            <div className="col" key={concept.id}>
              <article className="glass-inner p-3 h-100 subject-concept-card">
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span className="subject-concept-index tabular-nums">
                    {String(pos + 1).padStart(2, '0')}
                  </span>
                  <i className="bi bi-lightning-charge text-accent" aria-hidden="true"></i>
                </div>
                <h3 className="h6 fw-bold mb-1">{concept.term}</h3>
                <p className="text-muted-skillup small mb-0">{concept.summary}</p>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Diagramme de flux / architecture / comparatif */}
      <SubjectFlowDiagram
        key={`${profile.slug}-flow`}
        flowDiagram={profile.flowDiagram}
        subjectTitle={profile.displayTitle}
      />

      {/* 4. Schéma conceptuel interactif à 4 pôles + simulation pas-à-pas */}
      <SubjectConceptDiagram key={profile.slug} profile={profile} />

      {/* 5. Parcours d'apprentissage (--mint) & Points de vigilance (--accent) */}
      <section className="row g-4 mb-4" aria-label="Méthode d'étude et vigilance">
        <div className="col-12 col-lg-6">
          <div className="glass p-4 h-100">
            <div className="eyebrow mb-1">Méthode progressive</div>
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2">
              <i className="bi bi-check2-circle subject-mint-icon" aria-hidden="true"></i>
              <span>Étapes d&apos;apprentissage recommandées</span>
            </h2>

            <div className="studio-infog-steps">
              {profile.studySteps.map((step, pos) => (
                <div key={step.id} className="studio-infog-step subject-step-row">
                  <span className="studio-infog-step-num is-mint tabular-nums">
                    {String(pos + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="fw-bold small">{step.title}</div>
                    {step.detail ? (
                      <p className="text-muted-skillup small mb-0 mt-1">{step.detail}</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="glass p-4 h-100">
            <div className="eyebrow mb-1">Réflexes qualité</div>
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2">
              <i className="bi bi-exclamation-circle text-accent" aria-hidden="true"></i>
              <span>Points de vigilance</span>
            </h2>

            <ul className="subject-pitfalls-list mb-0">
              {profile.pitfalls.map((pitfall, pitfallPos) => (
                <li key={`${profile.slug}-pitfall-${pitfallPos}`} className="subject-pitfall-item">
                  {pitfall}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 6. Compléments pédagogiques : Mini-Quiz interactif & Fiche Mémo */}
      <section
        id="subject-section-quiz-memo"
        className="row g-4 mb-5"
        aria-label="Compléments pédagogiques : Mini-Quiz et Fiche Mémo"
      >
        <div className="col-12 col-xl-6">
          <SubjectMiniQuiz
            key={`${profile.slug}-quiz`}
            questions={profile.miniQuiz}
            subjectTitle={profile.displayTitle}
            bestScore={currentProgress.bestQuizScore}
            bestTotal={currentProgress.quizTotal}
            onQuizComplete={handleQuizComplete}
          />
        </div>

        <div className="col-12 col-xl-6">
          <SubjectMemoCard
            key={`${profile.slug}-memo`}
            memoCard={profile.memoCard}
            subjectTitle={profile.displayTitle}
          />
        </div>
      </section>

      {/* 7. Sujets connexes imbriqués + Ouvrages associés Open Library */}
      <section id="subject-section-ressources" aria-labelledby="subject-resources-heading">
        {nextTopics.length > 0 ? (
          <div className="glass p-4 mb-4">
            <div className="eyebrow mb-1">Continuer l&apos;exploration</div>
            <h2 className="h5 fw-bold mb-3">Sujets connexes</h2>
            <div className="d-flex flex-wrap gap-2">
              {nextTopics.map((topic) => (
                <Link
                  key={topic}
                  to={buildSubjectUrl(topic, {
                    fromId: cleanFromId,
                    homeOrigin: fromHome,
                  })}
                  state={{
                    fromResource: fromResource || undefined,
                    relatedSubjects,
                    fromHome: fromHome || undefined,
                    returnSection: returnSection || undefined,
                    subjectTrail: nextTrail,
                  }}
                  className="glass-inner detail-subject-pill text-decoration-none"
                >
                  <span>{topic}</span>
                  <i className="bi bi-arrow-up-right small" aria-hidden="true"></i>
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
          <div>
            <div className="eyebrow mb-1">Catalogue Open Library</div>
            <h2 id="subject-resources-heading" className="h4 fw-bold mb-0">
              Documents &amp; ouvrages associés
            </h2>
          </div>

          <Link
            to={`/ressources?q=${encodeURIComponent(profile.searchQuery)}`}
            className="link-accent small text-decoration-none fw-semibold"
          >
            <span>Voir tout dans le catalogue</span>
            <i className="bi bi-arrow-right" aria-hidden="true"></i>
          </Link>
        </div>

        {isLoading ? (
          <Spinner message={`Recherche d'ouvrages sur « ${profile.displayTitle} »…`} />
        ) : error ? (
          <ErrorMessage
            variant="card"
            title="Open Library ne répond pas"
            message={error}
          />
        ) : resources.length === 0 ? (
          <EmptyState
            icon="bi-journal-bookmark"
            title="Aucun ouvrage direct trouvé"
            message={`Open Library n'a retourné aucun livre pour « ${profile.searchQuery} ». Tu peux explorer le catalogue ou interroger l'Assistant IA sur ce sujet.`}
          >
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <Link
                to="/assistant"
                state={{ initialPrompt: profile.aiPrompt }}
                className="btn-glass text-decoration-none"
              >
                <i className="bi bi-stars" aria-hidden="true"></i>
                <span>Étudier avec l&apos;IA</span>
              </Link>
              <Link to="/ressources" className="btn-glass text-decoration-none">
                <span>Parcourir le catalogue</span>
              </Link>
            </div>
          </EmptyState>
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xxl-4 g-4">
            {resources.map((resource) => (
              <div className="col" key={resource.id}>
                <ResourceCard
                  resource={resource}
                  headingLevel="h3"
                  isFavorite={isFavorite ? isFavorite(resource.id) : false}
                  onToggleFavorite={onToggleFavorite}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Barre inférieure d'actions retour + Haut de page */}
      <div className="glass subject-course-bottom-nav">{renderReturnControls(true)}</div>
    </div>
  )
}

const LocalizedSubjectDetailView = withLocalization(SubjectDetailView)

export default LocalizedSubjectDetailView

