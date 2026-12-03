import { withLocalization } from '../i18n/withLocalization.jsx'
// Bouton de bascule favori : 2 états verre / orange clair + cœur plein (section 9.4)
// Props : isFavorite (booléen), onToggle (callback), showLabel (booléen facultatif pour le Détail),
// resourceTitle (chaîne facultative pour l'accessibilité), className (classes CSS facultatives)
function FavoriteButton({
  isFavorite,
  onToggle,
  showLabel = false,
  resourceTitle = '',
  className = '',
}) {
  const label = isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'
  const cleanTitle = typeof resourceTitle === 'string' ? resourceTitle.trim() : ''
  const ariaLabel = cleanTitle && !showLabel ? `${label} : ${cleanTitle}` : label
  const buttonClasses = [
    'btn-fav',
    isFavorite ? 'is-favorite' : '',
    showLabel ? 'btn-fav-labeled' : '',
    typeof className === 'string' ? className.trim() : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      className={buttonClasses}
      onClick={(e) => {
        // Empêche la navigation si le bouton est dans une zone cliquable
        e.stopPropagation()
        onToggle()
      }}
      aria-label={ariaLabel}
      aria-pressed={isFavorite}
      title={label}
    >
      <i className={`bi ${isFavorite ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true"></i>
      {showLabel && <span>{label}</span>}
    </button>
  )
}

const LocalizedFavoriteButton = withLocalization(FavoriteButton)

export default LocalizedFavoriteButton

