import { withLocalization } from '../i18n/withLocalization.jsx'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import SearchBar from '../components/SearchBar.jsx'
import CategoryFilter from '../components/CategoryFilter.jsx'
import ResourceCard from '../components/ResourceCard.jsx'
import Spinner from '../components/Spinner.jsx'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import EmptyState from '../components/EmptyState.jsx'
import {
  classifyOpenLibraryError,
  getOpenLibraryErrorMessage,
  getOpenLibraryErrorTitle,
  getSavedSearch,
  isOpenLibraryLikelyDown,
  isOutageSimulated,
  SEARCH_SORTS,
  searchResources,
  getSearchTotal,
  hasMoreSearchPages,
} from '../services/openLibraryService.js'
import { DOMAINS } from '../utils/constants.js'
import { searchOfflineCatalog } from '../data/offlineCatalog.js'
import { normalizeResource } from '../utils/helpers.js'
import { useLanguage } from '../i18n/languageCore.js'
import { translateText } from '../i18n/translations.js'

const SubjectDetailView = lazy(() => import('../components/SubjectDetailView.jsx'))

// F2 : nombre de résultats par page et options de tri du catalogue (valeur '' = pertinence)
const PAGE_SIZE = 20
// Après 4 s sans réponse, le spinner indique qu'Open Library est lent.
// Après 8 s (la requête expire à 10 s), le catalogue de secours s'affiche en attendant.
// Une réponse lente mais réussie ne fait donc pas « sauter » la page (R-04).
const SLOW_NOTICE_MS = 4000
const SLOW_FALLBACK_MS = 8000
// Pendant une panne, Open Library est revérifié à cet intervalle (seulement si l'onglet est visible)
const AUTO_RECHECK_MS = 60000
const SORT_OPTIONS = [
  { value: '', label: 'Pertinence' },
  { value: 'new', label: 'Plus récents' },
  { value: 'old', label: 'Plus anciens' },
  { value: 'title', label: 'Titre (A → Z)' },
]

// Ajoute de nouveaux ouvrages à la liste sans doublon (clé React unique garantie)
function mergeUniqueResources(existing, docs, domaine) {
  const seenIds = new Set(existing.map((entry) => entry.id))
  const added = docs
    .map((doc) => normalizeResource(doc, domaine))
    .filter((entry) => {
      if (!entry.id || seenIds.has(entry.id)) {
        return false
      }
      seenIds.add(entry.id)
      return true
    })
  return [...existing, ...added]
}

// R-05 : « 20 sur 1 234 résultats » quand Open Library donne un total plus grand que la liste affichée
// Mot-clé entre guillemets selon la langue (mêmes guillemets que le compteur de résultats)
function quoteQuery(query, language) {
  if (language === 'en') {
    return `“${query}”`
  }
  if (language === 'ar') {
    return `«${query}»`
  }
  return `« ${query} »`
}

function formatResultsSummarySuffix(count, query, domainLabel, language, total = null) {
  const translatedDomain = domainLabel ? translateText(domainLabel, language) : ''
  const hasTotal = Number.isSafeInteger(total) && total > count
  const nounCount = hasTotal ? total : count
  const totalText = hasTotal ? total.toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US') : ''
  if (language === 'en') {
    const noun = nounCount === 1 ? 'result' : 'results'
    const totalPart = hasTotal ? ` of ${totalText}` : ''
    const queryPart = query ? ` for ${quoteQuery(query, language)}` : ''
    const domainPart = translatedDomain ? ` · ${translatedDomain}` : ''
    return `${totalPart} ${noun}${queryPart}${domainPart}`
  }
  if (language === 'ar') {
    const noun = nounCount >= 3 && nounCount <= 10 ? 'نتائج' : 'نتيجة'
    const totalPart = hasTotal ? ` من ${totalText}` : ''
    const queryPart = query ? ` لـ ${quoteQuery(query, language)}` : ''
    const domainPart = translatedDomain ? ` · ${translatedDomain}` : ''
    return `${totalPart} ${noun}${queryPart}${domainPart}`
  }
  const noun = nounCount > 1 ? 'résultats' : 'résultat'
  const totalPart = hasTotal ? ` sur ${totalText}` : ''
  const queryPart = query ? ` pour ${quoteQuery(query, language)}` : ''
  const domainPart = translatedDomain ? ` · ${translatedDomain}` : ''
  return `${totalPart} ${noun}${queryPart}${domainPart}`
}

