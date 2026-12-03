import { withLocalization } from '../i18n/withLocalization.jsx'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import FavoriteButton from './FavoriteButton.jsx'
import { getCoverUrl } from '../utils/helpers.js'

// Sélection de Cours & Ressources Populaires (◇ 05 — inspirée de Learnify "Popular Courses")
const POPULAR_COURSES = [
  {
    id: 'OL4617640W',
    title: 'The C Programming Language',
    author: 'Brian W. Kernighan & Dennis M. Ritchie',
    category: 'Programmation',
    domainKey: 'programming',
    year: 1988,
    coverId: 6684943,
    badge: 'Classique',
    badgeClass: 'is-bestseller',
    lessons: '8 chapitres',
    level: 'Fondamental',
    summary: 'Maîtrise la gestion mémoire, les pointeurs, les structures et l’architecture bas niveau.',
    aiPrompt: '/expliquer Les pointeurs, l’allocation mémoire et les structures en langage C',
  },
  {
    id: 'OL15444205W',
    title: 'Eloquent JavaScript',
    author: 'Marijn Haverbeke',
    category: 'JavaScript',
    domainKey: 'javascript',
    year: 2018,
    coverId: 7082166,
    badge: 'Classique',
    badgeClass: 'is-hot',
    lessons: '21 chapitres',
    level: 'Intermédiaire',
    summary: 'Des fermetures (closures) et fonctions d’ordre supérieur jusqu’au DOM, événements et asynchrone.',
    aiPrompt: '/quiz Les closures, les promesses async/await et le DOM en JavaScript moderne',
  },
  {
    id: 'OL19293745W',
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    category: 'Bases de données',
    domainKey: 'databases',
    year: 2017,
    coverId: 8434671,
    badge: 'Référence',
    badgeClass: 'is-recommended',
    lessons: '12 chapitres',
    level: 'Avancé',
    summary: 'Modèles de données, stockage et index, transactions, réplication et partitionnement.',
    aiPrompt: '/resumer Les propriétés ACID, l’indexation B-Tree et l’optimisation des requêtes SQL',
  },
  {
    id: 'OL2896994W',
    title: 'Artificial Intelligence: A Modern Approach',
    author: 'Stuart Russell & Peter Norvig',
    category: 'Intelligence artificielle',
    domainKey: 'artificial intelligence',
    year: 2020,
    coverId: 92018,
    badge: 'Référence',
    badgeClass: 'is-new',
    lessons: '28 chapitres',
    level: 'Complet',
    summary: 'Algorithmes de recherche, apprentissage automatique, réseaux de neurones et traitement du langage.',
    aiPrompt: '/image Schéma pédagogique des grandes familles de l’Intelligence Artificielle et du Machine Learning',
  },
]

function CourseBookShowcase({ courseItem, courseResource }) {
  const [loadedUrl, setLoadedUrl] = useState(null)
  const [failedUrl, setFailedUrl] = useState(null)
  const coverUrl = getCoverUrl(courseItem.coverId, 'M')
  const showImage = Boolean(coverUrl) && failedUrl !== coverUrl
  const isLoaded = Boolean(coverUrl) && loadedUrl === coverUrl
  const detailPath = `/ressources/${encodeURIComponent(courseItem.id)}`

  return (
    <Link
      to={detailPath}
      state={{ resource: courseResource }}
      className="home-course-book-frame"
      tabIndex={-1}
      aria-hidden="true"
    >
      <div className="book-cover-fallback" aria-hidden="true">
        <span className="book-cover-fallback-title">{courseItem.title}</span>
        <div className="book-cover-fallback-footer">
          <span className="book-cover-fallback-author">{courseItem.author}</span>
          <span className="book-cover-fallback-dot"></span>
        </div>
      </div>

      {showImage && (
        <img
          key={coverUrl}
          src={coverUrl}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className={`home-course-book-img ${isLoaded ? 'is-loaded' : ''}`}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 1 && e.currentTarget.naturalHeight > 1) {
              setLoadedUrl(coverUrl)
            } else {
              setFailedUrl(coverUrl)
            }
          }}
          onError={() => setFailedUrl(coverUrl)}
        />
      )}
    </Link>
  )
}

