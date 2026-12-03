// Bouton « Planifier une révision » : ouvre /revisions avec une tâche pré-remplie
// à partir d'un ouvrage (favori ou fiche détail). Il ne reste qu'à choisir l'échéance.
import { withLocalization } from '../i18n/withLocalization.jsx'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../i18n/languageCore.js'

// Titre et description de la tâche dans la langue de l'interface (données de l'utilisateur)
function buildPrefillTask(resource, language) {
  const title = typeof resource?.title === 'string' && resource.title.trim() ? resource.title.trim() : ''
  const author =
    typeof resource?.author === 'string' && resource.author.trim() && resource.author !== 'Auteur inconnu'
      ? resource.author.trim()
      : ''
  const book = author ? `${title} — ${author}` : title

  if (language === 'en') {
    return { title: `Review “${title}”`, description: `Book: ${book}` }
  }
  if (language === 'ar') {
    return { title: `مراجعة «${title}»`, description: `الكتاب: ${book}` }
  }
  return { title: `Réviser « ${title} »`, description: `Ouvrage : ${book}` }
}

function PlanRevisionButton({ resource, className = '' }) {
  const navigate = useNavigate()
  const { language } = useLanguage()

  if (!resource?.title) {
    return null
  }

  return (
    <button
      type="button"
      className={`plan-revision-btn ${className}`}
      onClick={() =>
        navigate('/revisions', { state: { prefillTask: buildPrefillTask(resource, language) } })
      }
    >
      <i className="bi bi-calendar-plus" aria-hidden="true"></i>
      <span>Planifier une révision</span>
    </button>
  )
}

const LocalizedPlanRevisionButton = withLocalization(PlanRevisionButton)

export default LocalizedPlanRevisionButton
