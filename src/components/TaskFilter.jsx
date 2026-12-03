import { withLocalization } from '../i18n/withLocalization.jsx'
import { TASK_FILTERS } from '../utils/constants.js'

// Filtres de la liste des tâches (Module 3 : Toutes / En cours / Terminées)
// Props : value (filtre actif), onChange (callback)
function TaskFilter({ value, onChange }) {
  return (
    <div className="filter-pills" role="group" aria-label="Filtrer les tâches">
      {TASK_FILTERS.map((f) => (
        <button
          key={f.value}
          type="button"
          className={`filter-pill-btn ${value === f.value ? 'is-active' : ''}`}
          aria-pressed={value === f.value}
          onClick={() => onChange(f.value)}
        >
          {f.label}
        </button>
      ))}
    </div>
  )
}

const LocalizedTaskFilter = withLocalization(TaskFilter)

export default LocalizedTaskFilter

