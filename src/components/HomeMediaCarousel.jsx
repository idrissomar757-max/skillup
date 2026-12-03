import { withLocalization } from '../i18n/withLocalization.jsx'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FavoriteButton from './FavoriteButton.jsx'
import { getCoverUrl } from '../utils/helpers.js'

// Modes interactifs du Playground IA (◇ 04 — inspiré de Gcore "Discover the AI Realm")
const AI_PLAYGROUND_PRESETS = [
  {
    id: 'preset-quiz',
    icon: 'bi-patch-question-fill',
    tag: '/quiz',
    title: 'Quiz QCM Interactif',
    desc: 'Génère un test d’auto-évaluation ciblé avec correction détaillée',
    defaultPrompt: '/quiz Les jointures SQL, index et clés étrangères',
  },
  {
    id: 'preset-image',
    icon: 'bi-image-fill',
    tag: '/image',
    title: 'Schéma Visuel HD (.png / .svg)',
    desc: 'Crée un diagramme d’architecture vectoriel téléchargeable',
    defaultPrompt: '/image Architecture complète d’une application React avec API REST et cache',
  },
  {
    id: 'preset-video',
    icon: 'bi-film',
    tag: '/video',
    title: 'Capsule Vidéo Animée (.webm)',
    desc: 'Produit une vidéo pédagogique multi-scènes avec voix off et sous-titres',
    defaultPrompt: '/video Fonctionnement du protocole HTTPS et du handshake TLS',
  },
  {
    id: 'preset-explain',
    icon: 'bi-lightbulb-fill',
    tag: '/expliquer',
    title: 'Explication & Exemple Code',
    desc: 'Décortique un concept complexe étape par étape avec un cas concret',
    defaultPrompt: '/expliquer La différence entre programmation synchrone, Promise et async/await',
  },
]

// Sélection de Cours & Ressources Populaires (◇ 05 — inspirée de Learnify "Popular Courses")
const POPULAR_COURSES = [
  {
    id: 'OL4617640W',
    title: 'The C Programming Language (ANSI C)',
    author: 'Brian W. Kernighan & Dennis M. Ritchie',
    category: 'Programmation',
    domainKey: 'programming',
    year: 1988,
    coverId: 6684943,
    badge: 'Incontournable',
    badgeClass: 'is-bestseller',
    lessons: '8 chapitres clés',
    level: 'Fondamental',
    summary: 'Maîtrise la gestion mémoire, les pointeurs, les structures et l’architecture bas niveau.',
    aiPrompt: '/expliquer Les pointeurs, l’allocation mémoire et les structures en langage C',
  },
  {
    id: 'OL15444205W',
    title: 'Eloquent JavaScript : Modern Web Architecture',
    author: 'Marijn Haverbeke',
    category: 'JavaScript',
    domainKey: 'javascript',
    year: 2018,
    coverId: 7082166,
    badge: 'Populaire',
    badgeClass: 'is-hot',
    lessons: '12 modules pratiques',
    level: 'Intermédiaire',
    summary: 'Des fermetures (closures) et fonctions d’ordre supérieur jusqu’au DOM, événements et asynchrone.',
    aiPrompt: '/quiz Les closures, les promesses async/await et le DOM en JavaScript moderne',
  },
  {
    id: 'OL19293745W',
    title: 'Designing Data-Intensive Applications & SQL',
    author: 'Martin Kleppmann',
    category: 'Bases de données',
    domainKey: 'databases',
    year: 2017,
    coverId: 8434671,
    badge: 'Recommandé',
    badgeClass: 'is-recommended',
    lessons: '10 chapitres systèmes',
    level: 'Avancé',
    summary: 'Modélisation relationnelle, index B-Tree, transactions ACID, réplication et partitionnement.',
    aiPrompt: '/resumer Les propriétés ACID, l’indexation B-Tree et l’optimisation des requêtes SQL',
  },
  {
    id: 'OL2896994W',
    title: 'Artificial Intelligence : A Modern Approach',
    author: 'Stuart Russell & Peter Norvig',
    category: 'Intelligence artificielle',
    domainKey: 'artificial intelligence',
    year: 2020,
    coverId: 92018,
    badge: 'Nouveau',
    badgeClass: 'is-new',
    lessons: '14 modules IA',
    level: 'Complet',
    summary: 'Algorithmes de recherche, apprentissage automatique, réseaux de neurones et traitement du langage.',
    aiPrompt: '/image Schéma pédagogique des grandes familles de l’Intelligence Artificielle et du Machine Learning',
  },
]

