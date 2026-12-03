// Section 7 de la vue d'un sujet : sujets connexes et ouvrages associés (Open Library)
import { withLocalization } from '../../i18n/withLocalization.jsx'
import { Link } from 'react-router-dom'
import ResourceCard from '../ResourceCard.jsx'
import Spinner from '../Spinner.jsx'
import ErrorMessage from '../ErrorMessage.jsx'
import EmptyState from '../EmptyState.jsx'
import { buildSubjectUrl } from '../../utils/subjectDetailHelpers.js'

function SubjectResourcesSection({
  cleanFromId,
  error,
  fromHome,
  fromResource,
  isFavorite,
  isLoading,
  nextTopics,
  nextTrail,
  onRetry,
  onToggleFavorite,
  profile,
  relatedSubjects,
  resources,
  returnSection,
}) {
  return (
    <section id="subject-section-ressources" aria-labelledby="subject-resources-heading">
      {nextTopics.length > 0 ? (
        <div className="glass p-4 mb-4">
          <div className="eyebrow mb-1">Continuer l&apos;exploration</div>
          <h2 className="h5 fw-bold mb-3">Sujets connexes</h2>
          <div className="d-flex flex-wrap gap-2">
            {nextTopics.map((topic) => (
              <Link
                key={topic}
                to={buildSubjectUrl(topic, {
                  fromId: cleanFromId,
                  homeOrigin: fromHome,
                })}
                state={{
                  fromResource: fromResource || undefined,
                  relatedSubjects,
                  fromHome: fromHome || undefined,
                  returnSection: returnSection || undefined,
                  subjectTrail: nextTrail,
                }}
                className="glass-inner detail-subject-pill text-decoration-none"
              >
                <span>{topic}</span>
                <i className="bi bi-arrow-up-right small" aria-hidden="true"></i>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <div className="eyebrow mb-1">Catalogue Open Library</div>
          <h2 id="subject-resources-heading" className="h4 fw-bold mb-0">
            Documents &amp; ouvrages associés
          </h2>
        </div>

        <Link
          to={`/ressources?q=${encodeURIComponent(profile.searchQuery)}`}
          className="link-accent small text-decoration-none fw-semibold"
        >
          <span>Voir tout dans le catalogue</span>
          <i className="bi bi-arrow-right" aria-hidden="true"></i>
        </Link>
      </div>

      {isLoading ? (
        <Spinner message={`Recherche d'ouvrages sur « ${profile.displayTitle} »…`} />
      ) : error ? (
        <ErrorMessage
          variant="card"
          title="Open Library ne répond pas"
          message={error}
        >
          {typeof onRetry === 'function' ? (
            <button type="button" className="btn-glass" onClick={onRetry}>
              <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
              <span>Réessayer</span>
            </button>
          ) : null}
        </ErrorMessage>
      ) : resources.length === 0 ? (
        <EmptyState
          icon="bi-journal-bookmark"
          title="Aucun ouvrage direct trouvé"
          message={`Open Library n'a retourné aucun livre pour « ${profile.searchQuery} ». Tu peux explorer le catalogue ou interroger l'Assistant IA sur ce sujet.`}
        >
          <div className="d-flex flex-wrap justify-content-center gap-2">
            {typeof onRetry === 'function' ? (
              <button type="button" className="btn-glass" onClick={onRetry}>
                <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
                <span>Réessayer</span>
              </button>
            ) : null}
            <Link
              to="/assistant"
              state={{ initialPrompt: profile.aiPrompt }}
              className="btn-glass text-decoration-none"
            >
              <i className="bi bi-stars" aria-hidden="true"></i>
              <span>Étudier avec l&apos;IA</span>
            </Link>
            <Link to="/ressources" className="btn-glass text-decoration-none">
              <span>Parcourir le catalogue</span>
            </Link>
          </div>
        </EmptyState>
      ) : (
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xxl-4 g-4">
          {resources.map((resource) => (
            <div className="col" key={resource.id}>
              <ResourceCard
                resource={resource}
                headingLevel="h3"
                isFavorite={isFavorite ? isFavorite(resource.id) : false}
                onToggleFavorite={onToggleFavorite}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

const LocalizedSubjectResourcesSection = withLocalization(SubjectResourcesSection)

export default LocalizedSubjectResourcesSection
