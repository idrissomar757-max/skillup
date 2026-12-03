import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useLocalStorage from '../hooks/useLocalStorage.js'
import StatCard from '../components/StatCard.jsx'
import SkillUpLogo from '../components/SkillUpLogo.jsx'
import HomeFocusAnalytics from '../components/HomeFocusAnalytics.jsx'
import HomeMediaCarousel from '../components/HomeMediaCarousel.jsx'
import { DOMAINS, STORAGE_KEYS, TASK_STATUS } from '../utils/constants.js'
import {
  formatDate,
  formatRelativeDays,
  formatTodayFrench,
  getAssistantActivitySummary,
  getCoverUrl,
  getDaysUntil,
  getDueDateBreakdown,
  getProgress,
  getRecentFavorites,
  sanitizeSubjectProgress,
  getUpcomingTasks,
} from '../utils/helpers.js'

const EMPTY_SUBJECT_PROGRESS = {}
const SUBJECT_TITLE_FALLBACKS = {
  'artificial-intelligence': 'Artificial intelligence',
  'c-plus-plus': 'C++',
  'c-sharp': 'C#',
  'computer-science': 'Science informatique',
  css: 'CSS',
  html: 'HTML',
  javascript: 'JavaScript',
  sql: 'SQL',
  typescript: 'TypeScript',
  'web-development': 'Web development',
}

function getSubjectTitle(slug) {
  if (SUBJECT_TITLE_FALLBACKS[slug]) {
    return SUBJECT_TITLE_FALLBACKS[slug]
  }
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
}

// Domaines mis en avant dans la barre d'accès rapide de l'Accueil
const QUICK_DOMAINS = DOMAINS.filter((d) =>
  ['programming', 'javascript', 'databases', 'artificial intelligence'].includes(d.value),
)

// Chapitres de navigation rapide au scroll (inspirés de la vidéo Immersive)
const HOME_CHAPTERS = [
  { id: 'home-section-hero', num: '01', label: 'Accueil & Hero' },
  { id: 'home-section-dashboard', num: '02', label: 'Tableau de bord' },
  { id: 'home-section-focus', num: '03', label: 'Focus & Analytics' },
  { id: 'home-section-playground', num: '04', label: 'Playground IA' },
  { id: 'home-section-courses', num: '05', label: 'Cours populaires' },
  { id: 'home-section-faq', num: '06', label: 'FAQ & Studio' },
]

// Les 4 piliers pédagogiques sous le Hero (inspirés de la maquette Learnify)
const SKILLUP_PILLARS = [
  {
    uid: 'pillar-catalog',
    icon: 'bi-book-half',
    title: 'Catalogue Open Library',
    desc: 'Explore des milliers de livres techniques avec cache instantané.',
    to: '/ressources',
  },
  {
    uid: 'pillar-planner',
    icon: 'bi-calendar2-check',
    title: 'Apprends à ton rythme',
    desc: 'Organise tes révisions par échéance avec suivi temps réel.',
    to: '/revisions',
  },
  {
    uid: 'pillar-tutor',
    icon: 'bi-cpu',
    title: 'Tuteur IA Contextuel',
    desc: 'Pose tes questions reliées à tes favoris et à tes tâches.',
    to: '/assistant',
  },
  {
    uid: 'pillar-studio',
    icon: 'bi-collection-play',
    title: 'Studio 10 Formats',
    desc: 'Quiz, Flashcards, Audio, Schémas .png et Vidéos .webm HD.',
    to: '/assistant',
  },
]

// Anneau de progression SVG bicolore (Taste Rules bklit-ui-design : tokens CSS, useId, 1 couche décorative)
function HomeProgressRing({ pourcentage, terminees, enCours, total }) {
  const rawId = useId().replace(/:/g, '')
  const mintGradId = `ring-mint-${rawId}`
  const size = 84
  const strokeWidth = 8
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const clampedPct = total === 0 ? 0 : Math.min(100, Math.max(0, pourcentage))
  const completedLength = (clampedPct / 100) * circumference

  return (
    <div
      className="home-ring-wrap"
      role="img"
      aria-label={`Progression : ${clampedPct} % (${terminees} terminée${terminees > 1 ? 's' : ''} et ${enCours} en cours sur ${total})`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={mintGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--mint)" />
            <stop offset="100%" stopColor="var(--accent-500)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={strokeWidth}
        />
        {total > 0 && enCours > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--accent-500)"
            strokeOpacity="0.38"
            strokeWidth={strokeWidth}
          />
        )}
        {total > 0 && terminees > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${mintGradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${completedLength} ${circumference}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            className="home-ring-arc"
          />
        )}
      </svg>
      <div className="home-ring-center">
        <span className="home-ring-pct tabular-nums">{clampedPct}%</span>
        <span className="home-ring-sub tabular-nums">
          {terminees}/{total}
        </span>
      </div>
    </div>
  )
}

