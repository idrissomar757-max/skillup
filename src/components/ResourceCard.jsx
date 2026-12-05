import { withLocalization } from '../i18n/withLocalization.jsx'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getCoverUrl } from '../utils/helpers.js'
import { buildGuaranteedResourceSubjects } from '../utils/resourceSubjects.js'
import { useLanguage } from '../i18n/languageCore.js'
import FavoriteButton from './FavoriteButton.jsx'

const UNKNOWN_AUTHOR_SENTINELS = new Set([
  'Auteur inconnu',
  'Unknown author',
  'مؤلف غير معروف',
])
const UNTITLED_SENTINELS = new Set(['Sans titre', 'Untitled', 'بلا عنوان'])

// Carte ressource horizontale .glass (section 9.4) :
// couverture cliquable à gauche, badge catégorie orange clair, titre cliquable, auteur, année ;
// cœur en haut à droite, bouton rond ↗ en bas à droite.
// Props : resource (7.1), isFavorite (booléen), onToggleFavorite (callback), headingLevel ('h2' | 'h3')
function ResourceCard({
  resource,
  isFavorite = false,
  onToggleFavorite,
  prioritizeCover = false,
  headingLevel = 'h2',
  // false : masque les sujets bruts d'Open Library (en anglais), la catégorie traduite suffit
  showSubjects = true,
}) {
  const { language } = useLanguage()
  const [loadedUrl, setLoadedUrl] = useState(null)
  const [failedUrl, setFailedUrl] = useState(null)

  if (
    !resource ||
    typeof resource !== 'object' ||
    typeof resource.id !== 'string' ||
    !resource.id.trim()
  ) {
    return null
  }

  const rawTitle = typeof resource.title === 'string' ? resource.title.trim() : ''
  const hasRealTitle = Boolean(rawTitle) && !UNTITLED_SENTINELS.has(rawTitle)
  const safeTitle = hasRealTitle
    ? rawTitle
    : language === 'en'
      ? 'Untitled'
      : language === 'ar'
        ? 'بلا عنوان'
        : 'Sans titre'

  const rawAuthor = typeof resource.author === 'string' ? resource.author.trim() : ''
  const hasRealAuthor = Boolean(rawAuthor) && !UNKNOWN_AUTHOR_SENTINELS.has(rawAuthor)
  const safeAuthor = hasRealAuthor
    ? rawAuthor
    : language === 'en'
      ? 'Unknown author'
      : language === 'ar'
        ? 'مؤلف غير معروف'
        : 'Auteur inconnu'

  const coverUrl = getCoverUrl(resource.coverId, 'M')
  const retinaCoverUrl = getCoverUrl(resource.coverId, 'L')
  const imgLoaded = Boolean(coverUrl) && loadedUrl === coverUrl
  const imgError = Boolean(coverUrl) && failedUrl === coverUrl
  const showImage = Boolean(coverUrl) && !imgError
  const cleanResourceId = resource.id.trim()
  const detailPath = `/ressources/${encodeURIComponent(cleanResourceId)}`
  const allCardSubjects = buildGuaranteedResourceSubjects({
    baseSubjects: resource.subjects,
    category: resource.category,
    title: hasRealTitle ? rawTitle : 'Sans titre',
    limit: 6,
  })
  const visibleCardSubjects = allCardSubjects.slice(0, 2)
  const HeadingTag = headingLevel === 'h3' ? 'h3' : 'h2'

  return (
    <article className="glass glass-interactive resource-card">
      {/* Couverture cliquable à gauche : fond stylisé permanent, vraie image superposée une fois chargée */}
      <Link
        to={detailPath}
        state={{ resource }}
        className="resource-cover-wrap resource-cover-link"
        tabIndex={-1}
        aria-hidden="true"
      >
        <div className="book-cover-fallback" aria-hidden="true">
          <span
            className="book-cover-fallback-title"
            translate={hasRealTitle ? 'no' : undefined}
            dir="auto"
          >
            {safeTitle}
          </span>
          <div className="book-cover-fallback-footer">
            <span
              className="book-cover-fallback-author"
              translate={hasRealAuthor ? 'no' : undefined}
              dir="auto"
            >
              {safeAuthor}
            </span>
            <span className="book-cover-fallback-dot"></span>
          </div>
        </div>

        {showImage && (
          <img
            key={coverUrl}
            src={coverUrl}
            srcSet={retinaCoverUrl ? `${coverUrl} 1x, ${retinaCoverUrl} 2x` : undefined}
            alt=""
            aria-hidden="true"
            className={`resource-cover-img ${imgLoaded ? 'is-loaded' : ''}`}
            loading={prioritizeCover ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={prioritizeCover ? 'high' : 'auto'}
            onLoad={(e) => {
              // Open Library renvoie un GIF 1x1 transparent quand la couverture n'existe pas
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

      {/* Informations à droite */}
      <div className="resource-card-body">
        <div className="d-flex justify-content-between align-items-start gap-2">
          <span className="badge-categorie" title={resource.category}>
            <span className="badge-categorie-text">{resource.category}</span>
          </span>
          {onToggleFavorite && (
            <FavoriteButton
              isFavorite={isFavorite}
              onToggle={() => onToggleFavorite(resource)}
              resourceTitle={safeTitle}
            />
          )}
        </div>

        <HeadingTag className="resource-title">
          <Link
            to={detailPath}
            state={{ resource }}
            className="resource-title-link"
            title={safeTitle}
            translate={hasRealTitle ? 'no' : undefined}
          >
            <span translate={hasRealTitle ? 'no' : undefined} dir="auto">
              {safeTitle}
            </span>
          </Link>
        </HeadingTag>
        <p
          className="text-muted-skillup small mb-2 text-truncate"
          translate={hasRealAuthor ? 'no' : undefined}
          dir="auto"
        >
          {safeAuthor}
        </p>

        {showSubjects && visibleCardSubjects.length > 0 && (
          <div
            className="d-flex flex-wrap gap-1 mb-2 resource-card-subjects"
            role="group"
            aria-label="Sujets associés"
          >
            {visibleCardSubjects.map((sujet) => (
              <Link
                key={sujet}
                to={`/ressources?fiche=${encodeURIComponent(sujet)}&from=${encodeURIComponent(cleanResourceId)}`}
                state={{
                  fromResource: { ...resource, subjects: allCardSubjects },
                  relatedSubjects: allCardSubjects,
                }}
                className="glass-inner detail-subject-pill text-decoration-none"
              >
                <span className="text-truncate" dir="auto">
                  {sujet}
                </span>
                <i className="bi bi-arrow-up-right small flex-shrink-0" aria-hidden="true"></i>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-auto d-flex justify-content-between align-items-end gap-2 pt-1">
          {resource.year ? (
            <span className="text-subtle-skillup tabular-nums d-inline-flex align-items-center gap-1">
              <i className="bi bi-calendar3" aria-hidden="true"></i>
              <span>{resource.year}</span>
            </span>
          ) : (
            <span></span>
          )}

          <Link
            to={detailPath}
            state={{ resource }}
            className="btn-card-arrow"
            aria-label={`Voir les détails de ${safeTitle}`}
            title="Voir les détails"
          >
            <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
          </Link>
        </div>
      </div>
    </article>
  )
}

const LocalizedResourceCard = withLocalization(ResourceCard)

export default LocalizedResourceCard
