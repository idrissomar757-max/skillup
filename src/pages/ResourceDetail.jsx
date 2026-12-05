import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import Spinner from '../components/Spinner.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import PlanRevisionButton from '../components/PlanRevisionButton.jsx'
import {
  getAuthorName,
  getOpenLibraryErrorMessage,
  getSavedAuthorName,
  getSavedWork,
  getWorkDetails,
  isOpenLibraryLikelyDown,
  isOutageSimulated,
} from '../services/openLibraryService.js'
import {
  getCoverUrl,
  getCategoryLabel,
  extractYear,
  normalizeResource,
  normalizeWorkId,
} from '../utils/helpers.js'
import { getOfflineDoc } from '../data/offlineCatalog.js'
import { buildGuaranteedResourceSubjects } from '../utils/resourceSubjects.js'
import { useLanguage } from '../i18n/languageCore.js'

const UNKNOWN_AUTHOR_SENTINELS = new Set([
  'Auteur inconnu',
  'Unknown author',
  'مؤلف غير معروف',
])
const UNTITLED_SENTINELS = new Set(['Sans titre', 'Untitled', 'بلا عنوان'])

function isUnknownAuthorValue(value) {
  return typeof value !== 'string' || !value.trim() || UNKNOWN_AUTHOR_SENTINELS.has(value.trim())
}

// Au-delà de ce délai, une couverture qui ne charge pas est remplacée par « Couverture indisponible »
const COVER_TIMEOUT_MS = 8000
// Pendant une panne, Open Library est revérifié à cet intervalle (seulement si l'onglet est visible)
const AUTO_RECHECK_MS = 60000

// Fiche minimale quand Open Library ne répond pas : ressource reçue de la carte cliquée,
// sinon ouvrage du catalogue de secours. Renvoie null si on ne sait rien de cette œuvre.
function buildFallbackResource(id, baseResource) {
  if (baseResource && !isUntitledValue(baseResource.title)) {
    return baseResource
  }
  const offlineDoc = getOfflineDoc(normalizeWorkId(id))
  return offlineDoc ? normalizeResource(offlineDoc, '') : null
}

// Transforme cette ressource en objet « œuvre » lisible par la vue détaillée
function buildFallbackWork(id, resource) {
  return {
    key: `/works/${normalizeWorkId(id)}`,
    title: resource.title,
    subjects: Array.isArray(resource.subjects) ? resource.subjects : [],
    description: getOfflineDoc(normalizeWorkId(id))?.description,
    first_publish_date: resource.year ? String(resource.year) : undefined,
    covers: resource.coverId ? [resource.coverId] : [],
  }
}

// Identifiant de couverture valide d'une œuvre, sinon celui de la ressource de base
function resolveCoverId(work, baseResource) {
  const validWorkCover = Array.isArray(work?.covers)
    ? work.covers.find((c) => typeof c === 'number' && Number.isFinite(c) && Math.trunc(c) > 0)
    : null
  return validWorkCover ? Math.trunc(validWorkCover) : (baseResource?.coverId ?? null)
}

function isUntitledValue(value) {
  return typeof value !== 'string' || !value.trim() || UNTITLED_SENTINELS.has(value.trim())
}

// Extrait toutes les clés d'auteurs valides depuis work.authors (gère les différents schémas Open Library)
function extractAuthorKeys(details) {
  if (!details || !Array.isArray(details.authors)) {
    return []
  }
  const keys = []
  for (const entry of details.authors) {
    if (!entry) {
      continue
    }
    const candidate =
      (typeof entry === 'string' ? entry : null) ||
      entry?.author?.key ||
      entry?.key ||
      null
    if (typeof candidate === 'string' && candidate.trim()) {
      keys[keys.length] = candidate.trim()
    }
  }
  return keys
}