function ResourcesCatalog({
  motCleSoumis,
  domaine,
  tri,
  rawSubject,
  matchedDomain,
  setSearchParams,
  isFavorite,
  onToggleFavorite,
}) {
  const { language } = useLanguage()

  // Brouillon de saisie couplé à l'URL courante : toute navigation externe (Navbar, Retour/Avancer)
  // resynchronise automatiquement le champ sans useEffect ni setState synchrone.
  const [draftState, setDraftState] = useState({ base: motCleSoumis, text: motCleSoumis })
  const [resources, setResources] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSlowLoading, setIsSlowLoading] = useState(false)
  // Erreur affichée : { title, message } choisis selon la cause (délai, 429, requête refusée, panne)
  const [error, setError] = useState(null)
  // Catalogue de secours affiché : '' (non), 'slow' (Open Library tarde) ou 'down' (Open Library en panne)
  const [offlineNotice, setOfflineNotice] = useState('')
  // Vrai tant que la requête Open Library continue en arrière-plan derrière le catalogue de secours
  const [isRefreshing, setIsRefreshing] = useState(false)
  // Origine des résultats de secours : 'saved' (visite précédente) ou 'catalog' (catalogue intégré)
  const [fallbackSource, setFallbackSource] = useState('catalog')
  const [settledKey, setSettledKey] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const retriedForKeyRef = useRef('')
  // F2 : pagination « Charger plus »
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  // R-05 : total annoncé par Open Library (null si inconnu, par exemple avec le catalogue de secours)
  const [total, setTotal] = useState(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState('')
  const loadMoreControllerRef = useRef(null)

  const motCle = draftState.base === motCleSoumis ? draftState.text : motCleSoumis
  const activeQueryKey = `${motCleSoumis}|${domaine}|${tri}`

  function handleRetry() {
    retriedForKeyRef.current = activeQueryKey
    setRetryCount((count) => count + 1)
  }

  // Normalise un ?subject= inconnu hors de l'URL pour garder le filtre et l'adresse cohérents
  useEffect(() => {
    if (rawSubject && !matchedDomain) {
      const params = {}
      if (motCleSoumis) {
        params.q = motCleSoumis
      }
      if (tri) {
        params.tri = tri
      }
      setSearchParams(params, { replace: true })
    }
  }, [rawSubject, matchedDomain, motCleSoumis, tri, setSearchParams])

  // Met à jour l'URL proprement sans conserver de paramètres vides
  function updateUrlFilters(nextQuery, nextSubject, replaceHistory = false, nextSort = tri) {
    const cleanQuery = (nextQuery || '').trim()
    const cleanSubject = (nextSubject || '').trim()
    const params = {}
    if (cleanQuery) {
      params.q = cleanQuery
    }
    if (cleanSubject) {
      params.subject = cleanSubject
    }
    if (nextSort) {
      params.tri = nextSort
    }
    setDraftState({ base: cleanQuery, text: cleanQuery })
    setSearchParams(params, { replace: replaceHistory })
  }

  function handleSearchSubmit() {
    updateUrlFilters(motCle, domaine)
  }

  function handleClearSearch() {
    const isAlreadyEmpty = !motCleSoumis
    updateUrlFilters('', domaine, isAlreadyEmpty)
  }

  // Conserve et combine le mot-clé saisi dans SearchBar même si l'étudiant n'a pas encore appuyé sur Entrée
  function handleDomainChange(nextDomain) {
    updateUrlFilters(motCle, nextDomain)
  }

  function handleResetAll() {
    updateUrlFilters('', '', false, '')
  }

  function handleSortChange(nextSort) {
    updateUrlFilters(motCleSoumis, domaine, false, nextSort)
  }

  // F2 : charge la page suivante et l'ajoute à la grille (une erreur n'efface pas les résultats)
  async function handleLoadMore() {
    const controller = new AbortController()
    loadMoreControllerRef.current = controller
    const nextPage = page + 1
    setIsLoadingMore(true)
    setLoadMoreError('')
    try {
      const docs = await searchResources({
        query: motCleSoumis,
        subject: domaine,
        sort: tri,
        page: nextPage,
        limit: PAGE_SIZE,
        signal: controller.signal,
      })
      if (controller.signal.aborted) {
        return
      }
      const knownTotal = getSearchTotal({ query: motCleSoumis, subject: domaine, sort: tri })
      setResources((prev) => mergeUniqueResources(prev, docs, domaine))
      setPage(nextPage)
      setTotal(knownTotal)
      setHasMore(
        hasMoreSearchPages({
          page: nextPage,
          pageSize: PAGE_SIZE,
          lastPageCount: docs.length,
          total: knownTotal,
        }),
      )
    } catch (err) {
      if (controller.signal.aborted || axios.isCancel(err)) {
        return
      }
      setLoadMoreError(getOpenLibraryErrorMessage(err, 'catalog'))
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingMore(false)
      }
    }
  }

  useEffect(() => {

    const controller = new AbortController()
    const currentKey = `${motCleSoumis}|${domaine}|${tri}`
    // Une nouvelle recherche annule un « Charger plus » en cours
    loadMoreControllerRef.current?.abort()

    // Résultats de secours : d'abord ceux enregistrés lors d'une visite précédente,
    // sinon les ouvrages du catalogue intégré qui correspondent (vide si aucun)
    const savedDocs = getSavedSearch({
      query: motCleSoumis,
      subject: domaine,
      sort: tri,
      limit: PAGE_SIZE,
    })
    const fallbackDocs =
      savedDocs || searchOfflineCatalog({ query: motCleSoumis, subject: domaine, sort: tri })
    let slowTimerId = null
    let slowNoticeTimerId = null

    function stopSlowTimers() {
      window.clearTimeout(slowTimerId)
      window.clearTimeout(slowNoticeTimerId)
      setIsSlowLoading(false)
    }

    // Affiche les résultats de secours ; renvoie false s'il n'y a rien pour cette recherche
    function showFallback(mode) {
      if (controller.signal.aborted || fallbackDocs.length === 0) {
        return false
      }
      setResources(mergeUniqueResources([], fallbackDocs, domaine))
      setFallbackSource(savedDocs ? 'saved' : 'catalog')
      setOfflineNotice(mode)
      setHasMore(false)
      setTotal(null)
      setError(null)
      setSettledKey(currentKey)
      setIsLoading(false)
      return true
    }

    async function chargerRessources() {
      setIsLoading(true)
      setIsSlowLoading(false)
      setError(null)
      setOfflineNotice('')
      setIsRefreshing(false)
      setPage(1)
      setHasMore(false)
      setTotal(null)
      setIsLoadingMore(false)
      setLoadMoreError('')

      // Panne connue : résultats de secours tout de suite, sans attendre l'expiration de la requête.
      // Sinon, ils n'apparaissent que si Open Library tarde à répondre.
      if (isOpenLibraryLikelyDown() && showFallback('down')) {
        setIsRefreshing(true)
      } else {
        slowNoticeTimerId = window.setTimeout(() => setIsSlowLoading(true), SLOW_NOTICE_MS)
        slowTimerId = window.setTimeout(() => {
          if (showFallback('slow')) {
            setIsRefreshing(true)
          }
        }, SLOW_FALLBACK_MS)
      }

      try {
        const docs = await searchResources({
          query: motCleSoumis,
          subject: domaine,
          sort: tri,
          limit: PAGE_SIZE,
          signal: controller.signal,
          bypassCache: retriedForKeyRef.current === currentKey,
        })
        if (controller.signal.aborted) {
          return
        }
        stopSlowTimers()
        retriedForKeyRef.current = ''
        // Filtrage des clés vides / non-/works/ et dédoublonnage pour garantir une key React unique
        const knownTotal = getSearchTotal({ query: motCleSoumis, subject: domaine, sort: tri })
        setResources(mergeUniqueResources([], docs, domaine))
        setTotal(knownTotal)
        setHasMore(
          hasMoreSearchPages({
            page: 1,
            pageSize: PAGE_SIZE,
            lastPageCount: docs.length,
            total: knownTotal,
          }),
        )
        setOfflineNotice('')
        setIsRefreshing(false)
        setSettledKey(currentKey)
        setIsLoading(false)
      } catch (err) {
        // Requête annulée (nouvelle recherche en cours) : ce n'est pas une erreur
        if (controller.signal.aborted || axios.isCancel(err)) {
          return
        }
        stopSlowTimers()
        setIsRefreshing(false)
        // Panne d'Open Library : on garde ou affiche les ouvrages de secours qui correspondent
        if (!showFallback('down')) {
          setResources([])
          setOfflineNotice('')
          setError({
            // 'client' : Open Library refuse la recherche elle-même (400…499), la renvoyer échoue encore
            kind: classifyOpenLibraryError(err),
            title: getOpenLibraryErrorTitle(err),
            message: getOpenLibraryErrorMessage(err, 'catalog'),
          })
          setSettledKey(currentKey)
          setIsLoading(false)
        }
      }
    }

    chargerRessources()

    // Nettoyage : annule la requête précédente
    return () => {
      controller.abort()
      window.clearTimeout(slowTimerId)
      window.clearTimeout(slowNoticeTimerId)
      loadMoreControllerRef.current?.abort()
    }
  }, [motCleSoumis, domaine, tri, retryCount])

  // Panne : nouvelle tentative automatique ; la page se met à jour seule dès qu'Open Library répond
  useEffect(() => {
    if (offlineNotice !== 'down' || isRefreshing) {
      return undefined
    }
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setRetryCount((count) => count + 1)
      }
    }, AUTO_RECHECK_MS)
    return () => window.clearInterval(intervalId)
  }, [offlineNotice, isRefreshing])

  const activeDomainLabel =
    DOMAINS.find((d) => d.value === domaine)?.label || 'Tous les domaines'
  const hasActiveFilters = Boolean(motCleSoumis || domaine)
  const showLoading = isLoading || settledKey !== activeQueryKey

  const summarySuffix = formatResultsSummarySuffix(
    resources.length,
    motCleSoumis,
    domaine ? activeDomainLabel : '',
    language,
    total,
  )

  let statusAnnouncement = ''
  if (!showLoading && !error) {
    statusAnnouncement =
      resources.length === 0
        ? translateText('Aucun livre trouvé', language)
        : `${resources.length}${summarySuffix}`
  }

  let contenu
  if (showLoading) {
    contenu = (
      <Spinner
        message={isSlowLoading ? 'Open Library met du temps à répondre…' : 'Chargement des ressources…'}
      />
    )
  } else if (error) {
    // Recherche refusée par Open Library : la renvoyer telle quelle échouerait encore.
    // On propose donc de repartir d'une recherche vide (les filtres sont cachés dans cet état).
    const canResetSearch = error.kind === 'client' && Boolean(hasActiveFilters || tri)
    contenu = (
      <ErrorMessage
        variant="card"
        title={error.title}
        message={error.message}
      >
        {canResetSearch ? (
          <button type="button" className="btn-glass" onClick={handleResetAll}>
            <i className="bi bi-x-circle" aria-hidden="true"></i>
            <span>Réinitialiser la recherche</span>
          </button>
        ) : (
          <button type="button" className="btn-glass" onClick={handleRetry}>
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            <span>Réessayer</span>
          </button>
        )}
      </ErrorMessage>
    )
  } else if (resources.length === 0) {
    contenu = (
      <EmptyState
        icon="bi-search"
        title="Aucun livre trouvé"
        message="Aucune ressource ne correspond à votre recherche."
      >
        {hasActiveFilters && (
          <button type="button" className="btn-glass" onClick={handleResetAll}>
            <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
            <span>Réinitialiser la recherche</span>
          </button>
        )}
      </EmptyState>
    )
  } else {
    // Grille responsive 1 / 2 / 3 / 4 colonnes (section 9.5)
    contenu = (
      <>
        {offlineNotice && (
          <div className="resources-offline-notice glass mb-3" role="status">
            <i className="bi bi-wifi-off" aria-hidden="true"></i>
            <div className="flex-grow-1">
              {offlineNotice === 'slow' ? (
                <>
                  <p className="fw-semibold mb-1">Open Library met du temps à répondre</p>
                  <p className="small text-muted-skillup mb-0">
                    {fallbackSource === 'saved'
                      ? 'En attendant, voici les résultats enregistrés lors d’une visite précédente. Ceux d’Open Library les remplaceront dès qu’ils arrivent.'
                      : 'En attendant, voici des ouvrages de référence enregistrés dans SkillUp. Les résultats d’Open Library les remplaceront dès qu’ils arrivent.'}
                  </p>
                </>
              ) : (
                <>
                  <p className="fw-semibold mb-1">
                Open Library ne répond pas
                {isOutageSimulated() && (
                  <span className="resources-simulated-badge">Panne simulée (démo)</span>
                )}
              </p>
                  <p className="small text-muted-skillup mb-0">
                    {fallbackSource === 'saved'
                      ? 'Voici les résultats enregistrés lors d’une visite précédente. La page se mettra à jour toute seule quand Open Library répondra.'
                      : 'En attendant, voici des ouvrages de référence enregistrés dans SkillUp. La page se mettra à jour toute seule quand Open Library répondra.'}
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              className="btn-glass flex-shrink-0"
              onClick={handleRetry}
              disabled={isRefreshing}
              aria-busy={isRefreshing}
            >
              <i
                className={`bi ${isRefreshing ? 'bi-hourglass-split' : 'bi-arrow-clockwise'}`}
                aria-hidden="true"
              ></i>
              <span>{isRefreshing ? 'Nouvelle tentative…' : 'Réessayer'}</span>
            </button>
          </div>
        )}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <span className="text-muted-skillup small tabular-nums">
            <strong className="text-white">{resources.length}</strong>
            <span translate="no">{summarySuffix}</span>
          </span>

          {/* F2 : tri des résultats (conservé dans l'URL : ?tri=) */}
          <label className="resources-sort">
            <span>Trier par</span>
            <select
              className="form-select form-select-sm"
              value={tri}
              onChange={(event) => handleSortChange(event.target.value)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value || 'pertinence'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {hasActiveFilters && (
            <div className="d-flex flex-wrap align-items-center gap-2">
              {motCleSoumis && (
                <button
                  type="button"
                  className="resource-active-chip"
                  onClick={handleClearSearch}
                  aria-label={`Retirer le mot-clé ${motCleSoumis}`}
                >
                  <span translate="no">{quoteQuery(motCleSoumis, language)}</span>
                  <i className="bi bi-x" aria-hidden="true"></i>
                </button>
              )}
              {domaine && (
                <button
                  type="button"
                  className="resource-active-chip"
                  // Mot-clé déjà validé : un texte tapé mais pas encore envoyé ne part pas en recherche
                  onClick={() => updateUrlFilters(motCleSoumis, '')}
                  aria-label={`Retirer le filtre ${activeDomainLabel}`}
                >
                  <span>{activeDomainLabel}</span>
                  <i className="bi bi-x" aria-hidden="true"></i>
                </button>
              )}
              {motCleSoumis && domaine && (
                <button
                  type="button"
                  className="link-accent small border-0 bg-transparent p-0"
                  onClick={handleResetAll}
                >
                  Tout effacer
                </button>
              )}
            </div>
          )}
        </div>

        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xxl-4 g-4">
          {resources.map((resource, index) => (
            <div className="col" key={resource.id}>
              <ResourceCard
                resource={resource}
                prioritizeCover={index < 3}
                isFavorite={isFavorite ? isFavorite(resource.id) : false}
                onToggleFavorite={onToggleFavorite}
              />
            </div>
          ))}
        </div>

        {/* F2 : page suivante des résultats Open Library */}
        {(hasMore || loadMoreError) && (
          <div className="resources-load-more">
            {loadMoreError && (
              <p className="text-accent small mb-0" role="alert">
                {loadMoreError}
              </p>
            )}
            <button
              type="button"
              className="btn-glass"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              aria-busy={isLoadingMore}
            >
              <i
                className={`bi ${isLoadingMore ? 'bi-hourglass-split' : 'bi-plus-lg'}`}
                aria-hidden="true"
              ></i>
              <span>{isLoadingMore ? 'Chargement…' : 'Charger plus'}</span>
            </button>
          </div>
        )}
      </>
    )
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Ressources pédagogiques</h1>
        <p className="page-subtitle">
          Explore le catalogue Open Library par mot-clé ou par domaine.
        </p>
      </header>

      <div className="row g-3 align-items-center mb-4">
        <div className="col-12 col-lg-8">
          <SearchBar
            value={motCle}
            onChange={(val) => setDraftState({ base: motCleSoumis, text: val })}
            onSubmit={handleSearchSubmit}
            onClear={handleClearSearch}
          />
        </div>
        <div className="col-12 col-lg-4">
          <CategoryFilter value={domaine} onChange={handleDomainChange} />
        </div>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite" translate="no">
        {statusAnnouncement}
      </p>

      {contenu}
    </div>
  )
}

const LocalizedResourcesCatalog = withLocalization(ResourcesCatalog)

// Catalogue de ressources : recherche par mot-clé et filtre par domaine synchronisés avec l'URL (Module 1)
// Affiche également la vue dédiée d'un sujet associé lorsqu'un paramètre ?fiche= est présent (strictement 6 routes).
// Props : isFavorite (fonction id -> booléen), onToggleFavorite (fonction resource -> void)
function Resources({ isFavorite, onToggleFavorite }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()

  // Vue dédiée sujet (?fiche=...&from=...&fromHome=...) conservant les 6 routes existantes
  // ?fiche= (ancien nom ?sujet= encore accepté pour les liens déjà enregistrés)
  const activeSubjectView = (searchParams.get('fiche') || searchParams.get('sujet') || '').trim()
  const fromWorkId = (searchParams.get('from') || '').trim()
  const rawFromHome = (searchParams.get('fromHome') || '').trim()
  const fromHome = rawFromHome || (location.state?.fromHome ? 'focus' : '')
  const returnSection =
    typeof location.state?.returnSection === 'string' && location.state.returnSection.trim()
      ? location.state.returnSection.trim()
      : fromHome === 'resume'
        ? 'home-section-hero'
        : fromHome === 'focus'
          ? 'home-section-focus'
          : ''
  const fromResource =
    location.state?.fromResource &&
    typeof location.state.fromResource === 'object' &&
    !Array.isArray(location.state.fromResource)
      ? location.state.fromResource
      : null
  const relatedSubjects = Array.isArray(location.state?.relatedSubjects)
    ? location.state.relatedSubjects
    : []
  const subjectTrail = Array.isArray(location.state?.subjectTrail)
    ? location.state.subjectTrail
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
    : []

  // Critères actifs dérivés directement de l'URL (?q=...&subject=...) — domaine insensible à la casse
  const motCleSoumis = (searchParams.get('q') || '').trim()
  const rawSubject = (searchParams.get('subject') || '').trim()
  const matchedDomain = DOMAINS.find(
    (d) => d.value && d.value.toLowerCase() === rawSubject.toLowerCase(),
  )
  const domaine = matchedDomain ? matchedDomain.value : ''
  // F2 : tri choisi (?tri=new|old|title), pertinence par défaut
  const rawSort = (searchParams.get('tri') || '').trim()
  const tri = SEARCH_SORTS.has(rawSort) ? rawSort : ''

  if (activeSubjectView) {
    return (
      <ErrorBoundary resetKey={activeSubjectView}>
        <Suspense fallback={<Spinner message="Chargement de la fiche sujet…" />}>
          <SubjectDetailView
            key={activeSubjectView}
            rawSubject={activeSubjectView}
            fromWorkId={fromWorkId}
            fromHome={fromHome}
            returnSection={returnSection}
            subjectTrail={subjectTrail}
            fromResource={fromResource}
            relatedSubjects={relatedSubjects}
            isFavorite={isFavorite}
            onToggleFavorite={onToggleFavorite}
          />
        </Suspense>
      </ErrorBoundary>
    )
  }

  return (
    <LocalizedResourcesCatalog
      motCleSoumis={motCleSoumis}
      domaine={domaine}
      tri={tri}
      rawSubject={rawSubject}
      matchedDomain={matchedDomain}
      setSearchParams={setSearchParams}
      isFavorite={isFavorite}
      onToggleFavorite={onToggleFavorite}
    />
  )
}

const LocalizedResources = withLocalization(Resources)

export default LocalizedResources
