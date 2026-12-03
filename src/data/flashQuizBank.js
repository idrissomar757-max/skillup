import { getCompetencyRadarData, getUpcomingTasks } from '../utils/helpers.js'

// Banque locale de 18 questions Flash-Quiz 60s (3 questions rigoureuses par axe du Radar Compétences)
export const FLASH_QUIZ_BANK = [
  // 1. Web & React
  {
    id: 'fq-web-1',
    axisKey: 'web',
    axisLabel: 'Web & React',
    question: "En React, à quoi sert le tableau de dépendances [] passé à useEffect ?",
    options: [
      "Exécuter l'effet uniquement après le premier montage",
      "Exécuter l'effet à chaque rendu du composant",
      "Désactiver totalement l'effet dans le navigateur",
      'Mémoriser une valeur calculée entre deux rendus',
    ],
    correctIndex: 0,
    explanation:
      "Un tableau de dépendances vide indique à React d'exécuter l'effet une seule fois au montage, puis sa fonction de nettoyage au démontage.",
  },
  {
    id: 'fq-web-2',
    axisKey: 'web',
    axisLabel: 'Web & React',
    question:
      "En JavaScript, quelle méthode crée un nouveau tableau sans modifier le tableau d'origine ?",
    options: ['forEach()', 'map()', 'fill()', 'copyWithin()'],
    correctIndex: 1,
    explanation:
      "map() retourne toujours un nouveau tableau transformé tout en préservant l'immuabilité du tableau initial.",
  },
  {
    id: 'fq-web-3',
    axisKey: 'web',
    axisLabel: 'Web & React',
    question: "En CSS, quelle propriété Flexbox aligne les éléments selon l'axe principal ?",
    options: ['align-items', 'align-content', 'justify-content', 'place-self'],
    correctIndex: 2,
    explanation:
      "justify-content répartit l'espace sur l'axe principal, tandis qu'align-items contrôle l'alignement sur l'axe secondaire.",
  },

  // 2. Algo & Code
  {
    id: 'fq-algo-1',
    axisKey: 'algo',
    axisLabel: 'Algo & Code',
    question:
      "Quelle est la complexité dans le pire cas d'une recherche dichotomique sur un tableau trié de taille n ?",
    options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'],
    correctIndex: 2,
    explanation:
      "À chaque itération, la recherche dichotomique divise l'intervalle de recherche par deux, offrant une complexité logarithmique O(log n).",
  },
  {
    id: 'fq-algo-2',
    axisKey: 'algo',
    axisLabel: 'Algo & Code',
    question: 'Quelle structure de données suit le principe LIFO (Last In, First Out) ?',
    options: [
      'Une file (Queue)',
      'Une pile (Stack)',
      'Une table de hachage',
      'Un graphe orienté',
    ],
    correctIndex: 1,
    explanation:
      'Dans une pile (Stack), le dernier élément ajouté est toujours le premier retiré, exactement comme la pile des appels de fonctions.',
  },
  {
    id: 'fq-algo-3',
    axisKey: 'algo',
    axisLabel: 'Algo & Code',
    question:
      "Quelle est la complexité moyenne d'accès par clé dans une table de hachage bien dimensionnée ?",
    options: ['O(n²)', 'O(n)', 'O(log n)', 'O(1)'],
    correctIndex: 3,
    explanation:
      "La fonction de hachage calcule directement l'indice du compartiment cible, permettant un accès en temps constant O(1) en moyenne.",
  },

  // 3. Bases de données
  {
    id: 'fq-db-1',
    axisKey: 'db',
    axisLabel: 'Bases de données',
    question: 'En SQL, que renvoie un LEFT JOIN entre une table A (gauche) et une table B (droite) ?',
    options: [
      'Uniquement les lignes présentes dans A et dans B à la fois',
      'Uniquement les lignes de B sans correspondance dans A',
      'Le produit cartésien complet de A et de B',
      'Toutes les lignes de A, avec NULL si aucune ligne de B ne correspond',
    ],
    correctIndex: 3,
    explanation:
      "LEFT JOIN conserve chaque ligne de la table de gauche et complète les colonnes de droite par NULL en l'absence de correspondance.",
  },
  {
    id: 'fq-db-2',
    axisKey: 'db',
    axisLabel: 'Bases de données',
    question: "Quel est le rôle principal d'un index B-Tree sur une colonne SQL filtrée ?",
    options: [
      'Chiffrer automatiquement les données sur disque',
      'Supprimer les colonnes inutilisées de la table',
      'Accélérer les recherches et les jointures sur cette colonne',
      'Remplacer la clé primaire de la table',
    ],
    correctIndex: 2,
    explanation:
      'Un index évite un parcours séquentiel complet de la table et accélère fortement les requêtes de sélection au prix de mises à jour légèrement plus coûteuses.',
  },
  {
    id: 'fq-db-3',
    axisKey: 'db',
    axisLabel: 'Bases de données',
    question: 'En SQL, quelle clause filtre les groupes produits après un GROUP BY ?',
    options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
    correctIndex: 1,
    explanation:
      "WHERE filtre les lignes avant l'agrégation, alors que HAVING filtre les groupes après le calcul des fonctions comme COUNT, SUM ou AVG.",
  },

  // 4. Réseaux & Sécu
  {
    id: 'fq-net-1',
    axisKey: 'net',
    axisLabel: 'Réseaux & Sécu',
    question: "Quel code de statut HTTP indique qu'une ressource est introuvable sur le serveur ?",
    options: ['401', '403', '404', '500'],
    correctIndex: 2,
    explanation:
      "404 Not Found signifie que l'URL demandée ne correspond à aucune ressource, tandis que 401 et 403 concernent l'authentification et les permissions.",
  },
  {
    id: 'fq-net-2',
    axisKey: 'net',
    axisLabel: 'Réseaux & Sécu',
    question: 'Quel est le rôle principal du protocole DNS sur Internet ?',
    options: [
      'Chiffrer les paquets échangés entre client et serveur',
      'Traduire un nom de domaine en adresse IP',
      'Attribuer une adresse MAC à une carte réseau',
      "Compresser les réponses JSON d'une API REST",
    ],
    correctIndex: 1,
    explanation:
      'Le DNS (Domain Name System) résout les noms de domaine lisibles en adresses IP utilisables pour router les paquets réseau.',
  },
  {
    id: 'fq-net-3',
    axisKey: 'net',
    axisLabel: 'Réseaux & Sécu',
    question: "Quelle pratique protège le mieux une application web contre l'injection SQL ?",
    options: [
      'Utiliser des requêtes préparées avec paramètres liés',
      'Masquer les champs de formulaire en CSS',
      'Remplacer les requêtes GET par des requêtes POST',
      'Compresser les requêtes HTTP avec Gzip',
    ],
    correctIndex: 0,
    explanation:
      "Les requêtes préparées séparent strictement la syntaxe SQL des valeurs fournies par l'utilisateur, empêchant toute exécution de code injecté.",
  },

  // 5. IA & Data
  {
    id: 'fq-ai-1',
    axisKey: 'ai',
    axisLabel: 'IA & Data',
    question: 'En Machine Learning, que signifie le surapprentissage (overfitting) ?',
    options: [
      "Le modèle est trop simple et échoue dès l'entraînement",
      "Le modèle mémorise l'entraînement mais généralise mal sur de nouvelles données",
      'Le jeu de données comporte trop peu de colonnes numériques',
      "L'entraînement s'interrompt avant la convergence du gradient",
    ],
    correctIndex: 1,
    explanation:
      "En overfitting, le modèle s'ajuste au bruit du jeu d'entraînement et perd en précision sur des exemples inédits de validation ou de test.",
  },
  {
    id: 'fq-ai-2',
    axisKey: 'ai',
    axisLabel: 'IA & Data',
    question: "À quoi sert la séparation d'un jeu de données en ensembles train et test ?",
    options: [
      'Doubler la taille du jeu de données disponible',
      'Supprimer automatiquement les valeurs manquantes',
      "Accélérer l'affichage graphique des résultats",
      'Évaluer la capacité du modèle à généraliser sur des données jamais vues',
    ],
    correctIndex: 3,
    explanation:
      'Conserver un ensemble de test indépendant permet de mesurer objectivement les performances réelles du modèle hors entraînement.',
  },
  {
    id: 'fq-ai-3',
    axisKey: 'ai',
    axisLabel: 'IA & Data',
    question: "Parmi ces tâches, laquelle relève de l'apprentissage non supervisé ?",
    options: [
      'Regrouper automatiquement des profils similaires (clustering k-means)',
      "Prédire le prix d'un logement à partir d'exemples étiquetés",
      'Classer des e-mails en spam ou non-spam avec des labels connus',
      'Reconnaître des chiffres manuscrits déjà annotés',
    ],
    correctIndex: 0,
    explanation:
      'Le clustering découvre des structures dans des données non étiquetées, contrairement à la régression et à la classification supervisées.',
  },

  // 6. Systèmes & Git
  {
    id: 'fq-sys-1',
    axisKey: 'sys',
    axisLabel: 'Systèmes & Git',
    question: 'Quelle commande Git crée une nouvelle branche et y bascule immédiatement ?',
    options: [
      'git branch -d feature',
      'git log --oneline',
      'git stash pop',
      'git switch -c feature',
    ],
    correctIndex: 3,
    explanation:
      'git switch -c <nom> crée une branche à partir du commit courant et bascule immédiatement la copie de travail dessus.',
  },
  {
    id: 'fq-sys-2',
    axisKey: 'sys',
    axisLabel: 'Systèmes & Git',
    question: 'Sous Linux, que représentent les permissions chmod 755 sur un fichier ?',
    options: [
      'Lecture seule pour tous les utilisateurs',
      'Accès complet (rwx) pour tout le monde',
      'rwx pour le propriétaire, r-x pour le groupe et les autres',
      'Exécution interdite pour le propriétaire',
    ],
    correctIndex: 2,
    explanation:
      'En octal, 7 (4+2+1) donne lecture, écriture et exécution au propriétaire, tandis que 5 (4+1) accorde lecture et exécution aux autres.',
  },
  {
    id: 'fq-sys-3',
    axisKey: 'sys',
    axisLabel: 'Systèmes & Git',
    question: "Quelle caractéristique distingue deux threads d'un même processus ?",
    options: [
      'Ils partagent le même espace mémoire du processus tout en ayant chacun leur pile',
      "Ils ne peuvent jamais s'exécuter sur plusieurs cœurs CPU",
      "Ils nécessitent deux systèmes d'exploitation distincts",
      "Ils n'ont aucun accès aux variables globales du processus",
    ],
    correctIndex: 0,
    explanation:
      "Les threads d'un même processus partagent le tas (heap) et le code, ce qui rend le partage rapide mais exige une synchronisation des accès concurrents.",
  },
]

