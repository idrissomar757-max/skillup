import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import SkillUpLogo from './SkillUpLogo.jsx'

// Liens de navigation : chemin, libellé complet, libellé court mobile, icône bootstrap-icons
const NAV_LINKS = [
  { to: '/', label: 'Accueil', mobileLabel: 'Accueil', icon: 'bi-house', end: true },
  { to: '/ressources', label: 'Ressources', mobileLabel: 'Explorer', icon: 'bi-book', end: false },
  { to: '/favoris', label: 'Favoris', mobileLabel: 'Favoris', icon: 'bi-heart', end: false },
  { to: '/revisions', label: 'Révisions', mobileLabel: 'Révisions', icon: 'bi-check2-square', end: false },
  { to: '/assistant', label: 'Assistant IA', mobileLabel: 'Assistant', icon: 'bi-stars', end: false },
]

// Navbar persistante (Module 5) : pilule desktop, burger tablette, barre d'onglets mobile
function Navbar() {
  // État du menu burger (tablette 576–991 px) : ouvert ou fermé
  const [isOpen, setIsOpen] = useState(false)

  // Fermeture du menu burger avec la touche Échap (accessibilité clavier)
  useEffect(() => {
    if (!isOpen) {
      return undefined
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  return (
    <>
      <header className="navbar-wrap">
        <div className="container">
          <nav aria-label="Navigation principale" className="navbar-skillup navbar-header-grid">
            {/* Logo SkillUp : squircle verre + 3 barres montantes + point orange */}
            <Link className="brand-mark" to="/" onClick={() => setIsOpen(false)}>
              <SkillUpLogo size={32} />
              <span className="brand-wordmark">
                SkillUp<span className="brand-dot" aria-hidden="true"></span>
              </span>
            </Link>

            {/* Pilule flottante centrée sur desktop (≥ 992 px, sans badge compteur) */}
            <div className="navbar-pill-nav glass--float d-none d-lg-inline-flex">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.to} className="nav-link" to={link.to} end={link.end}>
                  <i className={`bi ${link.icon}`} aria-hidden="true"></i>
                  <span>{link.label}</span>
                </NavLink>
              ))}
            </div>

            <div className="navbar-end-actions">
              {/* Bouton burger sur tablette (576–991 px) ; sur mobile < 576 px, barre d'onglets en bas */}
              <button
                className="navbar-burger-btn glass--float d-none d-sm-inline-flex d-lg-none"
                type="button"
                aria-label="Afficher ou masquer le menu"
                aria-expanded={isOpen}
                aria-controls="menu-principal"
                onClick={() => setIsOpen(!isOpen)}
              >
                <i className={`bi ${isOpen ? 'bi-x-lg' : 'bi-list'} fs-5`} aria-hidden="true"></i>
              </button>
            </div>
          </nav>

          {/* Tiroir dépliable sur tablette (576–991 px) */}
          {isOpen && (
            <div id="menu-principal" className="navbar-drawer glass--float d-none d-sm-flex d-lg-none">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  className="nav-link"
                  to={link.to}
                  end={link.end}
                  onClick={() => setIsOpen(false)}
                >
                  <i className={`bi ${link.icon}`} aria-hidden="true"></i>
                  <span>{link.label}</span>
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Barre d'onglets fixe en bas sur mobile < 576 px (section 9.5) */}
      <nav aria-label="Navigation mobile" className="mobile-tabbar glass--float">
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className="mobile-tab-link"
            onClick={() => setIsOpen(false)}
          >
            <i className={`bi ${link.icon}`} aria-hidden="true"></i>
            <span>{link.mobileLabel}</span>
          </NavLink>
        ))}
      </nav>
    </>
  )
}

export default Navbar
