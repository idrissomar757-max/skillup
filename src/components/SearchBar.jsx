import { withLocalization } from '../i18n/withLocalization.jsx'
import { useRef } from 'react'
// Formulaire de recherche contrôlé en pilule de verre (Module 1, charte section 9.4).
// Props : value (texte saisi), onChange (reçoit le nouveau texte),
// onSubmit (appelée quand on valide avec le bouton ou la touche Entrée),
// onClear (optionnelle : efface la saisie en un clic)
function SearchBar({ value, onChange, onSubmit, onClear }) {
  const inputRef = useRef(null)

  function handleSubmit(e) {
    // Empêche le rechargement de la page
    e.preventDefault()
    onSubmit()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass search-pill-form"
      role="search"
      aria-label="Rechercher dans le catalogue Open Library"
    >
      <label htmlFor="recherche-motcle" className="visually-hidden">
        Mot-clé
      </label>
      <i className="bi bi-search text-muted-skillup flex-shrink-0" aria-hidden="true"></i>
      <input
        ref={inputRef}
        id="recherche-motcle"
        type="search"
        className="search-pill-input"
        placeholder="Rechercher un livre, un auteur, un sujet…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          className="search-clear-btn flex-shrink-0"
          onClick={() => {
            if (typeof onClear === 'function') {
              onClear()
            } else {
              onChange('')
            }
            inputRef.current?.focus()
          }}
          aria-label="Effacer la recherche"
          title="Effacer"
        >
          <i className="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      )}
      <span className="search-kbd-hint" aria-hidden="true">
        Entrée ↵
      </span>
      <button type="submit" className="btn-skillup search-pill-btn flex-shrink-0">
        <span>Rechercher</span>
      </button>
    </form>
  )
}

const LocalizedSearchBar = withLocalization(SearchBar)

export default LocalizedSearchBar