// Regroupe les questions par axe sans jamais muter FLASH_QUIZ_BANK.
const QUESTIONS_BY_AXIS = FLASH_QUIZ_BANK.reduce((acc, question) => {
  const existing = acc.get(question.axisKey)
  if (existing) {
    existing[existing.length] = question
  } else {
    acc.set(question.axisKey, [question])
  }
  return acc
}, new Map())

// Effectue une rotation immuable d'un tableau selon un décalage entier positif.
function rotateArray(items, offset) {
  if (!Array.isArray(items) || items.length <= 1) {
    return Array.isArray(items) ? items.slice() : []
  }
  const shift = ((offset % items.length) + items.length) % items.length
  if (shift === 0) {
    return items.slice()
  }
  return items.slice(shift).concat(items.slice(0, shift))
}

// Sélectionne en round-robin des questions distinctes depuis un ensemble d'axes prioritaires.
function collectQuestionsFromAxes(axisKeys, targetCount, seedOffset, picked, usedIds) {
  if (picked.length >= targetCount || axisKeys.length === 0) {
    return
  }
  const rotatedAxes = rotateArray(axisKeys, seedOffset)
  const rotatedBuckets = rotatedAxes.map((axisKey) =>
    rotateArray(QUESTIONS_BY_AXIS.get(axisKey) || [], seedOffset),
  )

  let maxBucketSize = 0
  for (const bucket of rotatedBuckets) {
    if (bucket.length > maxBucketSize) {
      maxBucketSize = bucket.length
    }
  }

  for (let round = 0; round < maxBucketSize && picked.length < targetCount; round += 1) {
    for (const bucket of rotatedBuckets) {
      if (picked.length >= targetCount) {
        break
      }
      const candidate = bucket[round]
      if (candidate && !usedIds.has(candidate.id)) {
        usedIds.add(candidate.id)
        picked[picked.length] = candidate
      }
    }
  }
}

