// En-tête de la vue d'un sujet : synthèse, maîtrise et galerie de planches exportables
import { withLocalization } from '../../i18n/withLocalization.jsx'
import { Link } from 'react-router-dom'
import { downloadSvgFile } from '../../utils/mediaExport.js'

function SubjectHero({
  activeCleanSvg,
  activePlate,
  activeVisualSrc,
  chaptersCount,
  completedChaptersCount,
  currentProgress,
  exportNotice,
  exportTitle,
  gallery,
  handleDownloadPng,
  heroTitleRef,
  isExportingPng,
  masteryPercent,
  persistedQuizTotal,
  profile,
  setSelectedPlateId,
  showRawDescriptorBadge,
}) {
  return (
    <section className="glass p-4 p-md-5 mb-4" aria-labelledby="subject-hero-title">
      <div className="row g-4 g-lg-5 align-items-center">
        <div className="col-12 col-lg-7 min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
            <span className="badge-categorie">
              <span className="badge-categorie-text">{profile.domainLabel}</span>
            </span>
            {profile.axisLabel ? (
              <span className="pill-cat">
                <i className="bi bi-bullseye text-accent" aria-hidden="true"></i>
                <span>{profile.axisLabel}</span>
              </span>
            ) : null}
            <span className="pill-cat">
              <i
                className={`bi ${profile.isCurated ? 'bi-patch-check' : 'bi-cpu'} text-accent`}
                aria-hidden="true"
              ></i>
              <span>{profile.isCurated ? 'Cours curé' : 'Fiche générée automatiquement'}</span>
            </span>
            {showRawDescriptorBadge ? (
              <span className="pill-cat subject-raw-descriptor">
                {`Descripteur : ${profile.rawSubject}`}
              </span>
            ) : null}
          </div>

          {!profile.isCurated ? (
            <p className="subject-generated-note mb-2 d-flex align-items-baseline gap-1">
              <i className="bi bi-info-circle flex-shrink-0" aria-hidden="true"></i>
              <span>
                Cette fiche est construite automatiquement à partir du sujet Open Library : vérifie
                les notions dans les ouvrages proposés.
              </span>
            </p>
          ) : null}

          <h1
            ref={heroTitleRef}
            tabIndex={-1}
            id="subject-hero-title"
            className="subject-hero-title fw-bold mb-2"
          >
            {profile.displayTitle}
            {profile.qualifier ? (
              <span className="subject-hero-qualifier"> · {profile.qualifier}</span>
            ) : null}
          </h1>

          <p className="text-muted-skillup mb-4 subject-hero-summary">{profile.summary}</p>

          {/* Repères d'étude chiffrés */}
          <div className="subject-metrics-strip mb-3">
            <div className="glass-inner subject-metric-pill">
              <span className="subject-metric-label">Niveau</span>
              <span className="subject-metric-value">{profile.level}</span>
            </div>
            <div className="glass-inner subject-metric-pill">
              <span className="subject-metric-label">Temps conseillé</span>
              <span className="subject-metric-value tabular-nums">
                {profile.estimatedDuration}
              </span>
            </div>
            <div className="glass-inner subject-metric-pill">
              <span className="subject-metric-label">Contenu du cours</span>
              <span className="subject-metric-value tabular-nums">
                {`${chaptersCount} chapitres · ${profile.keyConcepts.length} notions`}
              </span>
            </div>
          </div>

          {/* Ruban de progression persistée (chapitres lus + meilleur score mini-quiz) */}
          <div className="glass-inner subject-course-progress mb-4">
            <div className="subject-course-progress-meter">
              <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                <span className="small fw-bold text-white">Maîtrise du cours</span>
                <span className="small text-muted-skillup tabular-nums">
                  {`${completedChaptersCount}/${chaptersCount} chapitres · Meilleur quiz ${currentProgress.bestQuizScore}/${persistedQuizTotal || 4}`}
                </span>
              </div>
              <div
                className="subject-course-progress-track"
                role="progressbar"
                aria-valuenow={masteryPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progression du cours"
              >
                <div
                  className="subject-course-progress-fill"
                  style={{ width: `${masteryPercent}%` }}
                ></div>
              </div>
            </div>

            <div className="subject-course-progress-badges">
              <span className="badge-terminee tabular-nums">
                <i className="bi bi-award" aria-hidden="true"></i>
                <span>{`${masteryPercent}% lu`}</span>
              </span>
            </div>
          </div>

          {/* Doubles actions : Assistant IA contextuel + Recherche élargie catalogue */}
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Link
              to="/assistant"
              state={{ initialPrompt: profile.aiPrompt }}
              className="btn-skillup text-decoration-none"
            >
              <i className="bi bi-stars" aria-hidden="true"></i>
              <span>Étudier ce sujet avec l&apos;IA</span>
            </Link>

            <Link
              to={`/ressources?q=${encodeURIComponent(profile.searchQuery)}`}
              className="btn-glass text-decoration-none"
            >
              <i className="bi bi-search" aria-hidden="true"></i>
              <span>Explorer dans le catalogue</span>
            </Link>
          </div>
        </div>

        {/* Galerie multi-planches SVG sécurisée dans <img> + export PNG / SVG */}
        <div className="col-12 col-lg-5">
          <div className="glass-inner p-3 subject-visual-card subject-visual-gallery">
            <div className="d-flex align-items-center justify-content-between gap-2">
              <span className="eyebrow">
                {activePlate?.title || 'Visuel thématique'}
              </span>
              <span className="text-subtle-skillup small tabular-nums">
                {gallery.length > 0
                  ? `${Math.max(
                      1,
                      gallery.findIndex((p) => p.id === activePlate?.id) + 1,
                    )}/${gallery.length} · 800 × 500`
                  : '800 × 500'}
              </span>
            </div>

            {activeVisualSrc ? (
              <div className="studio-image-frame subject-visual-stage">
                <img
                  src={activeVisualSrc}
                  alt={
                    activePlate?.alt ||
                    `Illustration pédagogique pour ${profile.displayTitle}`
                  }
                  className="studio-image-preview"
                  width="800"
                  height="500"
                />
              </div>
            ) : null}

            {activePlate?.caption ? (
              <p className="subject-visual-caption mb-0">{activePlate.caption}</p>
            ) : null}

            {/* Sélecteur de planches visuelles (Vue globale / Flux / Feuille de route) */}
            {gallery.length > 1 ? (
              <div
                className="subject-visual-thumbs"
                role="group"
                aria-label="Planches visuelles du cours"
              >
                {gallery.map((plate) => {
                  const isActivePlate = plate.id === activePlate?.id
                  return (
                    <button
                      key={plate.id}
                      type="button"
                      className={`subject-visual-thumb ${isActivePlate ? 'is-active' : ''}`}
                      aria-pressed={isActivePlate}
                      title={plate.title}
                      onClick={() => setSelectedPlateId(plate.id)}
                    >
                      <img
                        src={plate.dataUrl}
                        alt=""
                        aria-hidden="true"
                        className="subject-visual-thumb-img"
                        width="160"
                        height="100"
                      />
                      <span className="subject-visual-thumb-label">{plate.title}</span>
                    </button>
                  )
                })}
              </div>
            ) : null}

            <div className="subject-visual-export-bar">
              <button
                type="button"
                className="btn-glass btn-sm subject-export-btn"
                onClick={handleDownloadPng}
                disabled={!activeCleanSvg || isExportingPng}
              >
                <i className="bi bi-download" aria-hidden="true"></i>
                <span>{isExportingPng ? 'Export PNG…' : 'Télécharger .png'}</span>
              </button>

              <button
                type="button"
                className="btn-glass btn-sm subject-export-btn"
                onClick={() => downloadSvgFile(activeCleanSvg, exportTitle)}
                disabled={!activeCleanSvg}
              >
                <i className="bi bi-filetype-svg" aria-hidden="true"></i>
                <span>.svg</span>
              </button>
            </div>

            {exportNotice ? (
              <div className="skillup-field-error mt-1" role="alert">
                <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                <span>{exportNotice}</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}

const LocalizedSubjectHero = withLocalization(SubjectHero)

export default LocalizedSubjectHero
