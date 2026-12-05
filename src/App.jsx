import { withLocalization } from './i18n/withLocalization.jsx'
import { Suspense, lazy, useEffect, useState } from 'react'
import { BrowserRouter, Link, Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import AnimatedBackground from './components/AnimatedBackground.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Spinner from './components/Spinner.jsx'
import EmptyState from './components/EmptyState.jsx'
import FocusIsland from './components/focus/FocusIsland.jsx'
import Home from './pages/Home.jsx'
import useLocalStorage from './hooks/useLocalStorage.js'
import useFocusTimer from './hooks/useFocusTimer.js'
import { STORAGE_KEYS, TASK_STATUS } from './utils/constants.js'
import { normalizeWorkId, sanitizeFavoris, sanitizeTaches } from './utils/helpers.js'
import { useLanguage } from './i18n/languageCore.js'
import { translateText } from './i18n/translations.js'

// Valeurs initiales stables au niveau module pour éviter tout ré-attachement inutile des listeners
const EMPTY_FAVORIS = []
const EMPTY_TACHES = []

// Thème autorisé : « dark » (par défaut) ou « light »
const sanitizeTheme = (value) => (value === 'light' ? 'light' : 'dark')

// Chargement différé (code-splitting) des routes secondaires
const Resources = lazy(() => import('./pages/Resources.jsx'))
const ResourceDetail = lazy(() => import('./pages/ResourceDetail.jsx'))
const Favorites = lazy(() => import('./pages/Favorites.jsx'))
const Revisions = lazy(() => import('./pages/Revisions.jsx'))
const Assistant = lazy(() => import('./pages/Assistant.jsx'))

// Coordonnées du motif décoratif « Marches » (3 barres montantes répétées, opacité 6 %)
const PATTERN_COLS = [0, 1, 2, 3, 4, 5, 6, 7, 8]
const PATTERN_ROWS = [0, 1, 2, 3]

// Remet le défilement en haut de page à chaque changement de route (sauf cible #ancre / returnSection)
function ScrollToTop() {
  const { pathname, hash, state } = useLocation()

  useEffect(() => {
    const hasTargetSection =
      Boolean(hash && hash.length > 1) ||
      Boolean(typeof state?.returnSection === 'string' && state.returnSection.trim())
    if (!hasTargetSection) {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash, state])

  return null
}

// Titre de l'onglet propre à chaque page (historique, favoris du navigateur, lecteurs d'écran)
const PAGE_TITLES = {
  '/': 'Accueil',
  '/ressources': 'Ressources',
  '/favoris': 'Mes favoris',
  '/revisions': 'Mes révisions',
  '/assistant': 'Assistant IA',
}

function PageTitle() {
  const { pathname } = useLocation()
  const { language } = useLanguage()

  useEffect(() => {
    const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
    const label = cleanPath.startsWith('/ressources/')
      ? 'Ressources'
      : PAGE_TITLES[cleanPath] || 'Page introuvable'
    document.title = `${translateText(label, language)} · SkillUp`
  }, [pathname, language])

  return null
}

function RouteErrorBoundary({ children }) {
  const { pathname } = useLocation()
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>
}

function App() {
  // Préférence de thème (sombre / clair) conservée dans le localStorage
  const [theme, setTheme] = useLocalStorage(STORAGE_KEYS.THEME, 'dark', sanitizeTheme)

  // Applique le thème à la page (attributs lus par le CSS et par Bootstrap)
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.bsTheme = theme
    root.style.colorScheme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#F5F6F8' : '#07080A')
  }, [theme])

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }

  // Persistance des favoris dans le localStorage avec validation de schéma (Module 2, 7.3)
  const [favoris, setFavoris] = useLocalStorage(
    STORAGE_KEYS.FAVORIS,
    EMPTY_FAVORIS,
    sanitizeFavoris,
  )

  // Persistance des tâches de révision dans le localStorage avec validation de schéma (Module 3, 7.3)
  const [taches, setTaches] = useLocalStorage(STORAGE_KEYS.TACHES, EMPTY_TACHES, sanitizeTaches)

  // Minuteur Focus : hook appelé ici, résultat passé en props à Home et à FocusIsland.
  // Il vit au niveau d'App, donc changer de page n'arrête pas le décompte.
  const focusTimer = useFocusTimer()

  // Alerte discrète en cas de saturation ou blocage du localStorage (QuotaExceededError)
  const [storageWarning, setStorageWarning] = useState('')

  useEffect(() => {
    function handleStorageQuotaError() {
      setStorageWarning(
        'Le stockage local du navigateur est saturé ou bloqué : tes dernières modifications risquent de ne pas être enregistrées.',
      )
    }

    window.addEventListener('skillup:storage-quota-error', handleStorageQuotaError)
    return () => window.removeEventListener('skillup:storage-quota-error', handleStorageQuotaError)
  }, [])

  // Ajout / retrait immuable d'un favori (normalisation + dédoublonnage insensible à la casse)
  function toggleFavorite(resource) {
    if (!resource || typeof resource !== 'object') {
      return
    }
    const normalizedId = normalizeWorkId(resource.id)
    if (!normalizedId) {
      return
    }
    const targetKey = normalizedId.toLowerCase()
    const cleanResource = sanitizeFavoris([resource])[0]

    setFavoris((prev) => {
      const existe = prev.some((f) => normalizeWorkId(f?.id).toLowerCase() === targetKey)
      if (existe) {
        return prev.filter((f) => normalizeWorkId(f?.id).toLowerCase() !== targetKey)
      }
      if (!cleanResource) {
        return prev
      }
      return [...prev, cleanResource]
    })
  }

  // Vérifie si une ressource est dans les favoris (comparaison normalisée insensible à la casse)
  function isFavorite(id) {
    const normalizedId = normalizeWorkId(id)
    if (!normalizedId) {
      return false
    }
    const targetKey = normalizedId.toLowerCase()
    return favoris.some((f) => normalizeWorkId(f?.id).toLowerCase() === targetKey)
  }

  // Ajout immuable d'une tâche normalisée avec unicité d'identifiant garantie (tableau 7.4)
  function addTask(nouvelleTache) {
    if (!nouvelleTache || typeof nouvelleTache !== 'object') {
      return
    }
    const cleanTask = sanitizeTaches([nouvelleTache])[0]
    if (!cleanTask) {
      return
    }
    const hasProvidedDueDate =
      nouvelleTache.dueDate !== undefined &&
      nouvelleTache.dueDate !== null &&
      String(nouvelleTache.dueDate).trim() !== ''
    if (hasProvidedDueDate && !cleanTask.dueDate) {
      return
    }

    setTaches((prevTaches) => {
      let candidateId = cleanTask.id
      if (prevTaches.some((t) => t.id === candidateId)) {
        const numericBase = /^\d+$/.test(candidateId) ? Number(candidateId) : NaN
        if (Number.isSafeInteger(numericBase)) {
          let nextNum = numericBase + 1
          while (prevTaches.some((t) => t.id === String(nextNum))) {
            nextNum += 1
          }
          candidateId = String(nextNum)
        } else {
          let suffix = 2
          while (prevTaches.some((t) => t.id === `${cleanTask.id}-${suffix}`)) {
            suffix += 1
          }
          candidateId = `${cleanTask.id}-${suffix}`
        }
      }
      return [...prevTaches, { ...cleanTask, id: candidateId }]
    })
  }

  // Bascule du statut d'une tâche (En cours <-> Terminée)
  function toggleTaskStatus(id) {
    setTaches((prevTaches) =>
      prevTaches.map((t) =>
        t.id === id
          ? {
              ...t,
              status:
                t.status === TASK_STATUS.TERMINEE
                  ? TASK_STATUS.EN_COURS
                  : TASK_STATUS.TERMINEE,
            }
          : t,
      ),
    )
  }

  // Suppression immuable d'une tâche
  function deleteTask(id) {
    setTaches((prevTaches) => prevTaches.filter((t) => t.id !== id))
  }

  // Modification du titre, de la description ou de l'échéance d'une tâche (données validées)
  function updateTask(id, changes) {
    setTaches((prevTaches) =>
      prevTaches.map((t) => {
        if (t.id !== id) {
          return t
        }
        const cleanTask = sanitizeTaches([{ ...t, ...changes, id: t.id, status: t.status }])[0]
        return cleanTask || t
      }),
    )
  }

  // « Annuler » après une suppression : remet la tâche à sa place d'origine
  function restoreTask(task, index) {
    const cleanTask = sanitizeTaches([task])[0]
    if (!cleanTask) {
      return
    }
    setTaches((prevTaches) => {
      if (prevTaches.some((t) => t.id === cleanTask.id)) {
        return prevTaches
      }
      const position = Math.min(Math.max(index, 0), prevTaches.length)
      return [...prevTaches.slice(0, position), cleanTask, ...prevTaches.slice(position)]
    })
  }

  // « Annuler » après le retrait d'un favori : le remet à sa place d'origine
  function restoreFavorite(resource, index) {
    const cleanResource = sanitizeFavoris([resource])[0]
    if (!cleanResource) {
      return
    }
    const targetKey = normalizeWorkId(cleanResource.id).toLowerCase()
    setFavoris((prev) => {
      if (prev.some((f) => normalizeWorkId(f?.id).toLowerCase() === targetKey)) {
        return prev
      }
      const position = Math.min(Math.max(index, 0), prev.length)
      return [...prev.slice(0, position), cleanResource, ...prev.slice(position)]
    })
  }

  return (
    <BrowserRouter>
      <ScrollToTop />
      <PageTitle />
      <div className="page-aura">
        {/* Arrière-plan animé global : faisceaux lumineux & constellation de particules */}
        <AnimatedBackground />

        {/* Motif décoratif « Marches » en coin haut-droit (section 9.3, ≥ 1200 px) */}
        <div className="brand-pattern" aria-hidden="true">
          <svg width="720" height="260" viewBox="0 0 720 260" fill="none">
            <g fill="currentColor" opacity="0.06">
              {PATTERN_ROWS.map((row) => {
                const offsetX = row % 2 === 1 ? 40 : 0
                const baseY = row * 80
                return PATTERN_COLS.map((col) => {
                  const baseX = col * 80 + offsetX
                  return (
                    <g key={`${row}-${col}`}>
                      <rect x={baseX + 14} y={baseY + 44} width="10" height="16" rx="5" />
                      <rect x={baseX + 30} y={baseY + 36} width="10" height="24" rx="5" />
                      <rect x={baseX + 46} y={baseY + 28} width="10" height="32" rx="5" />
                    </g>
                  )
                })
              })}
            </g>
          </svg>
        </div>

        {/* Grain subtil de texture sur fond sombre */}
        <div className="page-noise" aria-hidden="true"></div>

        <div className="page-content">
          {/* Lien d'évitement : visible seulement au clavier, saute la navigation */}
          <a href="#main-content" className="visually-hidden-focusable skip-link">
            Aller au contenu
          </a>

          {/* Navbar persistante : pilule flottante + barre d'onglets mobile (< 576 px) */}
          <Navbar theme={theme} onToggleTheme={toggleTheme} />

          {/* Pastille Focus visible sur les autres pages pendant une session */}
          <FocusIsland timer={focusTimer} />

          <main id="main-content" tabIndex={-1} className="container py-4 main-container">
            {storageWarning && (
              <div className="storage-warning-banner mb-3" role="alert">
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <i
                    className="bi bi-exclamation-circle fs-5 flex-shrink-0"
                    aria-hidden="true"
                  ></i>
                  <span>{storageWarning}</span>
                </div>
                <button
                  type="button"
                  className="storage-warning-close"
                  onClick={() => setStorageWarning('')}
                  aria-label="Fermer l'avertissement de stockage"
                  title="Fermer"
                >
                  <i className="bi bi-x-lg" aria-hidden="true"></i>
                </button>
              </div>
            )}

            {/* Les 6 routes de l'application (section 6) */}
            <RouteErrorBoundary>
              <Suspense fallback={<Spinner message="Chargement de la page…" />}>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <Home
                        favoris={favoris}
                        taches={taches}
                        onToggleStatus={toggleTaskStatus}
                        isFavorite={isFavorite}
                        onToggleFavorite={toggleFavorite}
                        focusTimer={focusTimer}
                      />
                    }
                  />
                  <Route
                    path="/ressources"
                    element={
                      <Resources isFavorite={isFavorite} onToggleFavorite={toggleFavorite} />
                    }
                  />
                  <Route
                    path="/ressources/:id"
                    element={
                      <ResourceDetail isFavorite={isFavorite} onToggleFavorite={toggleFavorite} />
                    }
                  />
                  <Route
                    path="/favoris"
                    element={
                      <Favorites
                        favoris={favoris}
                        isFavorite={isFavorite}
                        onToggleFavorite={toggleFavorite}
                        onRestoreFavorite={restoreFavorite}
                      />
                    }
                  />
                  <Route
                    path="/revisions"
                    element={
                      <Revisions
                        taches={taches}
                        onAddTask={addTask}
                        onToggleStatus={toggleTaskStatus}
                        onDeleteTask={deleteTask}
                        onUpdateTask={updateTask}
                        onRestoreTask={restoreTask}
                      />
                    }
                  />
                  <Route
                    path="/assistant"
                    element={<Assistant favoris={favoris} taches={taches} />}
                  />
                  {/* Filet de sécurité du routeur : une adresse inconnue n'affiche plus une page vide */}
                  <Route
                    path="*"
                    element={
                      <EmptyState
                        icon="bi-signpost-split"
                        title="Page introuvable"
                        message="Cette adresse ne correspond à aucune page de SkillUp."
                      >
                        <Link to="/" className="btn-snow">
                          <i className="bi bi-house" aria-hidden="true"></i>
                          <span>Retour à l'accueil</span>
                        </Link>
                      </EmptyState>
                    }
                  />
                </Routes>
              </Suspense>
            </RouteErrorBoundary>
          </main>
        </div>
      </div>
    </BrowserRouter>
  )
}

const LocalizedApp = withLocalization(App)

export default LocalizedApp