// Questions fréquentes interactives (◇ 06 — inspirées de Gcore FAQ Accordion)
const HOME_FAQ_ITEMS = [
  {
    uid: 'faq-storage',
    question: 'Comment mes favoris, mes tâches et mes supports Studio sont-ils sauvegardés ?',
    answer:
      "Tout est persisté instantanément dans le localStorage de ton navigateur avec validation automatique de schéma et synchronisation en temps réel entre tes onglets ouverts — aucune inscription ni serveur externe n'est requis.",
  },
  {
    uid: 'faq-media',
    question: 'Comment générer et télécharger une vraie vidéo (.webm) ou un schéma (.png) ?',
    answer:
      "Dans l'Assistant IA, tape /image ou /video suivi de ton sujet (ou ouvre le panneau Studio à droite). SkillUp génère un schéma vectoriel téléchargeable en .png HD / .svg, ou une capsule vidéo animée exportable en fichier .webm HD (1280×720).",
  },
  {
    uid: 'faq-context',
    question: "L'Assistant IA peut-il m'interroger directement sur mes propres révisions ?",
    answer:
      "Oui ! Active les outils « Mes révisions » et « Mes favoris » dans la barre latérale de l'Assistant IA, ou clique sur une puce « Quiz » directement depuis cette page d'accueil pour lancer un entraînement ciblé sur ta prochaine échéance.",
  },
  {
    uid: 'faq-cache',
    question: 'Pourquoi la navigation entre la page d’accueil et le catalogue Open Library est-elle si rapide ?',
    answer:
      'SkillUp intègre un cache hybride à deux niveaux (Mémoire vive + sessionStorage avec validité de 5 minutes) qui évite les appels réseau redondants lorsque tu explores et filtres des ouvrages.',
  },
]