// Vue détaillée d'une ressource (Module 1 & 2, 8.1.6, Option A)
// Props : isFavorite (id -> bool), onToggleFavorite (resource -> void)
function ResourceDetail({ isFavorite, onToggleFavorite }) {
  const { language } = useLanguage()
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  // Ressource de base éventuellement passée via le state du Link
  const baseResource = location.state?.resource
  const auteurInitial = !isUnknownAuthorValue(baseResource?.author)
    ? baseResource.author.trim()
    : null

  const [work, setWork] = useState(null)
  const [authorName, setAuthorName] = useState(auteurInitial)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notFound, setNotFound] = useState(false)
  // Vrai quand la fiche affichée vient du secours (Open Library ne répond pas)
  const [isDegraded, setIsDegraded] = useState(false)
  const [loadedUrl, setLoadedUrl] = useState(null)
  const [failedUrl, setFailedUrl] = useState(null)
  const [retryCount, setRetryCount] = useState(0)
  const retriedIdRef = useRef('')

  function handleRetry() {
    retriedIdRef.current = id || ''
    setRetryCount((count) => count + 1)
  }

  // Retour à la page précédente, ou au catalogue si l'URL a été ouverte directement dans un nouvel onglet
  function handleBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1)
    } else {
      navigate('/ressources')
    }
  }

  useEffect(() => {
    const controller = new AbortController()

    async function chargerDetails() {
      setIsLoading(true)
      setError(null)
      setNotFound(false)
      setIsDegraded(false)
      setWork(null)
      setAuthorName(auteurInitial)

      // Secours, du plus complet au plus simple : fiche enregistrée lors d'une visite précédente,
      // puis ressource reçue de la carte cliquée ou du catalogue intégré
      const savedWork = getSavedWork(id)
      const fallbackResource = buildFallbackResource(id, baseResource)
      const savedAuthor = savedWork
        ? extractAuthorKeys(savedWork).map(getSavedAuthorName).find(Boolean)
        : null

      // Affiche la fiche de secours ; renvoie false si on n'a rien à montrer pour cette œuvre
      function showFallback() {
        if ((!savedWork && !fallbackResource) || controller.signal.aborted) {
          return false
        }
        setWork(savedWork || buildFallbackWork(id, fallbackResource))
        setAuthorName(
          auteurInitial || savedAuthor || fallbackResource?.author || 'Auteur inconnu',
        )
        setIsDegraded(true)
        setIsLoading(false)
        return true
      }

      // Panne connue : fiche minimale tout de suite, la vraie requête continue derrière
      if (isOpenLibraryLikelyDown()) {
        showFallback()
      }

      const bypassCache = retriedIdRef.current === (id || '')

      try {
        const details = await getWorkDetails(id, controller.signal, { bypassCache })
        if (controller.signal.aborted) {
          return
        }
        setWork(details)
        setIsDegraded(false)

        // Si l'auteur n'a pas été reçu via le state (ou vaut "Auteur inconnu"),
        // tenter successivement les références auteur présentes sur l'œuvre.
        let auteur = auteurInitial
        if (!auteur) {
          const authorKeys = extractAuthorKeys(details)
          for (const authorKey of authorKeys) {
            try {
              const resolvedName = await getAuthorName(authorKey, controller.signal, {
                bypassCache,
              })
              if (controller.signal.aborted) {
                return
              }
              if (!isUnknownAuthorValue(resolvedName)) {
                auteur = resolvedName.trim()
                break
              }
            } catch (authorErr) {
              if (controller.signal.aborted || axios.isCancel(authorErr)) {
                throw authorErr
              }
            }
          }
        }
        if (controller.signal.aborted) {
          return
        }
        retriedIdRef.current = ''
        setAuthorName(auteur || 'Auteur inconnu')
        setIsLoading(false)
      } catch (err) {
        if (controller.signal.aborted || axios.isCancel(err)) {
          return
        }
        if (err.response?.status === 404) {
          setIsDegraded(false)
          setWork(null)
          setNotFound(true)
        } else if (!showFallback()) {
          setError(getOpenLibraryErrorMessage(err, 'detail'))
        }
        setIsLoading(false)
      }
    }

    chargerDetails()

    return () => controller.abort()
  }, [id, auteurInitial, baseResource, retryCount])

  // Panne : nouvelle tentative automatique ; la fiche complète remplace le secours dès qu'elle arrive
  useEffect(() => {
    if (!isDegraded) {
      return undefined
    }
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setRetryCount((count) => count + 1)
      }
    }, AUTO_RECHECK_MS)
    return () => window.clearInterval(intervalId)
  }, [isDegraded, retryCount])

  // Couverture : si le serveur d'images ne répond pas, on arrête d'attendre après COVER_TIMEOUT_MS
  const pendingCoverUrl = work ? getCoverUrl(resolveCoverId(work, baseResource), 'L') : null
  useEffect(() => {
    if (!pendingCoverUrl || loadedUrl === pendingCoverUrl || failedUrl === pendingCoverUrl) {
      return undefined
    }
    const timerId = window.setTimeout(() => setFailedUrl(pendingCoverUrl), COVER_TIMEOUT_MS)
    return () => window.clearTimeout(timerId)
  }, [pendingCoverUrl, loadedUrl, failedUrl])

  if (isLoading) {
    return (
      <div className="py-1">
        <div className="mb-4">
          <button
            type="button"
            className="btn-snow"
            onClick={handleBack}
          >
            <i className="bi bi-arrow-left" aria-hidden="true"></i>
            <span>Retour</span>
          </button>
        </div>

        <Spinner message="Chargement des détails de la ressource…" />
      </div>
    )
  }

  if (notFound || error || !work) {
    return (
      <div className="py-2">
        <ErrorMessage
          variant="card"
          title={notFound || !error ? 'Ressource introuvable' : 'Erreur de chargement'}
          message={
            notFound || !error
              ? "Cette ressource n'existe pas ou n'est plus disponible dans le catalogue Open Library."
              : error
          }
        >
          <div className="d-flex flex-wrap justify-content-center gap-2">
            {!notFound && error ? (
              <button type="button" className="btn-glass" onClick={handleRetry}>
                <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
                <span>Réessayer</span>
              </button>
            ) : null}
            <Link to="/ressources" className="btn-snow">
              <i className="bi bi-arrow-left" aria-hidden="true"></i>
              <span>Retour aux ressources</span>
            </Link>
          </div>
        </ErrorMessage>
      </div>
    )
  }

  // Résolution de la couverture grande taille en ignorant les identifiants négatifs, nuls ou flottants < 1
  const coverId = resolveCoverId(work, baseResource)
  const coverUrl = getCoverUrl(coverId, 'L')
  const imgLoaded = Boolean(coverUrl) && loadedUrl === coverUrl
  const imgError = Boolean(coverUrl) && failedUrl === coverUrl
  const showCover = Boolean(coverUrl) && !imgError

  // Résolution de la description (chaîne brute ou objet { value })
  let descriptionTexte = ''
  if (typeof work.description === 'string' && work.description.trim()) {
    descriptionTexte = work.description.trim()
  } else if (work.description?.value && typeof work.description.value === 'string') {
    descriptionTexte = work.description.value.trim()
  }

  const rawWorkTitle = typeof work.title === 'string' ? work.title.trim() : ''
  const rawBaseTitle = !isUntitledValue(baseResource?.title) ? baseResource.title.trim() : ''
  const canonicalTitle = rawWorkTitle || rawBaseTitle || 'Sans titre'
  const titre =
    rawWorkTitle ||
    rawBaseTitle ||
    (language === 'en' ? 'Untitled' : language === 'ar' ? 'بلا عنوان' : 'Sans titre')
  const cleanId = normalizeWorkId(work.key) || normalizeWorkId(id)
  const categorie = baseResource?.category || getCategoryLabel(work.subjects, '')
  const sujets = buildGuaranteedResourceSubjects({
    workSubjects: work.subjects,
    baseSubjects: baseResource?.subjects,
    category: categorie,
    title: canonicalTitle,
    description: descriptionTexte,
    limit: 8,
  })
  const resolvedYear = extractYear(work.first_publish_date) ?? baseResource?.year ?? null
  const datePublication =
    (typeof work.first_publish_date === 'string' && work.first_publish_date.trim()) ||
    (resolvedYear ? `${resolvedYear}` : null)
  const canonicalAuthor = !isUnknownAuthorValue(authorName)
    ? authorName.trim()
    : 'Auteur inconnu'
  const auteurAffiche =
    canonicalAuthor !== 'Auteur inconnu'
      ? canonicalAuthor
      : language === 'en'
        ? 'Unknown author'
        : language === 'ar'
          ? 'مؤلف غير معروف'
          : 'Auteur inconnu'

  // Objet ressource strictement normalisé §7.1 pour le bouton favori (id canonique et auteur canonique garantis)
  const normalizedForFavorite = {
    id: cleanId,
    title: canonicalTitle,
    author: canonicalAuthor,
    category: categorie,
    year: resolvedYear,
    coverId,
    subjects: sujets,
  }

  const isFav = isFavorite ? isFavorite(cleanId) : false

  return (
    <div className="py-1">
      {/* Bouton Retour (section 8.1.6) */}
      <div className="mb-4">
        <button
          type="button"
          className="btn-snow"
          onClick={handleBack}
        >
          <i className="bi bi-arrow-left" aria-hidden="true"></i>
          <span>Retour</span>
        </button>
      </div>

      {isDegraded && (
        <div className="resources-offline-notice glass mb-3" role="status">
          <i className="bi bi-wifi-off" aria-hidden="true"></i>
          <div className="flex-grow-1">
            <p className="fw-semibold mb-1">
                Open Library ne répond pas
                {isOutageSimulated() && (
                  <span className="resources-simulated-badge">Panne simulée (démo)</span>
                )}
              </p>
            <p className="small text-muted-skillup mb-0">
              Voici les informations enregistrées dans SkillUp. La page se mettra à jour toute
              seule quand Open Library répondra.
            </p>
          </div>
          <button type="button" className="btn-glass flex-shrink-0" onClick={handleRetry}>
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            <span>Réessayer</span>
          </button>
        </div>
      )}

      <article className="glass p-4 p-md-5">
        <div className="row g-4 g-lg-5 align-items-start">
          {/* Colonne Couverture avec halo orange discret derrière */}
          <div className="col-12 col-md-4 d-flex justify-content-center">
            <div className="detail-cover-stage">
              {showCover && <div className="detail-cover-glow" aria-hidden="true"></div>}
              <div className="detail-cover-missing" aria-hidden="true">
                <i className="bi bi-book fs-1"></i>
                <span className="small fw-semibold">
                  {showCover ? 'Chargement de la couverture…' : 'Couverture indisponible'}
                </span>
              </div>
              {showCover && (
                <img
                  key={coverUrl}
                  src={coverUrl}
                  alt={`Couverture de ${titre}`}
                  className={`detail-cover-img ${imgLoaded ? 'is-loaded' : ''}`}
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
          </div>

          {/* Colonne Informations */}
          <div className="col-12 col-md-8 d-flex flex-column min-w-0">
            <div className="mb-2">
              <span className="badge-categorie">
                <span className="badge-categorie-text">{categorie}</span>
              </span>
            </div>

            <h1 className="h2 fw-bold mb-2" translate="no" dir="auto">{titre}</h1>

            <p className="text-muted-skillup fs-5 mb-3 d-flex flex-wrap align-items-baseline gap-2">
              <span translate={canonicalAuthor !== 'Auteur inconnu' ? 'no' : undefined} dir="auto">
                {auteurAffiche}
              </span>
              {datePublication ? (
                <span className="text-subtle-skillup tabular-nums">
                  · {datePublication}
                </span>
              ) : null}
            </p>

            {/* Bouton favori pilule + Passerelle directe vers l'Assistant IA */}
            <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
              {onToggleFavorite && (
                <FavoriteButton
                  isFavorite={isFav}
                  onToggle={() => onToggleFavorite(normalizedForFavorite)}
                  showLabel
                />
              )}
              <Link
                to="/assistant"
                state={{
                  initialPrompt: `/expliquer Les concepts clés de l'ouvrage « ${titre} » (${auteurAffiche})`,
                }}
                className="btn-glass"
              >
                <i className="bi bi-stars text-accent" aria-hidden="true"></i>
                <span>Étudier avec l&apos;Assistant IA</span>
              </Link>
              {/* F1 : crée une tâche de révision pré-remplie pour cet ouvrage */}
              <PlanRevisionButton resource={normalizedForFavorite} />
            </div>

            <div className="home-divider pt-4 mb-4">
              <h2 className="h6 fw-bold mb-2">Description</h2>
              {descriptionTexte ? (
                <p
                  className="text-muted-skillup mb-0 detail-description-text"
                  translate="no"
                  dir="auto"
                >
                  {descriptionTexte}
                </p>
              ) : (
                <div className="glass-inner d-flex align-items-center gap-2 px-3 py-3">
                  <i className="bi bi-info-circle text-muted-skillup" aria-hidden="true"></i>
                  <span className="text-muted-skillup small">
                    Aucune description disponible.
                  </span>
                </div>
              )}
            </div>

            <div>
              <h2 className="h6 fw-bold mb-2">Sujets associés</h2>
              <div className="d-flex flex-wrap gap-2">
                {sujets.map((sujet) => (
                  <Link
                    key={sujet}
                    to={`/ressources?fiche=${encodeURIComponent(sujet)}&from=${encodeURIComponent(cleanId)}`}
                    state={{
                      fromResource: {
                        id: cleanId,
                        title: canonicalTitle,
                        author: canonicalAuthor,
                        category: categorie,
                        year: resolvedYear,
                        coverId,
                        subjects: sujets,
                      },
                      relatedSubjects: sujets,
                    }}
                    className="glass-inner detail-subject-pill text-decoration-none"
                  >
                    <span translate="no" dir="auto">{sujet}</span>
                    <i className="bi bi-arrow-up-right small" aria-hidden="true"></i>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}

const LocalizedResourceDetail = withLocalization(ResourceDetail)

export default LocalizedResourceDetail
