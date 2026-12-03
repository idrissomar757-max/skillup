import { withLocalization } from '../i18n/withLocalization.jsx'
import { DOMAINS } from '../utils/constants.js'

// Liste déroulante contrôlée (<select>) pour filtrer par domaine (Module 1, section 8.1.2).
// Props : value (domaine choisi), onChange (reçoit la nouvelle valeur)
function CategoryFilter({ value, onChange }) {
  return (
    <div className="domain-select-wrap">
      <label htmlFor="filtre-domaine" className="visually-hidden">
        Domaine
      </label>
      <i className="bi bi-funnel domain-select-icon" aria-hidden="true"></i>
      <select
        id="filtre-domaine"
        className="skillup-input domain-pill-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {DOMAINS.map((domain) => (
          <option key={domain.label} value={domain.value}>
            {domain.label}
          </option>
        ))}
      </select>
      <i className="bi bi-chevron-down domain-select-chevron" aria-hidden="true"></i>
    </div>
  )
}

const LocalizedCategoryFilter = withLocalization(CategoryFilter)

export default LocalizedCategoryFilter