// Couverture Open Library complète et non rognée d'un cours populaire, avec repli stylisé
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
  const navigate = useNavigate()

  // Playground IA (◇ 04)
  const [activePresetId, setActivePresetId] = useState(AI_PLAYGROUND_PRESETS[0].id)
  const [playgroundPrompt, setPlaygroundPrompt] = useState(AI_PLAYGROUND_PRESETS[0].defaultPrompt)

  // Filtre des Cours Populaires (◇ 05)
  const [courseFilter, setCourseFilter] = useState('all')

  // FAQ accordéon (◇ 06)
  const [openFaqId, setOpenFaqId] = useState(HOME_FAQ_ITEMS[0].uid)

  function handleSelectPreset(presetItem) {
    setActivePresetId(presetItem.id)
    setPlaygroundPrompt(presetItem.defaultPrompt)
  }

  function handlePlaygroundSubmit(event) {
    event.preventDefault()
    const clean = playgroundPrompt.trim()
    navigate('/assistant', {
      state: { initialPrompt: clean || AI_PLAYGROUND_PRESETS[0].defaultPrompt },
    })
  }

  const filteredCourses = POPULAR_COURSES.filter((courseItem) => {
    if (courseFilter === 'all') return true
    return courseItem.domainKey === courseFilter
  })

  return (
    <>
      {/* ◇ 04 · PLAYGROUND INTERACTIF IA (Inspiré de la vidéo Gcore "Discover the AI Realm") */}
      <section
        id="home-section-playground"
        aria-label="Playground interactif Assistant et Studio IA"
        className="mb-5 home-reveal is-visible"
      >
        <div className="glass home-playground-card">
          <div className="text-center mx-auto mb-4" style={{ maxWidth: '640px' }}>
            <div className="home-chapter-tag justify-content-center mb-2">
              <span className="home-chapter-diamond" aria-hidden="true">
                ◇
              </span>
              <span className="tabular-nums">04</span>
              <span>· EXPÉRIMENTE LE STUDIO IA EN DIRECT</span>
            </div>
            <h2 className="h3 fw-bold mb-2">
              Que souhaites-tu <span className="text-accent">créer ou réviser</span> maintenant ?
            </h2>
            <p className="text-muted-skillup small mb-0">
              Choisis un mode pédagogique ci-dessous, personnalise ton sujet et lance directement la
              génération dans l&apos;Assistant &amp; Studio IA.
            </p>
          </div>

          <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3 mb-4">
            {AI_PLAYGROUND_PRESETS.map((presetItem) => {
              const isSelected = presetItem.id === activePresetId
              return (
                <div className="col" key={presetItem.id}>
                  <button
                    type="button"
                    className={`home-preset-tile w-100 text-start ${isSelected ? 'is-active' : ''}`}
                    onClick={() => handleSelectPreset(presetItem)}
                    aria-pressed={isSelected}
                  >
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="home-preset-icon" aria-hidden="true">
                        <i className={`bi ${presetItem.icon}`}></i>
                      </span>
                      <span className="home-preset-tag tabular-nums">{presetItem.tag}</span>
                    </div>
                    <div className="fw-bold small mb-1">{presetItem.title}</div>
                    <div className="text-subtle-skillup">{presetItem.desc}</div>
                  </button>
                </div>
              )
            })}
          </div>

          <form onSubmit={handlePlaygroundSubmit} className="home-playground-bar">
            <span className="home-playground-sparkle" aria-hidden="true">
              <i className="bi bi-stars"></i>
            </span>
            <label htmlFor="home-playground-input" className="visually-hidden">
              Sujet ou commande à envoyer à l&apos;Assistant IA
            </label>
            <input
              id="home-playground-input"
              type="text"
              className="home-playground-input"
              value={playgroundPrompt}
              onChange={(e) => setPlaygroundPrompt(e.target.value)}
              placeholder="Ex: /video Fonctionnement des hooks React…"
            />
            <button
              type="submit"
              className="btn-skillup home-playground-send"
              aria-label="Lancer dans l'Assistant IA"
            >
              <span>Lancer dans l&apos;IA</span>
              <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
            </button>
          </form>
        </div>
      </section>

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
              <span className="tabular-nums">05</span>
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

      {/* ◇ 06 · FAQ INTERACTIVE & BANNIÈRE HORIZON ORANGE (Inspirées de Gcore 00:34-00:38 & Learnify CTA) */}
      <section
        id="home-section-faq"
        aria-label="Questions fréquentes et lancement rapide"
        className="mb-4 home-reveal is-visible"
      >
        <div className="row g-4 align-items-stretch">
          <div className="col-12 col-lg-7">
            <div className="glass p-4 h-100">
              <div className="home-chapter-tag mb-2">
                <span className="home-chapter-diamond" aria-hidden="true">
                  ◇
                </span>
                <span className="tabular-nums">06</span>
                <span>· QUESTIONS FRÉQUENTES</span>
              </div>
              <h2 className="h4 fw-bold mb-3">Tout savoir sur ton espace SkillUp</h2>

              <div className="d-flex flex-column gap-2">
                {HOME_FAQ_ITEMS.map((faqItem) => {
                  const isOpen = openFaqId === faqItem.uid
                  return (
                    <div
                      key={faqItem.uid}
                      className={`glass-inner home-faq-item ${isOpen ? 'is-open' : ''}`}
                    >
                      <button
                        type="button"
                        className="home-faq-question"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenFaqId((prev) => (prev === faqItem.uid ? null : faqItem.uid))
                        }
                      >
                        <span>{faqItem.question}</span>
                        <i
                          className={`bi ${isOpen ? 'bi-dash-lg' : 'bi-plus-lg'} text-accent`}
                          aria-hidden="true"
                        ></i>
                      </button>
                      {isOpen && (
                        <div className="home-faq-answer text-muted-skillup small">
                          {faqItem.answer}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="glass home-horizon-banner h-100 d-flex flex-column justify-content-between p-4">
              <div className="home-horizon-glow" aria-hidden="true"></div>
              <div className="position-relative">
                <span className="home-cta-emblem mb-3" aria-hidden="true">
                  <i className="bi bi-rocket-takeoff-fill"></i>
                </span>
                <h2 className="h3 fw-bold mb-2">
                  Prêt à propulser tes <span className="text-accent">révisions</span> aujourd&apos;hui ?
                </h2>
                <p className="text-muted-skillup small mb-4">
                  Transforme tes lectures Open Library et tes objectifs de cours en quiz, cartes
                  mémo, podcasts audio et capsules vidéo HD en un clic.
                </p>
              </div>

              <div className="position-relative d-flex flex-column gap-2">
                <Link to="/assistant" className="btn-skillup btn-hero-glow w-100">
                  <i className="bi bi-stars" aria-hidden="true"></i>
                  <span>Ouvrir l&apos;Assistant &amp; Studio IA</span>
                  <i className="bi bi-arrow-right" aria-hidden="true"></i>
                </Link>
                <div className="d-flex align-items-center justify-content-center gap-2 text-subtle-skillup pt-1">
                  <i className="bi bi-shield-check text-accent" aria-hidden="true"></i>
                  <span>100 % gratuit · Sauvegardé dans ton navigateur</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

const LocalizedHomeMediaCarousel = withLocalization(HomeMediaCarousel)

export default LocalizedHomeMediaCarousel