// Tuile miniature d'un favori récent avec repli couverture stylisée si image absente/en erreur
function HomeFavoriteTile({ resource }) {
  const [loadedUrl, setLoadedUrl] = useState(null)
  const [failedUrl, setFailedUrl] = useState(null)

  if (!resource || typeof resource !== 'object' || !resource.id) {
    return null
  }

  const coverUrl = getCoverUrl(resource.coverId, 'M')
  const imgError = Boolean(coverUrl) && failedUrl === coverUrl
  const imgLoaded = Boolean(coverUrl) && loadedUrl === coverUrl
  const showImage = Boolean(coverUrl) && !imgError

  return (
    <Link
      to={`/ressources/${encodeURIComponent(resource.id)}`}
      state={{ resource }}
      className="home-fav-tile"
      aria-label={`Voir les détails de ${resource.title} (${resource.author || 'Auteur inconnu'})`}
    >
      <div className="home-fav-cover">
        <div className="book-cover-fallback" aria-hidden="true">
          <span className="book-cover-fallback-title" translate="no">{resource.title}</span>
          <div className="book-cover-fallback-footer">
            <span className="book-cover-fallback-author" translate="no">{resource.author}</span>
            <span className="book-cover-fallback-dot"></span>
          </div>
        </div>
        {showImage && (
          <img
            key={coverUrl}
            src={coverUrl}
            alt={`Couverture de ${resource.title}`}
            translate="no"
            className={`resource-cover-img ${imgLoaded ? 'is-loaded' : ''}`}
            loading="lazy"
            decoding="async"
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth > 1 && e.currentTarget.naturalHeight > 1) {
                setLoadedUrl(coverUrl)
              } else {
                setFailedUrl(coverUrl)
              }
            }}
            onError={() => setFailedUrl(coverUrl)}
          />
        )}
      </div>
      {resource.category && (
        <span className="home-fav-category text-truncate">{resource.category}</span>
      )}
        <span className="home-fav-title" title={resource.title} translate="no">
        {resource.title}
      </span>
      <span className="text-subtle-skillup text-truncate" translate="no">
        {resource.author}
        {resource.year ? ` · ${resource.year}` : ''}
      </span>
    </Link>
  )
}

// Détermine la classe et l'icône du badge d'échéance selon l'urgence (3 niveaux)
function getTaskUrgencyBadge(days) {
  if (days !== null && days < 0) {
    return {
      className: 'badge-en-retard tabular-nums flex-shrink-0',
      icon: 'bi-exclamation-circle-fill',
      showDot: false,
    }
  }
  if (days !== null && days <= 1) {
    return {
      className: 'badge-en-cours tabular-nums flex-shrink-0',
      icon: null,
      showDot: true,
    }
  }
  return {
    className: 'badge-echeance-calme tabular-nums flex-shrink-0',
    icon: 'bi-clock',
    showDot: false,
  }
}

