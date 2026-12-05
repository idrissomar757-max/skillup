import { withLocalization } from '../i18n/withLocalization.jsx'
import { useId, useState } from 'react'
import { useLanguage } from '../i18n/languageCore.js'
import { translateText } from '../i18n/translations.js'
import { toUniqueTextList } from '../utils/textList.js'

// Fiche mémo synthétique : règle d'or, repères essentiels et checklist interactive de révision
// Props : memoCard ({ title, goldenRule, items, checklist }), subjectTitle
function SubjectMemoCard({ memoCard = null, subjectTitle = '' }) {
  const { language } = useLanguage()
  const headingId = useId()
  const [checkedItems, setCheckedItems] = useState({})

  if (!memoCard) {
    return null
  }

  const items = Array.isArray(memoCard.items) ? memoCard.items.filter((it) => it && it.id) : []
  // Textes uniques : chaque élément sert de key (et de clé dans checkedItems)
  const checklist = toUniqueTextList(memoCard.checklist)

  if (!memoCard.goldenRule && items.length === 0 && checklist.length === 0) {
    return null
  }

  const checkedCount = checklist.reduce(
    (acc, entry) => (checkedItems[entry] ? acc + 1 : acc),
    0,
  )

  function handleToggleChecklistItem(entry) {
    setCheckedItems((prev) => ({
      ...prev,
      [entry]: !prev[entry],
    }))
  }

  return (
    <section className="glass subject-memo-card h-100" aria-labelledby={headingId}>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
        <div>
          <div className="eyebrow mb-1">
            <span>Fiche mémo</span>
            {subjectTitle ? (
              <span translate="no">{` · ${translateText(subjectTitle, language)}`}</span>
            ) : null}
          </div>
          <h2 id={headingId} className="h5 fw-bold mb-0">
            {memoCard.title || 'Mémo Express'}
          </h2>
        </div>

        {checklist.length > 0 ? (
          <span className="pill-cat tabular-nums">
            <i className="bi bi-check2-square subject-mint-icon" aria-hidden="true"></i>
            <span>{`${checkedCount} / ${checklist.length} validés`}</span>
          </span>
        ) : null}
      </div>

      {memoCard.goldenRule ? (
        <div className="subject-memo-golden-rule">
          <div className="eyebrow mb-1">Règle d&apos;or</div>
          <p className="mb-0">{memoCard.goldenRule}</p>
        </div>
      ) : null}

      {items.length > 0 ? (
        <div>
          <div className="eyebrow mb-2">Repères essentiels</div>
          <div className="subject-memo-grid">
            {items.map((item) => (
              <div key={item.id} className="subject-memo-item">
                <div className="subject-memo-item-label">{item.label}</div>
                <div className="subject-memo-item-value">{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {checklist.length > 0 ? (
        <div>
          <div className="eyebrow mb-2">Checklist de révision</div>
          <ul className="subject-memo-checklist">
            {checklist.map((entry) => {
              const isChecked = Boolean(checkedItems[entry])
              return (
                <li key={entry}>
                  <label
                    className={`subject-memo-check-item ${isChecked ? 'is-checked' : ''}`}
                  >
                    <span className="task-check-wrap">
                      <input
                        type="checkbox"
                        className="task-checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleChecklistItem(entry)}
                        aria-label={`Valider le point de révision : ${entry}`}
                      />
                    </span>
                    <span className="small text-white pt-1">{entry}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </section>
  )
}

const LocalizedSubjectMemoCard = withLocalization(SubjectMemoCard)

export default LocalizedSubjectMemoCard

