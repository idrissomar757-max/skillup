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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
)
