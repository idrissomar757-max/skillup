import { withLocalization } from '../i18n/withLocalization.jsx'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ResourceCard from '../components/ResourceCard.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PlanRevisionButton from '../components/PlanRevisionButton.jsx'
import UndoToast from '../components/UndoToast.jsx'
import { EMPTY_LIST } from '../utils/constants.js'

// Page des ressources favorites (Module 2, réutilise ResourceCard, grille 1/2/3/4 colonnes §9.5)
// Props : favoris (tableau des ressources favorites), isFavorite, onToggleFavorite, onRestoreFavorite
function Favorites({ favoris = EMPTY_LIST, isFavorite, onToggleFavorite, onRestoreFavorite }) {
  const [announcement, setAnnouncement] = useState('')
  // Dernier favori retiré, gardé quelques secondes pour le bouton « Annuler »
  const [lastRemoved, setLastRemoved] = useState(null)
  const dismissUndo = useCallback(() => setLastRemoved(null), [])
  const cardRefs = useRef(new Map())
  const emptyCtaRef = useRef(null)
  const pendingFocusIdRef = useRef(null)

  const validFavoris = Array.isArray(favoris)
    ? favoris.filter(
        (r) => Boolean(r) && typeof r === 'object' && typeof r.id === 'string' && r.id.trim() !== '',
      )
    : []

  // Restaure le focus clavier vers la carte voisine (ou le CTA état vide) après retrait d'un favori
  useEffect(() => {
    const targetId = pendingFocusIdRef.current
    if (!targetId) {
      return
    }
    pendingFocusIdRef.current = null

    if (validFavoris.length === 0 || targetId === '__EMPTY__') {
      emptyCtaRef.current?.focus()
      return
    }

    const cardContainer = cardRefs.current.get(targetId)
    const focusTarget =
      cardContainer?.querySelector('button.btn-fav:not([disabled])') ||
      cardContainer?.querySelector('a.resource-title-link') ||
      cardContainer?.querySelector(
        'button:not([disabled]):not([tabindex="-1"]), a[href]:not([tabindex="-1"])',
      )

    if (focusTarget) {
      focusTarget.focus()
    } else {
      emptyCtaRef.current?.focus()
    }
  }, [validFavoris.length])

  function handleToggleFavorite(resource, index) {
    if (typeof onToggleFavorite !== 'function') {
      return
    }

    const wasFavorite = isFavorite ? isFavorite(resource.id) : true
    if (wasFavorite) {
      const safeTitle =
        typeof resource.title === 'string' && resource.title.trim()
          ? resource.title.trim()
          : 'Ouvrage'
      setAnnouncement(`« ${safeTitle} » retiré des favoris.`)
      pendingFocusIdRef.current =
        validFavoris[index + 1]?.id ?? validFavoris[index - 1]?.id ?? '__EMPTY__'
      const fullIndex = favoris.findIndex((f) => f?.id === resource.id)
      setLastRemoved({ resource, index: fullIndex >= 0 ? fullIndex : index })
    }

    onToggleFavorite(resource)
  }

  function handleUndoRemove() {
    if (!lastRemoved || typeof onRestoreFavorite !== 'function') {
      return
    }
    onRestoreFavorite(lastRemoved.resource, lastRemoved.index)
    setAnnouncement('Favori restauré.')
    setLastRemoved(null)
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Mes favoris</h1>
        <p className="page-subtitle">
          Retrouve les ouvrages mis de côté pour tes révisions.
        </p>
        {validFavoris.length > 0 && (
          <p className="text-subtle-skillup small tabular-nums mb-0 mt-1">
            {validFavoris.length} favori{validFavoris.length > 1 ? 's' : ''}
          </p>
        )}
      </header>

      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>

      {validFavoris.length === 0 ? (
        <EmptyState
          icon="bi-heart"
          title="Aucun favori pour l'instant"
          message="Vous n'avez encore aucun favori."
        >
          <Link ref={emptyCtaRef} to="/ressources" className="btn-snow btn-mobile-full">
            <span>Explorer les ressources</span>
            <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xxl-4 g-4 mb-4">
            {validFavoris.map((resource, index) => (
              <div
                className="col favorites-card-col"
                key={resource.id}
                ref={(node) => {
                  if (node) {
                    cardRefs.current.set(resource.id, node)
                  } else {
                    cardRefs.current.delete(resource.id)
                  }
                }}
              >
                <ResourceCard
                  resource={resource}
                  isFavorite={isFavorite ? isFavorite(resource.id) : true}
                  onToggleFavorite={(item) => handleToggleFavorite(item, index)}
                  showSubjects={false}
                />
                {/* F1 : crée une tâche de révision pré-remplie pour cet ouvrage */}
                <PlanRevisionButton resource={resource} className="w-100 mt-2" />
              </div>
            ))}
          </div>

          {/* Carte CTA en pointillés en bas de page (ecrans_08) */}
          <div className="favorites-more-card">
            <div>
              <div className="fw-bold">Ajouter d&apos;autres favoris</div>
              <div className="text-muted-skillup small">
                Parcours le catalogue pour enregistrer de nouvelles références d&apos;étude.
              </div>
            </div>
            <Link to="/ressources" className="btn-snow btn-mobile-full">
              <span>Explorer les ressources</span>
              <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
            </Link>
          </div>
        </>
      )}

      {lastRemoved && (
        <UndoToast
          key={lastRemoved.resource.id}
          message="Favori retiré."
          onUndo={handleUndoRemove}
          onDismiss={dismissUndo}
        />
      )}
    </div>
  )
}

const LocalizedFavorites = withLocalization(Favorites)

export default LocalizedFavorites