// Tronque proprement un libellé de tâche pour le badge de contexte du Flash-Quiz.
function formatContextTaskTitle(rawTitle) {
  const clean = typeof rawTitle === 'string' ? rawTitle.trim() : ''
  if (!clean) {
    return ''
  }
  return clean.length > 34 ? `${clean.slice(0, 33).trimEnd()}…` : clean
}

// Sélectionne `count` questions distinctes adaptées aux tâches en cours puis aux favoris.
export function pickFlashQuizQuestions(taches = [], favoris = [], count = 5, seedOffset = 0) {
  const safeCount = Number.isFinite(count)
    ? Math.max(0, Math.min(FLASH_QUIZ_BANK.length, Math.trunc(count)))
    : 5
  const safeSeed = Number.isFinite(seedOffset) ? Math.abs(Math.trunc(seedOffset)) : 0

  const radarAxes = getCompetencyRadarData(favoris, taches, [])

  const tier1Axes = radarAxes
    .filter((axis) => axis.tasksCount - axis.completedTasksCount > 0)
    .toSorted(
      (a, b) =>
        b.tasksCount - b.completedTasksCount - (a.tasksCount - a.completedTasksCount),
    )

  const tier2Axes = radarAxes
    .filter(
      (axis) => axis.tasksCount - axis.completedTasksCount <= 0 && axis.favoritesCount > 0,
    )
    .toSorted((a, b) => b.favoritesCount - a.favoritesCount)

  const tier3Axes = radarAxes.filter(
    (axis) => axis.tasksCount - axis.completedTasksCount <= 0 && axis.favoritesCount === 0,
  )

  let matchedContextLabel = 'Mix informatique complet'
  if (tier1Axes.length > 0) {
    const upcomingTasks = getUpcomingTasks(taches, 50)
    let matchedTaskTitle = ''
    for (const task of upcomingTasks) {
      const taskAxes = getCompetencyRadarData([], [task], [])
      if (taskAxes.some((axis) => axis.tasksCount > 0)) {
        matchedTaskTitle = formatContextTaskTitle(task.title)
        break
      }
    }
    matchedContextLabel = matchedTaskTitle
      ? `Ciblé sur : ${matchedTaskTitle}`
      : `Ciblé sur : ${tier1Axes[0].label}`
  } else if (tier2Axes.length > 0) {
    matchedContextLabel = 'Ciblé sur tes domaines favoris'
  }

  if (safeCount === 0) {
    return { questions: [], matchedContextLabel }
  }

  const picked = []
  const usedIds = new Set()

  collectQuestionsFromAxes(
    tier1Axes.map((axis) => axis.key),
    safeCount,
    safeSeed,
    picked,
    usedIds,
  )
  collectQuestionsFromAxes(
    tier2Axes.map((axis) => axis.key),
    safeCount,
    safeSeed,
    picked,
    usedIds,
  )
  collectQuestionsFromAxes(
    tier3Axes.map((axis) => axis.key),
    safeCount,
    safeSeed,
    picked,
    usedIds,
  )

  return { questions: picked, matchedContextLabel }
}
