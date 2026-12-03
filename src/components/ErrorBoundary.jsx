import { Component } from 'react'
import ErrorMessage from './ErrorMessage.jsx'
import { withLocalization } from '../i18n/withLocalization.jsx'

function ErrorBoundaryFallback({ title, message, onReset }) {
  return (
    <div className="py-4">
      <ErrorMessage variant="card" title={title} message={message}>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <button type="button" className="btn-glass" onClick={onReset}>
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            <span>Réessayer</span>
          </button>
          <button
            type="button"
            className="btn-snow"
            onClick={() => window.location.reload()}
          >
            <i className="bi bi-bootstrap-reboot" aria-hidden="true"></i>
            <span>Recharger la page</span>
          </button>
        </div>
      </ErrorMessage>
    </div>
  )
}

const LocalizedFallback = withLocalization(ErrorBoundaryFallback)

// Barrière d'erreur React pour protéger les composants chargés en lazy / <Suspense> (S1)
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      lastResetKey: props.resetKey,
    }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.lastResetKey) {
      return {
        hasError: false,
        lastResetKey: props.resetKey,
      }
    }
    return null
  }

  handleReset = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (this.state.hasError) {
      return (
        <LocalizedFallback
          title={this.props.title || 'Une erreur est survenue'}
          message={
            this.props.message ||
            "Impossible d'afficher cette section pour le moment."
          }
          onReset={this.handleReset}
        />
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