function HomeMediaCarousel({ isFavorite, onToggleFavorite }) {
  // Filtre des Cours Populaires (◇ 05)
  const [courseFilter, setCourseFilter] = useState('all')

  const filteredCourses = POPULAR_COURSES.filter((courseItem) => {
    if (courseFilter === 'all') return true
    return courseItem.domainKey === courseFilter
  })

  return (
    <>
      {/* ◇ 05 · COURS & RESSOURCES POPULAIRES (Inspiré de l'image Learnify "Popular Courses") */}
      <section
        id="home-section-courses"
        aria-label="Cours et ressources populaires"
        className="mb-5 home-reveal is-visible"
      >
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-end gap-3 mb-4">
          <div>
            <div className="home-chapter-tag mb-2">
              <span className="home-chapter-diamond" aria-hidden="true">
                ◇
              </span>
              <span>· SÉLECTION ACADÉMIQUE &amp; PARCOURS</span>
            </div>
            <h2 className="h3 fw-bold mb-1">
              Cours &amp; ouvrages <span className="text-accent">populaires</span>
            </h2>
            <p className="text-muted-skillup small mb-0">
              Ajoute les ouvrages de référence à tes favoris en un clic ou ouvre-les directement
              avec le Tuteur IA.
            </p>
          </div>

          <div className="filter-pills" role="tablist" aria-label="Filtrer les cours populaires">
            <button
              type="button"
              role="tab"
              aria-selected={courseFilter === 'all'}
              className={`filter-pill-btn ${courseFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setCourseFilter('all')}
            >
              Tous
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={courseFilter === 'programming'}
              className={`filter-pill-btn ${courseFilter === 'programming' ? 'is-active' : ''}`}
              onClick={() => setCourseFilter('programming')}
            >
              Programmation
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={courseFilter === 'javascript'}
              className={`filter-pill-btn ${courseFilter === 'javascript' ? 'is-active' : ''}`}
              onClick={() => setCourseFilter('javascript')}
            >
              Web &amp; JS
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={courseFilter === 'databases'}
              className={`filter-pill-btn ${courseFilter === 'databases' ? 'is-active' : ''}`}
              onClick={() => setCourseFilter('databases')}
            >
              SQL &amp; Données
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={courseFilter === 'artificial intelligence'}
              className={`filter-pill-btn ${courseFilter === 'artificial intelligence' ? 'is-active' : ''}`}
              onClick={() => setCourseFilter('artificial intelligence')}
            >
              IA
            </button>
          </div>
        </div>

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-4">
          {filteredCourses.map((courseItem) => {
            const favActive = typeof isFavorite === 'function' ? isFavorite(courseItem.id) : false
            const courseResource = {
              id: courseItem.id,
              title: courseItem.title,
              author: courseItem.author,
              category: courseItem.category,
              year: courseItem.year,
              coverId: courseItem.coverId,
            }
            return (
              <div className="col" key={courseItem.id}>
                <article className="glass home-course-card h-100 d-flex flex-column">
                  <div className="home-course-visual">
                    <span className={`home-course-ribbon ${courseItem.badgeClass}`}>
                      {courseItem.badge}
                    </span>
                    {typeof onToggleFavorite === 'function' && (
                      <FavoriteButton
                        isFavorite={favActive}
                        onToggle={() => onToggleFavorite(courseResource)}
                        resourceTitle={courseItem.title}
                        className="home-course-fav"
                      />
                    )}
                    <CourseBookShowcase
                      courseItem={courseItem}
                      courseResource={courseResource}
                    />
                    <span className="home-course-year-pill tabular-nums" aria-hidden="true">
                      {courseItem.year}
                    </span>
                  </div>

                  <div className="p-3 p-sm-4 d-flex flex-column flex-grow-1">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="badge-categorie">{courseItem.category}</span>
                      <span className="text-subtle-skillup tabular-nums">
                        <i className="bi bi-layers me-1" aria-hidden="true"></i>
                        {courseItem.lessons}
                      </span>
                    </div>

                    <h3 className="h6 fw-bold mb-1">
                      <Link
                        to={`/ressources/${encodeURIComponent(courseItem.id)}`}
                        state={{ resource: courseResource }}
                        className="text-decoration-none text-white"
                      >
                        {courseItem.title}
                      </Link>
                    </h3>
                    <p className="text-subtle-skillup mb-2">{courseItem.author}</p>
                    <p className="text-muted-skillup small mb-3 flex-grow-1">
                      {courseItem.summary}
                    </p>

                    <div className="d-flex align-items-center justify-content-between gap-2 pt-3 home-divider">
                      <Link
                        to={`/ressources/${encodeURIComponent(courseItem.id)}`}
                        state={{ resource: courseResource }}
                        className="link-accent small"
                      >
                        <span>Voir la fiche</span>
                        <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
                      </Link>

                      <Link
                        to="/assistant"
                        state={{ initialPrompt: courseItem.aiPrompt }}
                        className="home-assistant-chip"
                      >
                        <i className="bi bi-stars" aria-hidden="true"></i>
                        <span>Étudier avec l&apos;IA</span>
                      </Link>
                    </div>
                  </div>
                </article>
              </div>
            )
          })}
        </div>

        <div className="text-center mt-4">
          <Link to="/ressources" className="btn-glass">
            <span>Explorer tout le catalogue Open Library</span>
            <i className="bi bi-arrow-right" aria-hidden="true"></i>
          </Link>
        </div>
      </section>

    </>
  )
}

const LocalizedHomeMediaCarousel = withLocalization(HomeMediaCarousel)

export default LocalizedHomeMediaCarousel

