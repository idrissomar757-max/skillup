import { withLocalization } from '../i18n/withLocalization.jsx'
// Affichage d'un état vide : carte verre (ou bloc intégré) + badge icône 84×84 px + titre + message (+ CTA)
// Props : message, title (facultatif), icon (classe bootstrap-icons), embedded (booléen), children (facultatif)
function EmptyState({ title, message, icon = 'bi-inbox', embedded = false, children }) {
  return (
    <div
      className={`${
        embedded ? 'py-4 px-3' : 'glass py-5 px-4'
      } text-center d-flex flex-column align-items-center`}
      role="status"
    >
      <div className="empty-state-badge" aria-hidden="true">
        <i className={`bi ${icon}`}></i>
      </div>
      {title && <h2 className="h5 fw-bold mb-2">{title}</h2>}
      <p
        className="text-muted-skillup mb-0"
        style={{ maxWidth: '380px', lineHeight: 1.55 }}
      >
        {message}
      </p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}

const LocalizedEmptyState = withLocalization(EmptyState)

export default LocalizedEmptyState

