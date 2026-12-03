import { withLocalization } from '../i18n/withLocalization.jsx'
import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import SearchBar from '../components/SearchBar.jsx'
import CategoryFilter from '../components/CategoryFilter.jsx'
import ResourceCard from '../components/ResourceCard.jsx'
import Spinner from '../components/Spinner.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { getOpenLibraryErrorMessage, searchResources } from '../services/openLibraryService.js'
import { DOMAINS } from '../utils/constants.js'
import { normalizeResource } from '../utils/helpers.js'
import { useLanguage } from '../i18n/languageCore.js'
import { translateText } from '../i18n/translations.js'

const SubjectDetailView = lazy(() => import('../components/SubjectDetailView.jsx'))

function formatResultsSummarySuffix(count, query, domainLabel, language) {
  const translatedDomain = domainLabel ? translateText(domainLabel, language) : ''
  if (language === 'en') {
    const noun = count === 1 ? 'result' : 'results'
    const queryPart = query ? ` for “${query}”` : ''
    const domainPart = translatedDomain ? ` · ${translatedDomain}` : ''
    return ` ${noun}${queryPart}${domainPart}`
  }
  if (language === 'ar') {
    let noun = 'نتيجة'
    if (count === 1) {
      noun = 'نتيجة واحدة'
    } else if (count === 2) {
      noun = 'نتيجتان'
    } else if (count >= 3 && count <= 10) {
      noun = 'نتائج'
    }
    const queryPart = query ? ` لـ «${query}»` : ''
    const domainPart = translatedDomain ? ` · ${translatedDomain}` : ''
    return ` ${noun}${queryPart}${domainPart}`
  }
  const noun = count > 1 ? 'résultats' : 'résultat'
  const queryPart = query ? ` pour « ${query} »` : ''
  const domainPart = translatedDomain ? ` · ${translatedDomain}` : ''
  return ` ${noun}${queryPart}${domainPart}`
}

function ResourcesCatalog({
  motCleSoumis,
  domaine,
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
  const [error, setError] = useState(null)
  const [settledKey, setSettledKey] = useState('')

  const motCle = draftState.base === motCleSoumis ? draftState.text : motCleSoumis
  const activeQueryKey = `${motCleSoumis}|${domaine}`

  // Normalise un ?subject= inconnu hors de l'URL pour garder le filtre et l'adresse cohérents
  useEffect(() => {
    if (rawSubject && !matchedDomain) {
      const params = {}
      if (motCleSoumis) {
        params.q = motCleSoumis
      }
      setSearchParams(params, { replace: true })
    }
  }, [rawSubject, matchedDomain, motCleSoumis, setSearchParams])

  // Met à jour l'URL proprement sans conserver de paramètres vides
  function updateUrlFilters(nextQuery, nextSubject, replaceHistory = false) {
    const cleanQuery = (nextQuery || '').trim()
    const cleanSubject = (nextSubject || '').trim()
    const params = {}
    if (cleanQuery) {
      params.q = cleanQuery
    }
    if (cleanSubject) {
      params.subject = cleanSubject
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
    updateUrlFilters('', '')
  }

  useEffect(() => {

    const controller = new AbortController()
    const currentKey = `${motCleSoumis}|${domaine}`

    async function chargerRessources() {
      setIsLoading(true)
      setError(null)
      try {
        const docs = await searchResources({
          query: motCleSoumis,
          subject: domaine,
          signal: controller.signal,
        })
        if (controller.signal.aborted) {
          return
        }
        // Filtrage des clés vides / non-/works/ et dédoublonnage pour garantir une key React unique
        const normalized = docs
          .map((doc) => normalizeResource(doc, domaine))
          .filter((entry) => Boolean(entry.id))
        const seenIds = new Set()
        const uniqueResources = normalized.filter((entry) => {
          if (seenIds.has(entry.id)) {
            return false
          }
          seenIds.add(entry.id)
          return true
        })
        setResources(uniqueResources)
        setSettledKey(currentKey)
        setIsLoading(false)
      } catch (err) {
        // Requête annulée (nouvelle recherche en cours) : ce n'est pas une erreur
        if (controller.signal.aborted || axios.isCancel(err)) {
          return
        }
        setResources([])
        setError(getOpenLibraryErrorMessage(err, 'catalog'))
        setSettledKey(currentKey)
        setIsLoading(false)
      }
    }

    chargerRessources()

    // Nettoyage : annule la requête précédente
    return () => controller.abort()
  }, [motCleSoumis, domaine])

  const activeDomainLabel =
    DOMAINS.find((d) => d.value === domaine)?.label || 'Tous les domaines'
  const hasActiveFilters = Boolean(motCleSoumis || domaine)
  const showLoading = isLoading || settledKey !== activeQueryKey

  const summarySuffix = formatResultsSummarySuffix(
    resources.length,
    motCleSoumis,
    domaine ? activeDomainLabel : '',
    language,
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
    contenu = <Spinner message="Chargement des ressources…" />
  } else if (error) {
    contenu = (
      <ErrorMessage
        variant="card"
        title="Open Library ne répond pas"
        message={error}
      />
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
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <span className="text-muted-skillup small tabular-nums">
            <strong className="text-white">{resources.length}</strong>
            <span translate="no">{summarySuffix}</span>
          </span>

          {hasActiveFilters && (
            <div className="d-flex flex-wrap align-items-center gap-2">
              {motCleSoumis && (
                <button
                  type="button"
                  className="resource-active-chip"
                  onClick={handleClearSearch}
                  aria-label={`Retirer le mot-clé ${motCleSoumis}`}
                >
                  <span translate="no">« {motCleSoumis} »</span>
                  <i className="bi bi-x" aria-hidden="true"></i>
                </button>
              )}
              {domaine && (
                <button
                  type="button"
                  className="resource-active-chip"
                  onClick={() => updateUrlFilters(motCle, '')}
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
// Affiche également la vue dédiée d'un sujet associé lorsqu'un paramètre ?sujet= est présent (strictement 6 routes).
// Props : isFavorite (fonction id -> booléen), onToggleFavorite (fonction resource -> void)
function Resources({ isFavorite, onToggleFavorite }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()

  // Vue dédiée sujet (?sujet=...&from=...&fromHome=...) conservant les 6 routes existantes
  const activeSubjectView = (searchParams.get('sujet') || '').trim()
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

  if (activeSubjectView) {
    return (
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
    )
  }

  return (
    <LocalizedResourcesCatalog
      motCleSoumis={motCleSoumis}
      domaine={domaine}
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
