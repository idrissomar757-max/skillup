// Constantes partagées de l'application (cahier des charges, sections 7 et 8)

// Liste vide partagée pour les valeurs par défaut des props : toujours la même référence,
// donc un useMemo ou un useEffect qui en dépend ne se relance pas à chaque rendu.
// Object.freeze empêche toute modification accidentelle.
export const EMPTY_LIST = Object.freeze([])

// Longueurs maximales d'une tâche : un texte très long ne peut plus déformer la carte
export const TASK_TITLE_MAX = 120
export const TASK_DESCRIPTION_MAX = 500

// Clés utilisées dans le localStorage (section 7.3 + historique, projets et outils Assistant)
export const STORAGE_KEYS = {
  LANGUAGE: 'skillup_language',
  THEME: 'skillup_theme',
  FAVORIS: 'skillup_favoris',
  TACHES: 'skillup_taches',
  CONVERSATIONS: 'skillup_conversations',
  PROJECTS: 'skillup_assistant_projects',
  ASSISTANT_TOOLS: 'skillup_assistant_tools',
  FOCUS_SESSIONS: 'skillup_focus_sessions',
  FOCUS_DURATIONS: 'skillup_focus_durations',
  FLASH_QUIZ_STATS: 'skillup_flash_quiz_stats',
  SUBJECT_PROGRESS: 'skillup_subject_progress',
}

// Domaines proposés dans le filtre (tableau 8.1.2).
// "value" est envoyé à Open Library dans le paramètre "subject".
export const DOMAINS = [
  { label: 'Tous les domaines', value: '' },
  { label: 'Programmation', value: 'programming' },
  { label: 'Développement web', value: 'web development' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'Bases de données', value: 'databases' },
  { label: 'Réseaux informatiques', value: 'computer networks' },
  { label: 'Intelligence artificielle', value: 'artificial intelligence' },
  { label: 'Mathématiques', value: 'mathematics' },
]

// Adresses de l'API Open Library (8.1.1)
export const OPEN_LIBRARY_BASE_URL = 'https://openlibrary.org'
export const COVERS_BASE_URL = 'https://covers.openlibrary.org/b/id'

// Recherche affichée quand le mot-clé et le domaine sont vides (8.1.3)
export const DEFAULT_QUERY = 'programming'

// Statuts possibles d'une tâche (7.2)
export const TASK_STATUS = {
  EN_COURS: 'en_cours',
  TERMINEE: 'terminee',
}

// Filtres de la liste des tâches (Module 3).
// Pour "en cours" et "terminées", la valeur est identique au statut des tâches.
export const TASK_FILTERS = [
  { value: 'toutes', label: 'Toutes' },
  { value: TASK_STATUS.EN_COURS, label: 'En cours' },
  { value: TASK_STATUS.TERMINEE, label: 'Terminées' },
]

// Assistant IA Gemini (Module 4, 8.4.1).
// Nom du modèle Flash actif (surchargeable via VITE_AI_MODEL dans .env.local si besoin).
export const AI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'
export const AI_MODEL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_AI_MODEL) ||
  'gemini-flash-lite-latest'
export const AI_SYSTEM_INSTRUCTION =
  'Tu es un assistant pédagogique. Réponds en français, de façon claire et concise, à un étudiant en informatique.'

