import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
// Feuilles de style SkillUp : variables et base d'abord, puis une feuille par zone.
// L'ordre des imports compte (les règles suivantes peuvent surcharger les précédentes).
import './styles/global.css'
import './styles/navigation.css'
import './styles/components.css'
import './styles/assistant.css'
import './styles/studio.css'
import './styles/home.css'
import './styles/subject.css'
import './styles/features.css'
import App from './App.jsx'
import { LanguageProvider } from './i18n/LanguageContext.jsx'
import { sanitizeLanguage } from './i18n/languageCore.js'
import { loadDictionary } from './i18n/translations.js'
import { STORAGE_KEYS } from './utils/constants.js'

// Langue enregistrée (valeur JSON écrite par useLocalStorage), français par défaut
function readStoredLanguage() {
  try {
    return sanitizeLanguage(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.LANGUAGE)))
  } catch {
    return 'fr'
  }
}

function renderApp() {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </StrictMode>,
  )
}

// En anglais ou en arabe, le dictionnaire est chargé avant le premier affichage (pas de flash
// en français). En français, rien n'est chargé. Un échec n'empêche pas l'application de démarrer.
loadDictionary(readStoredLanguage()).catch(() => {}).finally(renderApp)
