import { withLocalization } from '../i18n/withLocalization.jsx'
// Message d'erreur convivial (section 9.2 : --error-ink + bi-exclamation-circle, role="alert")
// Props : message, title (facultatif), variant ('banner' | 'card'), children (facultatif)
function ErrorMessage({ message, title, variant = 'banner', children }) {
  if (variant === 'card') {
    return (
      <div
        className="glass text-center py-5 px-4 d-flex flex-column align-items-center"
        role="alert"
      >
        <div className="empty-state-badge is-error" aria-hidden="true">
          <i className="bi bi-exclamation-circle"></i>
        </div>
        {title && <h2 className="h5 fw-bold mb-2">{title}</h2>}
        <p
          className="text-muted-skillup mb-0"
          style={{ maxWidth: '400px', lineHeight: 1.55 }}
        >
          {message}
        </p>
        {children && <div className="mt-4">{children}</div>}
      </div>
    )
  }

  return (
    <div className="skillup-error" role="alert">
      <i className="bi bi-exclamation-circle fs-5 flex-shrink-0" aria-hidden="true"></i>
      <div>{message}</div>
    </div>
  )
}

const LocalizedErrorMessage = withLocalization(ErrorMessage)

export default LocalizedErrorMessage