// Commandes "/" disponibles dans l'Assistant IA (chaque tag adapte le rôle pédagogique)
export const ASSISTANT_TAGS = [
  {
    tag: '/expliquer',
    label: 'Expliquer',
    icon: 'bi-lightbulb',
    description: 'Explique une notion simplement avec un exemple concret',
    instruction:
      "Explique cette notion de façon simple, progressive et illustre-la avec un court exemple concret.",
  },
  {
    tag: '/resumer',
    label: 'Résumer',
    icon: 'bi-card-text',
    description: 'Synthétise en points clés essentiels pour réviser',
    instruction:
      'Résume ce sujet ou ce contenu en points clés essentiels et faciles à retenir pour une révision.',
  },
  {
    tag: '/quiz',
    label: 'Quiz',
    icon: 'bi-patch-question',
    description: 'Génère 3 questions courtes avec correction',
    instruction:
      "Génère 3 questions courtes (QCM ou vrai/faux) pour tester la compréhension de l'étudiant, suivies de la correction en bas.",
  },
  {
    tag: '/debug',
    label: 'Déboguer',
    icon: 'bi-bug',
    description: 'Trouve la cause d’une erreur et explique la correction',
    instruction:
      'Analyse le code ou le message d’erreur fourni, identifie la cause probable et explique clairement comment corriger le problème.',
  },
  {
    tag: '/exercice',
    label: 'Exercice',
    icon: 'bi-pencil-square',
    description: 'Propose un petit exercice pratique avec corrigé',
    instruction:
      'Propose un petit exercice pratique progressif (énoncé court, un indice, puis la solution expliquée) sur ce thème.',
  },
  {
    tag: '/comparer',
    label: 'Comparer',
    icon: 'bi-columns-gap',
    description: 'Compare deux notions, outils ou approches',
    instruction:
      'Compare clairement ces notions ou outils : points communs, différences principales et quand choisir chacun.',
  },
  {
    tag: '/image',
    label: 'Image',
    icon: 'bi-image',
    description: 'Crée un visuel ou schéma pédagogique exportable (.png / .svg)',
    instruction: 'Crée une illustration ou un schéma pédagogique clair sur ce sujet.',
    studioFormatId: 'image',
  },
  {
    tag: '/video',
    label: 'Vidéo',
    icon: 'bi-film',
    description: 'Crée une capsule vidéo animée exportable (.webm)',
    instruction: 'Crée une capsule vidéo pédagogique animée sur ce sujet.',
    studioFormatId: 'video',
  },
]

// Outils / modes IA activables dans la barre latérale de l'Assistant (100 % frontend)
export const ASSISTANT_TOOLS = [
  {
    id: 'revisions',
    label: 'Mes révisions',
    icon: 'bi-check2-square',
    description: 'Partage tes tâches en cours avec l’IA',
  },
  {
    id: 'favoris',
    label: 'Mes favoris',
    icon: 'bi-heart',
    description: 'Relie les réponses à tes ressources favorites',
  },
  {
    id: 'tuteur',
    label: 'Mode Tuteur',
    icon: 'bi-signpost-split',
    description: 'Guide par étapes et indices avant la solution',
  },
  {
    id: 'synthese',
    label: 'Mode Synthèse',
    icon: 'bi-lightning-charge',
    description: 'Réponses courtes en points clés de révision',
  },
]

// Formats du Studio pédagogique (façon NotebookLM, 100 % frontend SkillUp)
export const STUDIO_FORMATS = [
  {
    id: 'resume',
    label: 'Résumé',
    icon: 'bi-card-text',
    description: 'Synthèse claire en points clés',
    mode: 'text',
  },
  {
    id: 'rapport',
    label: 'Rapport',
    icon: 'bi-file-earmark-richtext',
    description: 'Dossier structuré et détaillé',
    mode: 'text',
  },
  {
    id: 'quiz',
    label: 'Quiz',
    icon: 'bi-patch-question',
    description: 'QCM interactif avec score',
    mode: 'json',
  },
  {
    id: 'flashcards',
    label: 'Flashcards',
    icon: 'bi-layers',
    description: 'Cartes mémo retournables',
    mode: 'json',
  },
  {
    id: 'slides',
    label: 'Slide Deck',
    icon: 'bi-easel',
    description: 'Diapositives prêtes à présenter',
    mode: 'json',
  },
  {
    id: 'mindmap',
    label: 'Mind Map',
    icon: 'bi-diagram-3',
    description: 'Carte mentale par branches',
    mode: 'json',
  },
  {
    id: 'infographie',
    label: 'Infographie',
    icon: 'bi-bar-chart-steps',
    description: 'Fiche visuelle chiffrée & étapes',
    mode: 'json',
  },
  {
    id: 'audio',
    label: 'Audio Overview',
    icon: 'bi-headphones',
    description: 'Podcast audio dialogué',
    mode: 'json',
  },
  {
    id: 'video',
    label: 'Video Overview',
    icon: 'bi-play-btn',
    description: 'Capsule vidéo narrée (.webm)',
    mode: 'json',
  },
  {
    id: 'image',
    label: 'Image / Visuel',
    icon: 'bi-image',
    description: 'Schéma visuel exportable (.png)',
    mode: 'json',
  },
]
