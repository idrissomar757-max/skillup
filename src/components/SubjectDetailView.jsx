import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import SubjectCourseChapters from './SubjectCourseChapters.jsx'
import SubjectFlowDiagram from './SubjectFlowDiagram.jsx'
import SubjectConceptDiagram from './SubjectConceptDiagram.jsx'
import SubjectMiniQuiz from './SubjectMiniQuiz.jsx'
import SubjectMemoCard from './SubjectMemoCard.jsx'
import useLocalStorage from '../hooks/useLocalStorage.js'
import {
  getOpenLibraryErrorMessage,
  getSubjectResources,
} from '../services/openLibraryService.js'
import { EMPTY_LIST, STORAGE_KEYS } from '../utils/constants.js'
import {
  normalizeResource,
  normalizeWorkId,
  sanitizeSubjectProgress,
} from '../utils/helpers.js'
import { buildSubjectIllustrationSvg } from '../utils/subjectBuilder.js'
import { toUniqueTextList } from '../utils/textList.js'
import {
  downloadSvgAsPng,
  sanitizeSvgMarkup,
  svgToDataUrl,
} from '../utils/mediaExport.js'
import { useLanguage } from '../i18n/languageCore.js'
import {
  EMPTY_SUBJECT_PROGRESS,
  resolveSafeCourseProfile,
  buildSubjectUrl,
  buildCleanedTrail,
  buildRelatedTopicList,
} from '../utils/subjectDetailHelpers.js'
import SubjectResourcesSection from './subject/SubjectResourcesSection.jsx'
import SubjectHero from './subject/SubjectHero.jsx'

// Page complète de cours d'un sujet (sans 7e route, montée dans /ressources?fiche=...)
// Props : rawSubject, fromWorkId, fromHome, returnSection, subjectTrail, fromResource, relatedSubjects, isFavorite, onToggleFavorite
function SubjectDetailView({
  rawSubject,
  fromWorkId = '',
  fromHome = '',
  returnSection = '',
  subjectTrail = EMPTY_LIST,
  fromResource = null,
  relatedSubjects = EMPTY_LIST,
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
  const [retryCount, setRetryCount] = useState(0)
  const retriedSubjectRef = useRef('')
  const [isExportingPng, setIsExportingPng] = useState(false)
  const [exportNotice, setExportNotice] = useState('')

  function handleRetryResources() {
    retriedSubjectRef.current = profile.slug || '__retry__'
    setRetryCount((count) => count + 1)
  }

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
    if (!currentSlug || profile.isOffTopic || lastRecordedSlugRef.current === currentSlug) {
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
  }, [currentSlug, currentDisplayTitle, profile.isOffTopic, setSubjectProgress])

  // Charge les documents et ressources Open Library associés au sujet avec stratégie multi-paliers
  useEffect(() => {
    const controller = new AbortController()

    async function chargerRessourcesSujet() {
      setIsLoading(true)
      setError(null)
      const bypassCache = retriedSubjectRef.current === (profile.slug || '__retry__')
      try {
        const docs = await getSubjectResources({
          rawSubject: profile.rawSubject,
          query: profile.searchQuery,
          fallbackQuery: profile.fallbackQuery,
          limit: 8,
          signal: controller.signal,
          bypassCache,
        })
        if (controller.signal.aborted) {
          return
        }
        retriedSubjectRef.current = ''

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
  }, [profile.slug, profile.rawSubject, profile.searchQuery, profile.fallbackQuery, retryCount])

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
              <span>{`Retour à « ${previousTrailSubject} »`}</span>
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

  // Sujet hors des domaines couverts (ex. « Gardening ») : pas de fiche de cours générée
  if (profile.isOffTopic) {
    return (
      <div className="py-1">
        <div className="subject-course-topbar mb-3">{renderReturnControls(false)}</div>
        <section className="glass p-4 subject-offtopic" aria-labelledby="subject-hero-title">
          <h1
            ref={heroTitleRef}
            tabIndex={-1}
            id="subject-hero-title"
            className="h3 fw-bold mb-2"
          >
            {profile.displayTitle}
          </h1>
          <p className="text-muted-skillup mb-3">
            Pas de fiche de cours pour ce sujet : SkillUp ne couvre que les domaines de
            l&apos;informatique. Tu peux quand même chercher des ouvrages sur ce thème dans le
            catalogue.
          </p>
          <Link
            to={`/ressources?q=${encodeURIComponent(profile.displayTitle)}`}
            className="btn-skillup text-decoration-none"
          >
            <i className="bi bi-search" aria-hidden="true"></i>
            <span>Chercher des ouvrages sur ce sujet</span>
          </Link>
        </section>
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
      <SubjectHero
        activeCleanSvg={activeCleanSvg}
        activePlate={activePlate}
        activeVisualSrc={activeVisualSrc}
        chaptersCount={chaptersCount}
        completedChaptersCount={completedChaptersCount}
        currentProgress={currentProgress}
        exportNotice={exportNotice}
        exportTitle={exportTitle}
        gallery={gallery}
        handleDownloadPng={handleDownloadPng}
        heroTitleRef={heroTitleRef}
        isExportingPng={isExportingPng}
        masteryPercent={masteryPercent}
        persistedQuizTotal={persistedQuizTotal}
        profile={profile}
        setSelectedPlateId={setSelectedPlateId}
        showRawDescriptorBadge={showRawDescriptorBadge}
      />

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
              {toUniqueTextList(profile.pitfalls).map((pitfall) => (
                <li key={pitfall} className="subject-pitfall-item">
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
      <SubjectResourcesSection
        cleanFromId={cleanFromId}
        error={error}
        fromHome={fromHome}
        fromResource={fromResource}
        isFavorite={isFavorite}
        isLoading={isLoading}
        nextTopics={nextTopics}
        nextTrail={nextTrail}
        onRetry={handleRetryResources}
        onToggleFavorite={onToggleFavorite}
        profile={profile}
        relatedSubjects={relatedSubjects}
        resources={resources}
        returnSection={returnSection}
      />

      {/* Barre inférieure d'actions retour + Haut de page */}
      <div className="glass subject-course-bottom-nav">{renderReturnControls(true)}</div>
    </div>
  )
}

const LocalizedSubjectDetailView = withLocalization(SubjectDetailView)

export default LocalizedSubjectDetailView