// Page d'accueil SkillUp : présentation, aperçu d'activité, révisions et outils d'apprentissage.
function Home({
  favoris = [],
  taches = [],
  onToggleStatus,
  isFavorite,
  onToggleFavorite,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const focusControllerRef = useRef(null)
  const [subjectProgress] = useLocalStorage(
    STORAGE_KEYS.SUBJECT_PROGRESS,
    EMPTY_SUBJECT_PROGRESS,
    sanitizeSubjectProgress,
  )
  const [quickQuery, setQuickQuery] = useState('')
  const [referenceDate, setReferenceDate] = useState(() => new Date())
  const [assistantSummary, setAssistantSummary] = useState(() => getAssistantActivitySummary())
  const [activeChapterId, setActiveChapterId] = useState(HOME_CHAPTERS[0].id)

  // Rafraîchit la date du jour (si minuit est passé) et le résumé Assistant au retour sur l'onglet
  useEffect(() => {
    function handleRefreshContext() {
      if (document.visibilityState && document.visibilityState !== 'visible') {
        return
      }
      const now = new Date()
      setReferenceDate((prev) => {
        if (
          prev.getFullYear() !== now.getFullYear() ||
          prev.getMonth() !== now.getMonth() ||
          prev.getDate() !== now.getDate()
        ) {
          return now
        }
        return prev
      })
      setAssistantSummary(getAssistantActivitySummary())
    }

    document.addEventListener('visibilitychange', handleRefreshContext)
    window.addEventListener('storage', handleRefreshContext)
    return () => {
      document.removeEventListener('visibilitychange', handleRefreshContext)
      window.removeEventListener('storage', handleRefreshContext)
    }
  }, [])

  // Navigation de retour ciblée vers une section (ex. /#home-section-focus ou location.state.returnSection)
  useEffect(() => {
    const rawHash = location.hash ? location.hash.replace(/^#/, '') : ''
    let decodedHash = ''
    if (rawHash) {
      try {
        decodedHash = decodeURIComponent(rawHash).trim()
      } catch {
        decodedHash = rawHash.trim()
      }
    }
    const stateSection =
      typeof location.state?.returnSection === 'string'
        ? location.state.returnSection.trim()
        : ''
    const targetId = decodedHash || stateSection
    if (!targetId) {
      return undefined
    }

    const rafId = window.requestAnimationFrame(() => {
      const target = document.getElementById(targetId)
      if (!target) {
        return
      }
      if (HOME_CHAPTERS.some((ch) => ch.id === targetId)) {
        setActiveChapterId(targetId)
      }
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
      target.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [location.hash, location.state])

  // Observation du défilement pour mettre à jour le chapitre actif dans le rail de navigation
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return undefined
    }
    const sectionElements = HOME_CHAPTERS.map((ch) => document.getElementById(ch.id)).filter(
      Boolean,
    )
    if (sectionElements.length === 0) {
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target?.id) {
            setActiveChapterId(entry.target.id)
            break
          }
        }
      },
      { threshold: 0.22, rootMargin: '-80px 0px -45% 0px' },
    )

    for (const el of sectionElements) {
      observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  const todayLabel = formatTodayFrench(referenceDate)
  const { terminees, total, pourcentage } = getProgress(taches)
  const upcomingTasks = getUpcomingTasks(taches, 3)
  const breakdown = getDueDateBreakdown(taches, referenceDate)
  const recentFavorites = getRecentFavorites(favoris, 3)
  const resumeSubject = Object.entries(subjectProgress || {}).reduce((latest, [slug, entry]) => {
    const visitedAt = Date.parse(entry?.lastVisitedAt || '')
    if (!Number.isFinite(visitedAt) || (latest && visitedAt <= latest.visitedAt)) {
      return latest
    }
    return {
      slug,
      title: entry.displayTitle || getSubjectTitle(slug),
      progress: entry,
      visitedAt,
    }
  }, null)

  const nextTask = upcomingTasks[0] || null
  const nextTaskDays = nextTask ? getDaysUntil(nextTask.dueDate, referenceDate) : null
  const nextTaskRelativeLabel = formatRelativeDays(nextTaskDays)
  const isNextTaskOverdue = nextTaskDays !== null && nextTaskDays < 0
  const isNextTaskImminent = nextTaskDays !== null && nextTaskDays >= 0 && nextTaskDays <= 1

  let deadlinePrefix = 'Prochaine échéance :'
  if (isNextTaskOverdue) {
    deadlinePrefix = 'Échéance dépassée :'
  } else if (isNextTaskImminent) {
    deadlinePrefix = 'Échéance imminente :'
  }

  // Pourcentages de la barre segmentée bicolore avec largeur minimale garantie si un segment est > 0
  let enCoursWidth = 0
  let termineesWidth = 0
  if (total > 0) {
    if (breakdown.enCours === 0) {
      enCoursWidth = 0
      termineesWidth = 100
    } else if (breakdown.terminees === 0) {
      enCoursWidth = 100
      termineesWidth = 0
    } else {
      const rawEnCours = Math.round((breakdown.enCours / total) * 100)
      enCoursWidth = Math.min(96, Math.max(4, rawEnCours))
      termineesWidth = 100 - enCoursWidth
    }
  }

  // Pourcentages relatifs des 3 horizons d'échéance (rapportés aux tâches en cours)
  const enRetardRatio =
    breakdown.enCours === 0 ? 0 : Math.round((breakdown.enRetard / breakdown.enCours) * 100)
  const cetteSemaineRatio =
    breakdown.enCours === 0 ? 0 : Math.round((breakdown.cetteSemaine / breakdown.enCours) * 100)
  const plusTardRatio =
    breakdown.enCours === 0 ? 0 : Math.round((breakdown.plusTard / breakdown.enCours) * 100)

  // Soumission de la barre de recherche rapide vers le catalogue /ressources?q=...
  function handleQuickSearchSubmit(event) {
    event.preventDefault()
    const clean = quickQuery.trim()
    if (clean) {
      navigate(`/ressources?q=${encodeURIComponent(clean)}`)
    } else {
      navigate('/ressources')
    }
  }

  // Navigation fluide vers un chapitre au clic sur le rail de chapitres
  function handleJumpToChapter(chapterId) {
    setActiveChapterId(chapterId)
    const target = document.getElementById(chapterId)
    if (target) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
      target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
    }
  }

  // Clic sur "Session Focus ▶" dans le Hero : descend vers le Cockpit Focus et démarre le minuteur sans remontage
  function handleLaunchFocusSession() {
    focusControllerRef.current?.focusAndStart()
    handleJumpToChapter('home-section-focus')
  }

  const totalTasksSubtitle =
    total === 0
      ? 'aucune tâche créée'
      : breakdown.enCours === 0
        ? 'tout est terminé'
        : `${breakdown.enCours} en cours`

  const upcomingFooterLabel =
    breakdown.enCours === 0
      ? 'Aucune tâche en attente'
      : `${breakdown.enCours} tâche${breakdown.enCours > 1 ? 's' : ''} en cours · triée${breakdown.enCours > 1 ? 's' : ''} par échéance`

  const quickQuizPrompt = nextTask
    ? `/quiz ${nextTask.title}`
    : '/expliquer Les fondamentaux de React'

  return (
    <div className="home-immersive-wrap">
      {/* Faisceau lumineux diagonal et grille perspective (inspirés de la vidéo Gcore AI) */}
      <div className="home-diagonal-beam" aria-hidden="true"></div>
      <div className="home-grid-backdrop" aria-hidden="true"></div>

      {/* Rail horizontal de navigation rapide par chapitres au scroll (◇ 01 à ◇ 06) */}
      <nav aria-label="Chapitres de la page d'accueil" className="home-chapter-rail mb-4">
        {HOME_CHAPTERS.map((chapterItem) => {
          const isCurrent = activeChapterId === chapterItem.id
          return (
            <button
              key={chapterItem.id}
              type="button"
              className={`home-chapter-pill ${isCurrent ? 'is-active' : ''}`}
              onClick={() => handleJumpToChapter(chapterItem.id)}
              aria-current={isCurrent ? 'location' : undefined}
            >
              <span className="home-chapter-diamond" aria-hidden="true">
                ◇
              </span>
              <span className="tabular-nums fw-bold">{chapterItem.num}</span>
              <span>{chapterItem.label}</span>
            </button>
          )
        })}
      </nav>

      {/* ◇ 01 · Présentation et aperçu de l'activité */}
      <section
        id="home-section-hero"
        aria-label="Présentation et résumé en temps réel"
        className="home-hero-section mb-5"
      >
        <div className="row g-4 align-items-center">
          {/* Colonne gauche éditoriale */}
          <div className="col-12 col-lg-7">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="home-chapter-tag">
                <span className="home-chapter-diamond" aria-hidden="true">
                  ◇
                </span>
                <span className="tabular-nums">01</span>
                <span>· COCKPIT PÉDAGOGIQUE</span>
              </span>
              <span className="eyebrow">· {todayLabel}</span>
            </div>

            <h1 className="page-title mb-2">Ton tableau de bord</h1>
            <p className="home-hero-display mb-3">
              Développe tes compétences.{' '}
              <span className="home-hero-accent">Propulse ton avenir.</span>
            </p>
            <p className="page-subtitle mb-3" style={{ maxWidth: '580px' }}>
              Explore des milliers d&apos;ouvrages Open Library, maîtrise tes échéances de révision
              et transforme tes cours en quiz, schémas et capsules vidéo avec l&apos;Assistant IA.
            </p>

            {nextTask && (
              <div className="mb-3">
                <Link
                  to="/revisions"
                  state={{ filter: TASK_STATUS.EN_COURS }}
                  className={`glass-inner next-deadline-pill text-decoration-none ${isNextTaskOverdue ? 'is-overdue' : isNextTaskImminent ? 'is-imminent' : ''}`}
                >
                  <span className="d-inline-flex align-items-center gap-2 min-w-0">
                    {isNextTaskOverdue ? (
                      <i
                        className="bi bi-exclamation-triangle-fill text-accent flex-shrink-0"
                        aria-hidden="true"
                      ></i>
                    ) : isNextTaskImminent ? (
                      <span
                        className="status-dot-amber is-pulsing flex-shrink-0"
                        aria-hidden="true"
                      ></span>
                    ) : (
                      <span
                        className="legend-dot"
                        style={{ backgroundColor: 'var(--accent-500)' }}
                        aria-hidden="true"
                      ></span>
                    )}
                    <span className="text-muted-skillup flex-shrink-0">{deadlinePrefix}</span>
                    <span
                      className="text-truncate fw-bold"
                      style={{ maxWidth: 'min(220px, 55vw)' }}
                    >
                      {nextTask.title}
                    </span>
                  </span>
                  {nextTaskRelativeLabel && (
                    <span className="next-deadline-badge tabular-nums">
                      {nextTaskRelativeLabel}
                    </span>
                  )}
                </Link>
              </div>
            )}

            {/* Boutons d'action améliorés (Style Learnify : Explorer ↗ + Session Focus ▶ + Nouvelle tâche) */}
            <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
              <Link to="/ressources" className="btn-skillup btn-hero-glow btn-mobile-full">
                <span>Explorer les ressources</span>
                <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
              </Link>
              <button
                type="button"
                className="btn-glass btn-hero-play btn-mobile-full"
                onClick={handleLaunchFocusSession}
              >
                <span className="home-play-dot" aria-hidden="true">
                  <i className="bi bi-play-fill"></i>
                </span>
                <span>Session Focus</span>
              </button>
              <Link to="/revisions" className="btn-snow btn-mobile-full">
                <i className="bi bi-plus-lg" aria-hidden="true"></i>
                <span>Nouvelle tâche</span>
              </Link>
            </div>

          </div>

          {/* Reprise du sujet le plus récemment consulté */}
          <div className="col-12 col-lg-5">
            <section
              className="glass p-4 h-100 d-flex flex-column"
              aria-labelledby="home-resume-heading"
            >
              <div className="d-flex align-items-center gap-3 mb-4">
                <span className="stat-icon-badge flex-shrink-0" aria-hidden="true">
                  <i className="bi bi-book-half"></i>
                </span>
                <div className="min-w-0">
                  <div className="eyebrow mb-1">PARCOURS</div>
                  <h2 id="home-resume-heading" className="h4 fw-bold mb-0">
                    Reprendre mon apprentissage
                  </h2>
                </div>
              </div>
              {resumeSubject ? (
                <>
                  <div className="mb-3">
                    <div className="small text-muted-skillup mb-1">Dernier sujet consulté</div>
                    <div className="h3 fw-bold text-white text-break mb-0">{resumeSubject.title}</div>
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-3 text-subtle-skillup small mb-4">
                    <span className="d-inline-flex align-items-center gap-1">
                      <i className="bi bi-check2-circle text-accent" aria-hidden="true"></i>
                      <span>
                        {resumeSubject.progress.completedChapterIds.length} chapitre
                        {resumeSubject.progress.completedChapterIds.length > 1 ? 's' : ''} terminé
                        {resumeSubject.progress.completedChapterIds.length > 1 ? 's' : ''}
                      </span>
                    </span>
                    {resumeSubject.progress.quizTotal > 0 && (
                      <span className="d-inline-flex align-items-center gap-1">
                        <i className="bi bi-patch-check text-accent" aria-hidden="true"></i>
                        <span>
                          Meilleur quiz : {resumeSubject.progress.bestQuizScore}/
                          {resumeSubject.progress.quizTotal}
                        </span>
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/ressources?sujet=${encodeURIComponent(resumeSubject.title)}&fromHome=resume`}
                    state={{ returnSection: 'home-section-hero' }}
                    className="btn-skillup mt-auto text-decoration-none"
                  >
                    <span>Reprendre ce sujet</span>
                    <i className="bi bi-arrow-right" aria-hidden="true"></i>
                  </Link>
                </>
              ) : (
                <div className="home-empty-box my-auto">
                  <span className="home-empty-icon" aria-hidden="true">
                    <i className="bi bi-journal-bookmark"></i>
                  </span>
                  <p className="text-muted-skillup small mb-3">
                    Ton dernier sujet apparaîtra ici après ta première visite.
                  </p>
                  <Link to="/ressources" className="btn-glass btn-sm-pill text-decoration-none">
                    <i className="bi bi-search" aria-hidden="true"></i>
                    <span>Explorer les ressources</span>
                  </Link>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Bandeau des 4 Piliers SkillUp sous le Hero (inspiré de la barre 4 icônes de Learnify) */}
        <div className="glass home-pillars-strip mt-4">
          <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">
            {SKILLUP_PILLARS.map((pillarItem) => (
              <div className="col" key={pillarItem.uid}>
                <Link to={pillarItem.to} className="home-pillar-item">
                  <span className="home-pillar-icon" aria-hidden="true">
                    <i className={`bi ${pillarItem.icon}`}></i>
                  </span>
                  <div className="min-w-0">
                    <div className="small fw-bold text-white">{pillarItem.title}</div>
                    <div className="text-subtle-skillup">{pillarItem.desc}</div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ◇ 02 · TABLEAU DE BORD ANALYTIQUE (Recherche rapide + Bento 3 colonnes) */}
      <section id="home-section-dashboard" aria-label="Tableau de bord analytique" className="mb-5">
        <div className="home-chapter-tag mb-2">
          <span className="home-chapter-diamond" aria-hidden="true">
            ◇
          </span>
          <span className="tabular-nums">02</span>
          <span>· TON TABLEAU DE BORD &amp; SUIVI</span>
        </div>

        {/* Barre d'accès rapide au catalogue Open Library + puces de domaines directs */}
        <div className="glass home-quick-bar mb-4">
          <form
            onSubmit={handleQuickSearchSubmit}
            className="home-quick-form"
            role="search"
            aria-label="Recherche rapide dans le catalogue"
          >
            <i className="bi bi-search text-muted-skillup flex-shrink-0" aria-hidden="true"></i>
            <label htmlFor="home-quick-search-input" className="visually-hidden">
              Rechercher un livre ou un sujet dans le catalogue Open Library
            </label>
            <input
              id="home-quick-search-input"
              type="search"
              className="home-quick-input"
              placeholder="Rechercher un livre ou un sujet…"
              aria-label="Recherche rapide dans le catalogue de ressources"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
            />
            <button type="submit" className="btn-skillup home-quick-submit">
              <span>Chercher</span>
              <i className="bi bi-arrow-right" aria-hidden="true"></i>
            </button>
          </form>

          <div className="home-quick-domains" aria-label="Domaines populaires">
            <span className="text-subtle-skillup small fw-semibold me-1 d-none d-sm-inline">
              Accès direct :
            </span>
            {QUICK_DOMAINS.map((domain) => (
              <Link
                key={domain.value}
                to={`/ressources?subject=${encodeURIComponent(domain.value)}`}
                className="home-domain-chip"
              >
                <span>{domain.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Aperçu statistique réel de l'activité (Module 5) */}
        <div className="row row-cols-2 row-cols-lg-4 g-3 g-md-4 mb-4">
          <div className="col">
            <StatCard
              icon="bi-heart-fill"
              value={favoris.length}
              label="Favoris"
              subtitle={favoris.length > 1 ? 'ressources enregistrées' : 'ressource enregistrée'}
              to="/favoris"
            />
          </div>
          <div className="col">
            <StatCard
              icon="bi-list-check"
              value={total}
              label="Tâches au total"
              subtitle={totalTasksSubtitle}
              to="/revisions"
              state={{ filter: 'toutes' }}
            />
          </div>
          <div className="col">
            <StatCard
              icon="bi-check-circle-fill"
              value={terminees}
              label="Tâches terminées"
              subtitle={`sur ${total} tâche${total > 1 ? 's' : ''}`}
              to="/revisions"
              state={{ filter: TASK_STATUS.TERMINEE }}
            />
          </div>
          <div className="col">
            <StatCard
              icon="bi-graph-up-arrow"
              value={`${pourcentage} %`}
              label="Progression"
              subtitle={`${terminees} / ${total} terminée${terminees > 1 ? 's' : ''}`}
              to="/revisions"
              state={{ filter: 'toutes' }}
              progress={pourcentage}
            />
          </div>
        </div>

        {/* Grille Bento 3 colonnes : prochaines tâches, répartition SVG, derniers favoris + Assistant IA */}
        <div className="row g-4">
          {/* Prochaines tâches en cours (3 max, triées par dueDate, cochables en 1 clic) */}
          <div className="col-12 col-xl-5">
            <section className="glass p-4 h-100 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                <h2 className="h5 fw-bold mb-0">Prochaines tâches</h2>
                <Link to="/revisions" className="link-accent small">
                  <span>Voir les révisions</span>
                  <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
                </Link>
              </div>

              {upcomingTasks.length === 0 ? (
                <div className="home-empty-box my-auto">
                  <span className="home-empty-icon" aria-hidden="true">
                    <i className="bi bi-check2-circle"></i>
                  </span>
                  <p className="text-muted-skillup small mb-3">
                    {total > 0 && breakdown.enCours === 0
                      ? 'Bravo ! Toutes tes tâches de révision sont terminées.'
                      : 'Aucune tâche en cours pour le moment.'}
                  </p>
                  <Link to="/revisions" className="btn-glass btn-sm-pill">
                    <i className="bi bi-plus-lg" aria-hidden="true"></i>
                    <span>Ajouter une tâche</span>
                  </Link>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {upcomingTasks.map((task) => {
                    const days = getDaysUntil(task.dueDate, referenceDate)
                    const relativeLabel = formatRelativeDays(days)
                    const formattedDueDate = formatDate(task.dueDate)
                    const urgency = getTaskUrgencyBadge(days)

                    return (
                      <div key={task.id} className="home-list-row align-items-start">
                        <div className="d-flex align-items-start gap-2 min-w-0 flex-grow-1">
                          {typeof onToggleStatus === 'function' && (
                            <label className="task-check-wrap mt-1 flex-shrink-0">
                              <input
                                type="checkbox"
                                className="task-checkbox"
                                checked={task.status === TASK_STATUS.TERMINEE}
                                onChange={() => onToggleStatus(task.id)}
                                aria-label={`Marquer « ${task.title} » comme terminée`}
                              />
                            </label>
                          )}
                          <div className="min-w-0 flex-grow-1">
                            <div className="fw-semibold text-truncate" translate="no">{task.title}</div>
                            {task.description && (
                              <div className="text-subtle-skillup text-truncate">
                                <span translate="no">{task.description}</span>
                              </div>
                            )}
                            {formattedDueDate && (
                              <div className="text-subtle-skillup tabular-nums mt-1 d-inline-flex align-items-center gap-1">
                                <i className="bi bi-calendar3" aria-hidden="true"></i>
                                <span>{formattedDueDate}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {relativeLabel && (
                          <span className={urgency.className}>
                            {urgency.showDot && (
                              <span className="status-dot-amber" aria-hidden="true"></span>
                            )}
                            {urgency.icon && (
                              <i className={`bi ${urgency.icon}`} aria-hidden="true"></i>
                            )}
                            <span>{relativeLabel}</span>
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="text-subtle-skillup tabular-nums mt-auto pt-3">
                {upcomingFooterLabel}
              </div>
            </section>
          </div>

          {/* Répartition des tâches et des échéances (Anneau SVG + barre segmentée + horizons proportionnels) */}
          <div className="col-12 col-md-6 col-xl-3">
            <section className="glass p-4 h-100 d-flex flex-column">
              <h2 className="h5 fw-bold mb-3">Répartition</h2>

              <div className="mb-3">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <HomeProgressRing
                    pourcentage={pourcentage}
                    terminees={breakdown.terminees}
                    enCours={breakdown.enCours}
                    total={total}
                  />
                  <div className="d-flex flex-column gap-2 min-w-0 flex-grow-1 small">
                    <Link
                      to="/revisions"
                      state={{ filter: TASK_STATUS.EN_COURS }}
                      className="home-legend-link"
                      aria-label={`Voir les tâches en cours : ${breakdown.enCours}`}
                    >
                      <span
                        className="legend-dot"
                        style={{ backgroundColor: 'var(--accent-500)' }}
                        aria-hidden="true"
                      ></span>
                      <span className="text-muted-skillup">En cours</span>
                      <strong className="ms-auto tabular-nums">{breakdown.enCours}</strong>
                    </Link>
                    <Link
                      to="/revisions"
                      state={{ filter: TASK_STATUS.TERMINEE }}
                      className="home-legend-link"
                      aria-label={`Voir les tâches terminées : ${breakdown.terminees}`}
                    >
                      <span
                        className="legend-dot"
                        style={{ backgroundColor: 'var(--mint)' }}
                        aria-hidden="true"
                      ></span>
                      <span className="text-muted-skillup">Terminées</span>
                      <strong className="ms-auto tabular-nums">{breakdown.terminees}</strong>
                    </Link>
                  </div>
                </div>

                <div
                  className="segmented-bar"
                  role="progressbar"
                  aria-label={`Répartition : ${breakdown.terminees} terminée${breakdown.terminees > 1 ? 's' : ''} et ${breakdown.enCours} en cours, soit ${pourcentage} %`}
                  aria-valuenow={pourcentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  {enCoursWidth > 0 && (
                    <div
                      className="segmented-bar-encours"
                      style={{ width: `${enCoursWidth}%`, minWidth: '6px' }}
                    ></div>
                  )}
                  {termineesWidth > 0 && (
                    <div
                      className="segmented-bar-terminees"
                      style={{ width: `${termineesWidth}%`, minWidth: '6px' }}
                    ></div>
                  )}
                </div>
              </div>

              <div className="home-divider pt-3 mt-1">
                <div className="eyebrow mb-2">Échéances en cours</div>
                <div className="d-flex flex-column gap-2">
                  <Link
                    to="/revisions"
                    state={{ filter: TASK_STATUS.EN_COURS, horizon: 'en_retard' }}
                    className="home-list-row home-horizon-row"
                    aria-label={`Échéances en retard : ${breakdown.enRetard} tâche${breakdown.enRetard > 1 ? 's' : ''} en cours`}
                  >
                    <div className="w-100">
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-muted-skillup small">En retard</span>
                        <span
                          className={`fw-bold tabular-nums ${breakdown.enRetard > 0 ? 'text-accent' : ''}`}
                        >
                          {breakdown.enRetard}
                        </span>
                      </div>
                      <div className="home-horizon-track" aria-hidden="true">
                        <div
                          className="home-horizon-fill is-overdue"
                          style={{ width: `${enRetardRatio}%` }}
                        ></div>
                      </div>
                    </div>
                  </Link>

                  <Link
                    to="/revisions"
                    state={{ filter: TASK_STATUS.EN_COURS, horizon: 'cette_semaine' }}
                    className="home-list-row home-horizon-row"
                    aria-label={`Échéances cette semaine : ${breakdown.cetteSemaine} tâche${breakdown.cetteSemaine > 1 ? 's' : ''} en cours`}
                  >
                    <div className="w-100">
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-muted-skillup small">Cette semaine</span>
                        <span className="fw-bold tabular-nums">{breakdown.cetteSemaine}</span>
                      </div>
                      <div className="home-horizon-track" aria-hidden="true">
                        <div
                          className="home-horizon-fill is-week"
                          style={{ width: `${cetteSemaineRatio}%` }}
                        ></div>
                      </div>
                    </div>
                  </Link>

                  <Link
                    to="/revisions"
                    state={{ filter: TASK_STATUS.EN_COURS, horizon: 'plus_tard' }}
                    className="home-list-row home-horizon-row"
                    aria-label={`Échéances plus tard : ${breakdown.plusTard} tâche${breakdown.plusTard > 1 ? 's' : ''} en cours`}
                  >
                    <div className="w-100">
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-muted-skillup small">Plus tard</span>
                        <span className="fw-bold tabular-nums">{breakdown.plusTard}</span>
                      </div>
                      <div className="home-horizon-track" aria-hidden="true">
                        <div
                          className="home-horizon-fill is-later"
                          style={{ width: `${plusTardRatio}%` }}
                        ></div>
                      </div>
                    </div>
                  </Link>
                </div>
              </div>

              <div className="text-subtle-skillup mt-auto pt-3">
                Calculé depuis tes tâches enregistrées
              </div>
            </section>
          </div>

          {/* Derniers favoris (grille adaptative 1/2/3) + raccourci Assistant IA connecté */}
          <div className="col-12 col-md-6 col-xl-4">
            <section className="glass p-4 h-100 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                <h2 className="h5 fw-bold mb-0">Derniers favoris</h2>
                <Link to="/favoris" className="link-accent small">
                  <span>Tout voir</span>
                  <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
                </Link>
              </div>

              {recentFavorites.length === 0 ? (
                <div className="home-empty-box my-auto mb-3">
                  <span className="home-empty-icon" aria-hidden="true">
                    <i className="bi bi-bookmark-heart"></i>
                  </span>
                  <p className="text-muted-skillup small mb-3">
                    Aucun favori enregistré pour le moment.
                  </p>
                  <Link to="/ressources" className="btn-glass btn-sm-pill">
                    <i className="bi bi-compass" aria-hidden="true"></i>
                    <span>Parcourir le catalogue</span>
                  </Link>
                </div>
              ) : (
                <div
                  className={`home-fav-grid home-fav-grid--count-${recentFavorites.length} is-count-${recentFavorites.length} mb-3`}
                >
                  {recentFavorites.map((resource) => (
                    <HomeFavoriteTile key={resource.id} resource={resource} />
                  ))}
                </div>
              )}

              <div className="glass-inner home-assistant-box mt-auto">
                <Link
                  to="/assistant"
                  state={
                    assistantSummary.lastConversation
                      ? { conversationId: assistantSummary.lastConversation.id }
                      : undefined
                  }
                  className="home-assistant-cta"
                >
                  <div className="d-flex align-items-center gap-3 min-w-0">
                    <SkillUpLogo size={36} />
                    <div className="min-w-0">
                      <div className="small fw-bold text-truncate">
                        {assistantSummary.lastConversation
                          ? assistantSummary.lastConversation.title
                          : 'Une question sur un cours ?'}
                      </div>
                      <div className="text-subtle-skillup text-truncate">
                        {assistantSummary.totalConversations > 0
                          ? `${assistantSummary.totalConversations} discussion${assistantSummary.totalConversations > 1 ? 's' : ''}${assistantSummary.totalArtifacts > 0 ? ` · ${assistantSummary.totalArtifacts} support${assistantSummary.totalArtifacts > 1 ? 's' : ''} Studio` : ' · Reprendre'}`
                          : "Demande à l'assistant IA & Studio"}
                      </div>
                    </div>
                  </div>
                  <i
                    className="bi bi-arrow-up-right text-accent flex-shrink-0"
                    aria-hidden="true"
                  ></i>
                </Link>

                <div className="home-assistant-quick">
                  <Link
                    to="/assistant"
                    state={{ initialPrompt: quickQuizPrompt }}
                    className="home-assistant-chip"
                  >
                    <i className="bi bi-patch-question" aria-hidden="true"></i>
                    <span className="text-truncate">
                      {nextTask ? `Quiz : ${nextTask.title}` : 'Quiz express IA'}
                    </span>
                  </Link>
                  <Link
                    to="/assistant"
                    state={{ initialPrompt: '/resumer ' }}
                    className="home-assistant-chip"
                  >
                    <i className="bi bi-card-text" aria-hidden="true"></i>
                    <span>/resumer</span>
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </div>
      </section>

      {/* ◇ 03 : Cockpit Focus Pomodoro, Analytics Bklit 7j, Radar Compétences & Flash-Quiz 60s */}
      <HomeFocusAnalytics
        favoris={favoris}
        taches={taches}
        referenceDate={referenceDate}
        onToggleStatus={onToggleStatus}
        controllerRef={focusControllerRef}
      />

      {/* ◇ 04, ◇ 05 & ◇ 06 : Playground IA, Cours Populaires & FAQ */}
      <HomeMediaCarousel
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
      />

      {/* Pied de page sobre et responsive */}
      <footer className="home-footer mt-4 pt-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-inline-flex align-items-center gap-2 text-subtle-skillup">
            <span className="status-dot-mint" aria-hidden="true"></span>
            <span>SkillUp · Tableau de bord pédagogique · Sauvegarde locale active</span>
          </div>
          <nav aria-label="Raccourcis de pied de page" className="d-flex flex-wrap gap-3">
            <Link to="/ressources" className="home-footer-link">
              Catalogue Open Library
            </Link>
            <Link to="/revisions" className="home-footer-link">
              Planificateur
            </Link>
            <Link to="/assistant" className="home-footer-link">
              Assistant &amp; Studio IA
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

const LocalizedHome = withLocalization(Home)

export default LocalizedHome

