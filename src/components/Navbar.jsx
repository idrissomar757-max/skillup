import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import SkillUpLogo from './SkillUpLogo.jsx'
import { useLanguage } from '../i18n/languageCore.js'

// Liens de navigation : chemin, libellé complet, libellé court mobile, icône bootstrap-icons
const NAV_LINKS = [
  { to: '/', label: 'Accueil', mobileLabel: 'Accueil', icon: 'bi-house', end: true },
  { to: '/ressources', label: 'Ressources', mobileLabel: 'Explorer', icon: 'bi-book', end: false },
  { to: '/favoris', label: 'Favoris', mobileLabel: 'Favoris', icon: 'bi-heart', end: false },
  { to: '/revisions', label: 'Révisions', mobileLabel: 'Révisions', icon: 'bi-check2-square', end: false },
  { to: '/assistant', label: 'Assistant IA', mobileLabel: 'Assistant', icon: 'bi-stars', end: false },
]

// Langues proposées dans le sélecteur
const LANGUAGE_OPTIONS = [
  { code: 'fr', shortLabel: 'FR', label: 'Français' },
  { code: 'en', shortLabel: 'EN', label: 'English' },
  { code: 'ar', shortLabel: 'عربي', label: 'العربية' },
]

// Navbar persistante (Module 5) : pilule desktop, burger tablette, barre d'onglets mobile,
// sélecteur de langue et bouton de thème sombre / clair
function Navbar({ theme, onToggleTheme }) {
  const { language, setLanguage } = useLanguage()
  // État du menu burger (tablette 576–991 px) : ouvert ou fermé
  const [isOpen, setIsOpen] = useState(false)
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false)

  // Fermeture des menus avec la touche Échap (accessibilité clavier)
  useEffect(() => {
    if (!isOpen && !isLanguageMenuOpen) {
      return undefined
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        setIsLanguageMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isLanguageMenuOpen])

  const languageLabel =
    language === 'ar'
      ? 'لغة الواجهة'
      : language === 'en'
        ? 'Interface language'
        : 'Langue de l’interface'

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
              {/* Sélecteur de langue (FR / EN / عربي) */}
              <div className="language-picker">
                <button
                  className="language-picker-trigger glass--float"
                  type="button"
                  aria-label={languageLabel}
                  aria-expanded={isLanguageMenuOpen}
                  aria-haspopup="true"
                  title={languageLabel}
                  onClick={() => setIsLanguageMenuOpen((open) => !open)}
                >
                  <i className="bi bi-translate" aria-hidden="true"></i>
                  <span>{LANGUAGE_OPTIONS.find((option) => option.code === language)?.shortLabel}</span>
                  <i className="bi bi-chevron-down language-picker-chevron" aria-hidden="true"></i>
                </button>
                {isLanguageMenuOpen && (
                  <div className="language-picker-menu glass--float" aria-label={languageLabel}>
                    {LANGUAGE_OPTIONS.map((option) => (
                      <button
                        key={option.code}
                        type="button"
                        className={`language-picker-option ${language === option.code ? 'is-active' : ''}`}
                        aria-pressed={language === option.code}
                        onClick={() => {
                          setLanguage(option.code)
                          setIsLanguageMenuOpen(false)
                        }}
                      >
                        <span translate="no" lang={option.code} dir={option.code === 'ar' ? 'rtl' : 'ltr'}>
                          {option.label}
                        </span>
                        {language === option.code && (
                          <i className="bi bi-check2" aria-hidden="true"></i>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Bouton de bascule entre le mode sombre et le mode clair */}
              <button
                className="theme-toggle-btn glass--float"
                type="button"
                onClick={onToggleTheme}
                aria-label={`Activer le mode ${theme === 'dark' ? 'clair' : 'sombre'}`}
                aria-pressed={theme === 'light'}
                title={`Activer le mode ${theme === 'dark' ? 'clair' : 'sombre'}`}
              >
                <i
                  className={`bi ${theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`}
                  aria-hidden="true"
                ></i>
              </button>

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

const LocalizedNavbar = withLocalization(Navbar)

export default LocalizedNavbar
