// Contenus de cours complets R3 (chapitres, diagramme de flux/architecture,
// scénario interactif aligné sur diagramNodes, mini-quiz et fiche mémo)
// pour les 16 sujets curés de SkillUp.

export const CURATED_SUBJECT_COURSES = {
  'computer-science': {
    chapters: [
      {
        id: 'cs-ch-1',
        order: 1,
        title: 'Représentation binaire et logique booléenne',
        duration: '20 min',
        definition:
          "Tout traitement informatique repose sur l'encodage de l'information en bits (0 et 1) manipulés par des portes logiques.",
        explanation:
          "Au niveau matériel, un processeur ne manipule que des états électriques discrets. L'algèbre de Boole (ET, OU, NON, XOR) permet de combiner ces bits pour construire des additionneurs, des comparateurs et des circuits de mémoire. Comprendre le complément à deux et l'UTF-8 évite les erreurs de dépassement de capacité et d'encodage.",
        exampleTitle: 'Masque binaire et contrôle de droits en complément à deux',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `const READ = 0b001
const WRITE = 0b010
const EXEC = 0b100

const userPerms = READ | WRITE
const canWrite = (userPerms & WRITE) !== 0 // true
const canExec = (userPerms & EXEC) !== 0   // false`,
        keyPoints: [
          '1 octet = 8 bits, soit 256 valeurs possibles (0 à 255 non signé).',
          'Le complément à deux représente les entiers signés sans double zéro.',
          'Les opérations bit-à-bit (&, |, ^, <<) s’exécutent en un cycle CPU.',
        ],
      },
      {
        id: 'cs-ch-2',
        order: 2,
        title: 'Complexité algorithmique et notation Big-O',
        duration: '25 min',
        definition:
          "La notation asymptotique Big-O mesure comment le temps d'exécution ou la mémoire croît lorsque la taille d'entrée n augmente.",
        explanation:
          "Plutôt que de chronométrer un programme sur une machine précise, l'analyse de complexité évalue l'ordre de grandeur du nombre d'opérations élémentaires dans le pire cas. Passer d'un algorithme O(n²) à O(n log n) réduit drastiquement le temps de calcul dès que n dépasse quelques milliers d'éléments.",
        exampleTitle: 'Comparer une recherche linéaire O(n) et dichotomique O(log n)',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Entrée : annuaire trié de 1 000 000 d'entrées.
- Parcours linéaire O(n) : jusqu'à 1 000 000 comparaisons.
- Recherche dichotomique O(log2 n) : au plus 20 comparaisons (2^20 > 10^6).
Gain : facteur ~50 000x sans changer de processeur.`,
        keyPoints: [
          'O(1) : accès direct (table de hachage, tableau indexé).',
          'O(log n) : division répétée du problème par deux.',
          'O(n log n) : seuil optimal des tris par comparaison (MergeSort).',
          'Toujours évaluer la complexité spatiale en plus du temps.',
        ],
      },
      {
        id: 'cs-ch-3',
        order: 3,
        title: 'Architecture de Von Neumann, pile et tas',
        duration: '20 min',
        definition:
          "Le modèle de Von Neumann unifie instructions et données en mémoire, tandis que l'exécution organise la RAM en pile d'appels (stack) et tas (heap).",
        explanation:
          "Le CPU lit l'instruction pointée par le compteur ordinal, la décode et l'exécute via l'ALU et les registres, en profitant des caches L1/L2/L3 pour masquer la latence de la RAM. Pendant l'exécution d'un programme, la pile stocke les cadres de fonctions (LIFO) à libération automatique, alors que le tas héberge les objets dynamiques.",
        exampleTitle: 'Cycle Fetch → Decode → Execute sur une addition',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. Fetch : le registre PC lit l'instruction ADD R1, R2 depuis le cache L1.
2. Decode : l'unité de contrôle identifie l'opération arithmétique et les registres.
3. Execute : l'ALU additionne R1 + R2 et met à jour les drapeaux (Zero, Carry).
4. Writeback : le résultat est écrit dans R1 et PC avance à l'instruction suivante.`,
        keyPoints: [
          'La localité spatiale (tableaux contigus) exploite efficacement le cache CPU.',
          'Un dépassement de récursion provoque un Stack Overflow.',
          'Le tas nécessite une gestion explicite ou un ramasse-miettes (GC).',
        ],
      },
      {
        id: 'cs-ch-4',
        order: 4,
        title: 'Modularité, abstractions et systèmes distribués',
        duration: '20 min',
        definition:
          "L'abstraction masque la complexité interne derrière une interface stable afin de composer des systèmes fiables.",
        explanation:
          "De la couche matérielle jusqu'aux API web, l'informatique progresse par empilement d'abstractions : pilotes, système de fichiers, protocoles réseau et modules applicatifs. Chaque couche expose des garanties (contrats) et isole les pannes pour faciliter la maintenance et la montée en charge.",
        exampleTitle: 'Séparer une interface de service de son implémentation',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `// Contrat stable : l'appelant ignore si le stockage est mémoire ou disque
export function createRepository(adapter) {
  return {
    findById: (id) => adapter.read(id),
    save: (entity) => adapter.write(entity.id, entity),
  }
}`,
        keyPoints: [
          'Une bonne interface définit les préconditions, postconditions et erreurs.',
          'Couplage faible et cohésion forte facilitent les tests unitaires.',
          'Les couches réseau tolèrent les pannes partielles par retries et timeouts.',
        ],
      },
    ],
    flowDiagram: {
      title: 'De l’idée au résultat machine : chaîne de traitement informatique',
      subtitle: 'Comment un problème réel est formalisé, structuré puis exécuté sur le matériel',
      mode: 'architecture',
      steps: [
        {
          id: 'cs-flow-1',
          stepLabel: 'Couche 1',
          title: 'Modélisation logique',
          detail: 'Formuler le problème en spécification claire, invariants et cas limites.',
          metricTag: 'Logique & Spéc',
        },
        {
          id: 'cs-flow-2',
          stepLabel: 'Couche 2',
          title: 'Structures & Algorithmes',
          detail: 'Choisir les conteneurs mémoire (pile, graphe, table) et borner le Big-O.',
          metricTag: 'O(log n) / O(1)',
        },
        {
          id: 'cs-flow-3',
          stepLabel: 'Couche 3',
          title: 'Système & Mémoire',
          detail: 'Allouer pile/tas, ordonnancer les processus et gérer les entrées/sorties.',
          metricTag: 'CPU · RAM · OS',
        },
        {
          id: 'cs-flow-4',
          stepLabel: 'Couche 4',
          title: 'Architecture logicielle',
          detail: 'Encapsuler en modules testables avec contrats stables et observabilité.',
          metricTag: 'Qualité & Tests',
        },
      ],
      comparisons: [
        {
          id: 'cs-cmp-1',
          aspect: 'Choix de structure',
          naiveApproach: 'Tableau parcouru à chaque recherche : O(n)',
          structuredApproach: 'Table de hachage ou arbre équilibré : O(1) à O(log n)',
        },
        {
          id: 'cs-cmp-2',
          aspect: 'Gestion de complexité',
          naiveApproach: 'Code monolithique couplant UI, calcul et stockage',
          structuredApproach: 'Couches modulaires séparées par des contrats explicites',
        },
        {
          id: 'cs-cmp-3',
          aspect: 'Mémoire & Cache',
          naiveApproach: 'Allocations dispersées ignorant la localité CPU',
          structuredApproach: 'Données contiguës et cycle de vie maîtrisé',
        },
      ],
    },
    interactiveScenario: {
      title: 'Simulateur de conception informatique : moteur de recherche interne',
      prompt:
        'Clique sur chaque pôle du schéma pour observer comment un moteur de recherche passe de la logique mathématique à un service logiciel fiable.',
      steps: [
        {
          id: 'cs-sim-1',
          nodeId: 'cs-node-logic',
          actionLabel: '1. Formaliser la requête',
          inputState: 'Requête brute : "react hooks AND state"',
          outputState: 'Arbre booléen normalisé (ET logique)',
          explanation:
            'La logique formelle transforme la chaîne utilisateur en prédicats évaluables sans ambiguïté.',
        },
        {
          id: 'cs-sim-2',
          nodeId: 'cs-node-data',
          actionLabel: '2. Interroger l’index inversé',
          inputState: 'Termes ["react", "hooks", "state"]',
          outputState: 'Listes triées d’IDs intersectées en O(k)',
          explanation:
            'Grâce à l’index inversé (table de hachage + listes), on évite de relire tous les documents.',
        },
        {
          id: 'cs-sim-3',
          nodeId: 'cs-node-arch',
          actionLabel: '3. Exécuter en cache CPU/RAM',
          inputState: 'Segments d’index sur disque',
          outputState: 'Pages chaudes mappées en RAM (< 4 ms)',
          explanation:
            'L’OS et le cache mémoire conservent les blocs fréquents près du processeur pour limiter les I/O.',
        },
        {
          id: 'cs-sim-4',
          nodeId: 'cs-node-eng',
          actionLabel: '4. Servir via contrat API',
          inputState: 'IDs scorés [42, 17, 9]',
          outputState: 'Réponse JSON paginée + tests de non-régression',
          explanation:
            'Le génie logiciel garantit des réponses bornées, des erreurs propres et une couverture de tests.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'cs-q-1',
        question:
          'Quel type de mémoire libère automatiquement les variables locales dès qu’une fonction se termine ?',
        options: [
          'Le tas (Heap)',
          'La pile d’appels (Stack)',
          'Le disque NVMe',
          'Le registre d’état DNS',
        ],
        correctIndex: 1,
        explanation:
          'La pile d’appels suit un ordre LIFO : chaque cadre de fonction est dépilé automatiquement au return.',
      },
      {
        id: 'cs-q-2',
        question:
          'Sur 1 million d’éléments triés, combien de comparaisons nécessite au maximum une recherche dichotomique ?',
        options: ['Environ 20', 'Environ 1 000', 'Environ 500 000', '1 000 000'],
        correctIndex: 0,
        explanation:
          'Comme 2^20 = 1 048 576, diviser l’espace par deux à chaque étape résout la recherche en ~20 étapes.',
      },
      {
        id: 'cs-q-3',
        question: 'Quelle porte logique renvoie 1 uniquement lorsque les deux bits d’entrée diffèrent ?',
        options: ['AND', 'OR', 'XOR', 'NAND'],
        correctIndex: 2,
        explanation:
          'XOR (OU exclusif) vaut 1 si et seulement si exactement un des deux bits est à 1.',
      },
      {
        id: 'cs-q-4',
        question: 'Pourquoi privilégier un tableau contigu pour parcourir séquentiellement de grands volumes ?',
        options: [
          'Il supprime le besoin de typage',
          'Il exploite la localité spatiale des lignes de cache CPU',
          'Il rend chaque insertion en début de liste O(1)',
          'Il évite toute allocation RAM',
        ],
        correctIndex: 1,
        explanation:
          'Le processeur précharge des lignes de cache contiguës : lire des cases adjacentes évite de coûteux cache misses.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Science informatique',
      goldenRule:
        'Toujours équilibrer clarté du modèle, complexité asymptotique et comportement réel sur la mémoire.',
      items: [
        { id: 'cs-m-1', label: 'O(1) / O(log n)', value: 'Accès table de hachage / Recherche dichotomique' },
        { id: 'cs-m-2', label: 'Stack vs Heap', value: 'Pile = LIFO rapide & bornée · Tas = dynamique' },
        { id: 'cs-m-3', label: 'Cycle CPU', value: 'Fetch → Decode → Execute → Writeback' },
        { id: 'cs-m-4', label: 'Architecture propre', value: 'Couplage faible, cohésion forte, contrats explicites' },
      ],
      checklist: [
        'Ai-je vérifié la complexité temporelle et spatiale dans le pire cas ?',
        'La structure de données choisie correspond-elle au motif d’accès dominant ?',
        'Les cas limites (entrée vide, dépassement, null) sont-ils spécifiés ?',
        'Les modules sont-ils découplés derrière des interfaces stables ?',
      ],
    },
  },

  javascript: {
    chapters: [
      {
        id: 'js-ch-1',
        order: 1,
        title: 'Portée lexicale, closures et immuabilité',
        duration: '20 min',
        definition:
          "Une closure est la capacité d'une fonction à mémoriser l'environnement lexical dans lequel elle a été créée, même après le retour de sa fonction englobante.",
        explanation:
          "Avec const et let (portée bloc), JavaScript évite les fuites de variables globales. Combiner closures et transformations immuables (map, filter, spread) rend l'état prévisible et élimine les effets de bord cachés lors de la manipulation d'objets ou de tableaux.",
        exampleTitle: 'Compteur encapsulé par closure sans variable globale',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `function createCounter(initial = 0) {
  let count = initial
  return {
    increment: () => {
      count += 1
      return count
    },
    value: () => count,
  }
}

const quizScore = createCounter(0)
quizScore.increment() // 1`,
        keyPoints: [
          'Préférer const par défaut et let uniquement pour les réassignations nécessaires.',
          'Éviter la mutation directe de tableaux : préférer map, filter, slice, toSorted.',
          'Les closures permettent l’encapsulation d’état et la création de fabriques.',
        ],
      },
      {
        id: 'js-ch-2',
        order: 2,
        title: 'Boucle d’événements (Event Loop), microtasks et async/await',
        duration: '25 min',
        definition:
          "JavaScript exécute le code sur un thread principal unique assisté d'une file de microtasks (Promises) prioritaire sur les macrotasks (setTimeout, événements UI).",
        explanation:
          "Un appel async ne crée pas un second thread JS : il suspend la fonction à await et enregistre la suite dans la file des microtasks une fois la Promise résolue. Lancer des requêtes indépendantes avec Promise.all évite les cascades séquentielles inutiles.",
        exampleTitle: 'Paralléliser deux requêtes avec Promise.all et AbortController',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `async function loadCourseBundle(id, signal) {
  const [workRes, authorRes] = await Promise.all([
    fetch(\`/api/works/\${id}.json\`, { signal }),
    fetch(\`/api/authors/\${id}.json\`, { signal }),
  ])
  return { work: await workRes.json(), author: await authorRes.json() }
}`,
        keyPoints: [
          'Les callbacks de Promise (.then / await) passent avant setTimeout(..., 0).',
          'Promise.all exécute les opérations indépendantes en parallèle.',
          'Toujours gérer try/catch et AbortController pour annuler les appels obsolètes.',
        ],
      },
      {
        id: 'js-ch-3',
        order: 3,
        title: 'Prototypes, modules ESM et gestion des erreurs',
        duration: '20 min',
        definition:
          'Les modules ES (import/export) isolent chaque fichier, tandis que les classes ES6 restent du sucre syntaxique au-dessus de la chaîne de prototypes.',
        explanation:
          "Chaque objet JS possède un lien [[Prototype]] consulté lors de la résolution d'une propriété. En architecture moderne, les modules ESM permettent le tree-shaking par le bundler (Vite) et imposent des dépendances explicites sans polluer window.",
        exampleTitle: 'Défense contre les entrées nulles avec chaînage optionnel et ??.',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `export function formatAuthorName(work) {
  const raw = work?.authors?.[0]?.name ?? 'Auteur inconnu'
  return typeof raw === 'string' && raw.trim() ? raw.trim() : 'Auteur inconnu'
}`,
        keyPoints: [
          '?? (nullish coalescing) ne bascule que sur null ou undefined (contrairement à ||).',
          'Les imports statiques ESM autorisent l’élimination du code mort.',
          'Valider les données externes (JSON, localStorage) avant de les consommer.',
        ],
      },
      {
        id: 'js-ch-4',
        order: 4,
        title: 'DOM efficace, délégation et réactivité',
        duration: '20 min',
        definition:
          "Manipuler le DOM par lots et limiter les reflows synchrones maintient une interface fluide à 60 FPS.",
        explanation:
          "Lire puis écrire alternativement des propriétés géométriques (offsetHeight, style) force le navigateur à recalculer la mise en page (layout thrashing). Regrouper les mises à jour et nettoyer les écouteurs d'événements prévient les fuites mémoire.",
        exampleTitle: 'Débounce propre d’une saisie utilisateur',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `export function debounce(fn, delayMs = 300) {
  let timerId = null
  return (...args) => {
    clearTimeout(timerId)
    timerId = setTimeout(() => fn(...args), delayMs)
  }
}`,
        keyPoints: [
          'Éviter innerHTML sur des données non fiables (risque XSS) : utiliser textContent.',
          'Nettoyer setTimeout / addEventListener lors du démontage.',
          'Utiliser debounce sur les recherches réseau pour préserver l’API.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Cycle d’exécution asynchrone dans le moteur JavaScript',
      subtitle: 'Interaction entre Call Stack, Web APIs, Microtask Queue et Event Loop',
      mode: 'flow',
      steps: [
        {
          id: 'js-flow-1',
          stepLabel: 'Étape 1',
          title: 'Call Stack synchrone',
          detail: 'Le moteur exécute chaque frame synchrone jusqu’à vider complètement la pile.',
          metricTag: 'Thread unique',
        },
        {
          id: 'js-flow-2',
          stepLabel: 'Étape 2',
          title: 'Web APIs / Réseau',
          detail: 'fetch, timers et listeners s’exécutent hors pile côté navigateur.',
          metricTag: 'Non bloquant',
        },
        {
          id: 'js-flow-3',
          stepLabel: 'Étape 3',
          title: 'Microtask Queue',
          detail: 'Les Promises résolues (.then / await) sont drainées en priorité absolue.',
          metricTag: 'Haute priorité',
        },
        {
          id: 'js-flow-4',
          stepLabel: 'Étape 4',
          title: 'Rendu & Macrotasks',
          detail: 'Le navigateur peint l’écran (60 FPS) puis dépile le prochain timer/clic.',
          metricTag: '16.6 ms / frame',
        },
      ],
      comparisons: [
        {
          id: 'js-cmp-1',
          aspect: 'Chaînage asynchrone',
          naiveApproach: 'Callbacks imbriqués difficilement lisibles (Callback Hell)',
          structuredApproach: 'async/await + Promise.all + try/catch + AbortController',
        },
        {
          id: 'js-cmp-2',
          aspect: 'Mutation de tableaux',
          naiveApproach: 'Muter un tableau sur place (sort ou ajout destructif) sur des références partagées',
          structuredApproach: 'arr.toSorted() / [...arr, item] préservant l’état',
        },
        {
          id: 'js-cmp-3',
          aspect: 'Valeurs par défaut',
          naiveApproach: 'count || 10 (écrase 0 et "" par erreur)',
          structuredApproach: 'count ?? 10 (ne remplace que null et undefined)',
        },
      ],
    },
    interactiveScenario: {
      title: 'Traceur interactif : exécution d’une requête fetch avec closure et mise à jour DOM',
      prompt:
        'Parcours les 4 nœuds pour suivre l’ordre exact d’exécution entre code synchrone, Promise et rendu.',
      steps: [
        {
          id: 'js-sim-1',
          nodeId: 'js-node-runtime',
          actionLabel: '1. Empiler l’appel initial',
          inputState: 'Appel loadBook("OL45883W")',
          outputState: 'Call Stack active → fetch() délégué aux Web APIs',
          explanation:
            'La fonction démarre de façon synchrone, déclenche fetch sans bloquer et libère la pile.',
        },
        {
          id: 'js-sim-2',
          nodeId: 'js-node-async',
          actionLabel: '2. Résoudre la Promise en microtask',
          inputState: 'Réponse HTTP 200 reçue du réseau',
          outputState: 'Continuation await reprise dans la Microtask Queue',
          explanation:
            'Dès que la pile est vide, l’Event Loop vide toutes les microtasks avant le prochain repaint.',
        },
        {
          id: 'js-sim-3',
          nodeId: 'js-node-closures',
          actionLabel: '3. Capturer le cache par closure',
          inputState: 'Données JSON validées',
          outputState: 'Cache lexical privé mis à jour sans variable globale',
          explanation:
            'La fonction de chargement accède au Map encapsulé dans sa portée lexicale d’origine.',
        },
        {
          id: 'js-sim-4',
          nodeId: 'js-node-ui',
          actionLabel: '4. Mettre à jour l’état UI',
          inputState: 'Ressource normalisée prête',
          outputState: 'Nouvel état immuable passé au rendu déclaratif',
          explanation:
            'L’interface se met à jour proprement via des données immuables sans manipulation DOM fragile.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'js-q-1',
        question: 'Dans quel ordre s’affichent A, B et C ? console.log("A"); setTimeout(()=>console.log("B"),0); Promise.resolve().then(()=>console.log("C"));',
        options: ['A, B, C', 'A, C, B', 'C, A, B', 'B, A, C'],
        correctIndex: 1,
        explanation:
          'A est synchrone, puis la microtask Promise (C) s’exécute avant la macrotask setTimeout (B).',
      },
      {
        id: 'js-q-2',
        question: 'Que renvoie 0 ?? 42 en JavaScript moderne ?',
        options: ['42', 'undefined', '0', 'NaN'],
        correctIndex: 2,
        explanation:
          'L’opérateur ?? ne retourne la valeur de droite que si l’opérande de gauche est null ou undefined.',
      },
      {
        id: 'js-q-3',
        question: 'Quelle méthode trie un tableau sans muter le tableau original ?',
        options: ['Array.prototype.sort', 'Array.prototype.reverse', 'Array.prototype.splice', 'Array.prototype.toSorted'],
        correctIndex: 3,
        explanation:
          'toSorted() (ES2023) retourne une nouvelle copie triée en laissant le tableau source intact.',
      },
      {
        id: 'js-q-4',
        question: 'À quoi sert AbortController avec fetch() ?',
        options: [
          'Annuler une requête obsolète en vol',
          'Compresser automatiquement le JSON',
          'Convertir une Promise en code synchrone',
          'Activer le mode strict ES6',
        ],
        correctIndex: 0,
        explanation:
          'Passer controller.signal à fetch permet d’interrompre la requête si le composant est démonté ou si une nouvelle recherche démarre.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · JavaScript moderne',
      goldenRule:
        'Garde la pile synchrone légère, isole l’état par closures/immuabilité et annule tes requêtes obsolètes.',
      items: [
        { id: 'js-m-1', label: 'Priorité Event Loop', value: 'Synchrone → Microtasks (Promises) → Render → Macrotasks' },
        { id: 'js-m-2', label: 'Immuabilité', value: 'map · filter · slice · toSorted · toReversed · spread' },
        { id: 'js-m-3', label: 'Parallélisme I/O', value: 'Promise.all([...]) plutôt que await en boucle séquentielle' },
        { id: 'js-m-4', label: 'Sécurité valeurs', value: '?? pour null/undefined · ?. pour accès profonds' },
      ],
      checklist: [
        'Toutes les opérations réseau ont-elles un try/catch et un signal d’annulation ?',
        'Ai-je évité toute mutation directe d’un tableau ou objet d’état ?',
        'Les événements et timers créés sont-ils nettoyés au démontage ?',
        'Les entrées externes (API, localStorage) sont-elles vérifiées avant usage ?',
      ],
    },
  },

  'programming-languages': {
    chapters: [
      {
        id: 'pl-ch-1',
        order: 1,
        title: 'Syntaxe, grammaire et analyse sémantique',
        duration: '20 min',
        definition:
          'Un langage de programmation associe une syntaxe formelle (comment écrire) à une sémantique précise (ce que le programme signifie).',
        explanation:
          "La grammaire hors-contexte (BNF) décrit les constructions valides sous forme d'arbre syntaxique abstrait (AST). L'analyse sémantique vérifie ensuite la portée des identifiants, la résolution des noms et la cohérence des types avant toute exécution.",
        exampleTitle: 'Règle BNF simplifiée d’une expression arithmétique prioritaire',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Expr   ::= Term (("+" | "-") Term)*
Term   ::= Factor (("*" | "/") Factor)*
Factor ::= NUMBER | "(" Expr ")"
// Cette hiérarchie impose naturellement que * et / lient plus fort que + et -.`,
        keyPoints: [
          'La précédence des opérateurs est encodée directement dans la grammaire.',
          'La portée lexicale résout les variables selon leur imbrication dans le source.',
          'L’AST élimine les parenthèses et espaces superflus.',
        ],
      },
      {
        id: 'pl-ch-2',
        order: 2,
        title: 'Systèmes de types : statique, dynamique et inférence',
        duration: '25 min',
        definition:
          "Un système de types interdit certaines classes d'erreurs en classifiant les valeurs avant (statique) ou pendant (dynamique) l'exécution.",
        explanation:
          "Le typage statique (Rust, Java, TypeScript) détecte les incompatibilités dès la compilation sans coût à l'exécution, tandis que l'inférence de types (OCaml, Rust, TypeScript) évite d'écrire des annotations redondantes. Le typage dynamique (Python, JS) privilégie la rapidité de prototypage au prix de contrôles à l'exécution.",
        exampleTitle: 'Typage sûr avec type somme (discriminated union)',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Result<T, E> = Ok(value: T) | Err(error: E)
// Force l'appelant à traiter explicitement le cas d'erreur,
// contrairement à une valeur null silencieuse.`,
        keyPoints: [
          'Statique vs dynamique concerne QUAND les types sont vérifiés.',
          'Fort vs faible concerne les conversions implicites autorisées.',
          'Les types sommes modélisent proprement les états mutuellement exclusifs.',
        ],
      },
      {
        id: 'pl-ch-3',
        order: 3,
        title: 'Paradigmes : impératif, objet et fonctionnel',
        duration: '20 min',
        definition:
          'Un paradigme définit la manière principale de structurer le calcul : séquences d’instructions, objets encapsulés ou composition de fonctions pures.',
        explanation:
          "La programmation impérative modifie un état étape par étape ; l'orienté objet regroupe données et comportements derrière des interfaces ; le style fonctionnel privilégie les fonctions pures, l'immuabilité et les fonctions d'ordre supérieur (map, reduce). Les langages modernes combinent ces approches.",
        exampleTitle: 'Même transformation en style impératif vs fonctionnel',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `// Fonctionnel : lisible, sans mutation partagée
const totalActive = tasks
  .filter((t) => t.status === 'en_cours')
  .map((t) => t.minutes)
  .reduce((sum, min) => sum + min, 0)`,
        keyPoints: [
          'Une fonction pure donne toujours la même sortie pour la même entrée.',
          'Le polymorphisme permet à un même code de traiter plusieurs types.',
          'Choisir le paradigme adapté à la nature du problème (flux, domaine, perf).',
        ],
      },
      {
        id: 'pl-ch-4',
        order: 4,
        title: 'Modèles d’exécution et gestion mémoire',
        duration: '25 min',
        definition:
          "Selon le langage, un programme est compilé en code machine natif, exécuté par une machine virtuelle (bytecode + JIT) ou interprété.",
        explanation:
          "C et Rust ciblent le code natif avec gestion manuelle ou par possession (ownership/borrowing). Java et C# compilent vers du bytecode optimisé à chaud (JIT) avec ramasse-miettes. Le choix du runtime conditionne la latence, le démarrage à froid et la consommation RAM.",
        exampleTitle: 'Comparaison des stratégies mémoire',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. Manuel (C) : contrôle total, risque de fuite ou use-after-free.
2. Ownership (Rust) : sûreté vérifiée à la compilation, zéro GC.
3. Garbage Collector (JVM, JS, Python) : productivité élevée, pauses possibles.`,
        keyPoints: [
          'Le compilateur JIT optimise les chemins chauds observés à l’exécution.',
          'Le GC libère les objets inatteignables mais consomme de la marge mémoire.',
          'L’ownership garantit la libération déterministe sans collecteur.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Anatomie d’un langage : du texte source à l’exécution',
      subtitle: 'Comment la syntaxe, le système de types et le runtime coopèrent',
      mode: 'architecture',
      steps: [
        {
          id: 'pl-flow-1',
          stepLabel: 'Phase 1',
          title: 'Syntaxe & Grammaire',
          detail: 'Découpage lexical et construction de l’AST selon les règles de précédence.',
          metricTag: 'Lexing / Parsing',
        },
        {
          id: 'pl-flow-2',
          stepLabel: 'Phase 2',
          title: 'Typage & Portées',
          detail: 'Résolution des symboles et preuve de cohérence des types.',
          metricTag: 'Type Checker',
        },
        {
          id: 'pl-flow-3',
          stepLabel: 'Phase 3',
          title: 'Paradigme & Sémantique',
          detail: 'Évaluation stricte/paresseuse, closures, dispatch polymorphe.',
          metricTag: 'Sémantique',
        },
        {
          id: 'pl-flow-4',
          stepLabel: 'Phase 4',
          title: 'Runtime & Mémoire',
          detail: 'Code natif, bytecode JIT ou interpréteur avec pile, tas et GC.',
          metricTag: 'Cible / VM',
        },
      ],
      comparisons: [
        {
          id: 'pl-cmp-1',
          aspect: 'Détection des erreurs',
          naiveApproach: 'Typage faible permissif masquant les conversions implicites',
          structuredApproach: 'Typage fort explicite capturant les incohérences tôt',
        },
        {
          id: 'pl-cmp-2',
          aspect: 'Gestion de l’état',
          naiveApproach: 'État global mutable partagé entre toutes les fonctions',
          structuredApproach: 'Portée lexicale stricte et données immuables par défaut',
        },
        {
          id: 'pl-cmp-3',
          aspect: 'Modèle d’exécution',
          naiveApproach: 'Ignorer le coût du runtime et des allocations cachées',
          structuredApproach: 'Aligner le choix du langage sur latence, sûreté et portabilité',
        },
      ],
    },
    interactiveScenario: {
      title: 'Analyse pas-à-pas d’une expression typée multi-paradigme',
      prompt:
        'Explore comment un langage moderne traite `const total = scores.map(s => s * 2)` de l’écriture à l’exécution.',
      steps: [
        {
          id: 'pl-sim-1',
          nodeId: 'pl-node-lex',
          actionLabel: '1. Tokeniser et bâtir l’AST',
          inputState: 'Chaîne : "const total = scores.map(s => s * 2)"',
          outputState: 'AST : VarDecl(total, Call(Member(scores, map), Lambda(s, Mul(s, 2))))',
          explanation:
            'L’analyseur transforme les caractères en nœuds hiérarchiques sans ambiguïté syntaxique.',
        },
        {
          id: 'pl-sim-2',
          nodeId: 'pl-node-sem',
          actionLabel: '2. Inférer les types',
          inputState: 'scores: number[]',
          outputState: 's: number, retour lambda: number → total: number[]',
          explanation:
            'L’inférence propage le type des éléments de scores à travers la fonction anonyme.',
        },
        {
          id: 'pl-sim-3',
          nodeId: 'pl-node-paradigm',
          actionLabel: '3. Appliquer le paradigme fonctionnel',
          inputState: 'scores = [10, 15, 20]',
          outputState: 'Nouveau tableau [20, 30, 40] (scores intact)',
          explanation:
            'La fonction d’ordre supérieur map applique la transformation sans muter l’original.',
        },
        {
          id: 'pl-sim-4',
          nodeId: 'pl-node-target',
          actionLabel: '4. Optimiser sur la cible',
          inputState: 'Bytecode / IR de boucle',
          outputState: 'Boucle spécialisée JIT en registres machine',
          explanation:
            'Le runtime compile la boucle chaude en code machine une fois le type stabilisé.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'pl-q-1',
        question: 'Que permet principalement l’inférence de types dans un langage statique ?',
        options: [
          'Désactiver toute vérification de types',
          'Déduire automatiquement les types sans devoir tous les annoter manuellement',
          'Convertir automatiquement les chaînes en entiers à l’exécution',
          'Supprimer l’analyse syntaxique',
        ],
        correctIndex: 1,
        explanation:
          'Le compilateur reconstruit les types depuis le contexte tout en conservant la sûreté statique.',
      },
      {
        id: 'pl-q-2',
        question: 'Quelle caractéristique définit une fonction pure ?',
        options: [
          'Elle ne prend aucun paramètre',
          'Elle modifie une variable globale à chaque appel',
          'Résultat déterministe sans effet de bord observable',
          'Elle s’exécute obligatoirement en O(1)',
        ],
        correctIndex: 2,
        explanation:
          'Une fonction pure ne dépend que de ses arguments et ne modifie rien hors de sa portée.',
      },
      {
        id: 'pl-q-3',
        question: 'À quoi sert l’Arbre Syntaxique Abstrait (AST) ?',
        options: [
          'Stocker les paquets réseau TCP',
          'Représenter la structure hiérarchique du programme sans bruit syntaxique',
          'Remplacer la mémoire tas',
          'Chiffrer le code source',
        ],
        correctIndex: 1,
        explanation:
          'L’AST capture la structure logique du programme pour les phases de typage, optimisation et génération.',
      },
      {
        id: 'pl-q-4',
        question: 'Comment Rust assure-t-il la sûreté mémoire sans ramasse-miettes (GC) ?',
        options: [
          'Par des règles d’ownership et de borrowing vérifiées à la compilation',
          'En interdisant toute allocation dynamique',
          'En redémarrant le processus régulièrement',
          'En utilisant exclusivement des variables globales',
        ],
        correctIndex: 0,
        explanation:
          'Le borrow checker vérifie statiquement qu’une ressource n’a qu’un propriétaire et des références valides.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Langages de programmation',
      goldenRule:
        'Distingue toujours syntaxe (forme), sémantique (sens), système de types (garanties) et runtime (coût).',
      items: [
        { id: 'pl-m-1', label: 'Statique vs Dynamique', value: 'Vérification à la compilation vs à l’exécution' },
        { id: 'pl-m-2', label: 'Fort vs Faible', value: 'Rigueur des conversions implicites entre types' },
        { id: 'pl-m-3', label: 'Portée lexicale', value: 'Résolution déterminée par l’imbrication du code source' },
        { id: 'pl-m-4', label: 'Exécution', value: 'Natif (C/Rust) · Bytecode+JIT (JVM/V8) · Interprété' },
      ],
      checklist: [
        'Sais-je expliquer la différence entre typage statique/dynamique et fort/faible ?',
        'Mes fonctions métier évitent-elles les effets de bord implicites ?',
        'Le choix du paradigme (objet, fonctionnel, impératif) est-il justifié ?',
        'Les erreurs possibles sont-elles modélisées explicitement dans les signatures ?',
      ],
    },
  },

  programming: {
    chapters: [
      {
        id: 'prog-ch-1',
        order: 1,
        title: 'Analyser le problème et définir les contrats',
        duration: '20 min',
        definition:
          "Bien programmer commence par préciser les entrées attendues, les sorties garanties et les cas limites avant d'écrire la première ligne.",
        explanation:
          "De nombreux bugs naissent d'hypothèses implicites (chaîne vide, nombre négatif, tableau nul). Rédiger un court contrat (préconditions, postconditions, invariants) clarifie l'objectif et guide directement les tests.",
        exampleTitle: 'Spécifier un calcul de moyenne sécurisé',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `// Contrat : retourne null si la liste ne contient aucune note numérique valide [0..20]
export function computeSafeAverage(grades) {
  if (!Array.isArray(grades)) return null
  const valid = grades.filter((g) => typeof g === 'number' && Number.isFinite(g) && g >= 0 && g <= 20)
  if (valid.length === 0) return null
  const total = valid.reduce((acc, val) => acc + val, 0)
  return Math.round((total / valid.length) * 100) / 100
}`,
        keyPoints: [
          'Toujours traiter les cas vides et invalides dès le début (early return).',
          'Une fonction doit faire une seule chose clairement nommée.',
          'Écrire le contrat en commentaire court ou test avant l’implémentation.',
        ],
      },
      {
        id: 'prog-ch-2',
        order: 2,
        title: 'Découpage modulaire et lisibilité du code',
        duration: '20 min',
        definition:
          'Décomposer une logique complexe en petites fonctions pures et nommées selon le domaine réduit la charge cognitive.',
        explanation:
          "Un bloc de 120 lignes avec 4 niveaux de if imbriqués est pénible à déboguer. Extraire des sous-fonctions bien nommées, aplatir les conditions via des retours anticipés et séparer les entrées/sorties de la logique métier rendent le code auto-documenté.",
        exampleTitle: 'Remplacer l’imbrication profonde par des gardes lisibles',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `function canSubmitOrder(user, cart) {
  if (!user || !user.verified) return false
  if (!Array.isArray(cart) || cart.length === 0) return false
  return cart.every((item) => item.qty > 0 && item.price >= 0)
}`,
        keyPoints: [
          'Les gardes (guard clauses) éliminent les else superflus.',
          'Nommer les variables selon leur sens métier (pas x, data, temp).',
          'Isoler la logique pure de l’affichage ou de l’accès réseau.',
        ],
      },
      {
        id: 'prog-ch-3',
        order: 3,
        title: 'Programmation défensive et gestion d’erreurs',
        duration: '20 min',
        definition:
          "La programmation défensive protège l'application contre les données corrompues, les échecs réseau et les états incohérents.",
        explanation:
          "Ne jamais faire confiance aveuglément à JSON.parse, aux paramètres d'URL ou au localStorage. Encapsuler les opérations risquées, fournir des valeurs de repli explicites et remonter des messages d'erreur actionnables sans masquer les anomalies.",
        exampleTitle: 'Lecture défensive de JSON sans crash applicatif',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `export function safeParseJson(rawText, fallbackValue) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return fallbackValue
  }
  try {
    return JSON.parse(rawText)
  } catch {
    return fallbackValue
  }
}`,
        keyPoints: [
          'Ne jamais avaler une erreur critique silencieusement sans repli sûr.',
          'Valider les types et bornes à la frontière du système (sanitizers).',
          'Distinguer erreur utilisateur (validation) et panne technique (réseau).',
        ],
      },
      {
        id: 'prog-ch-4',
        order: 4,
        title: 'Débogage méthodique et refactoring continu',
        duration: '20 min',
        definition:
          'Déboguer consiste à reproduire le défaut de manière minimale, formuler une hypothèse et vérifier l’état réel plutôt que deviner.',
        explanation:
          "Un bug reproductible est à moitié résolu. Utiliser les points d'arrêt, inspecter les valeurs intermédiaires, puis ajouter un test de non-régression avant de refactoriser garantit que le correctif dure dans le temps.",
        exampleTitle: 'Protocole en 4 étapes face à un bug',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. Reproduire : noter l'entrée exacte qui déclenche l'anomalie.
2. Isoler : réduire à la plus petite fonction ou composant concerné.
3. Vérifier : contrôler l'état réel avant/après la ligne suspecte.
4. Verrouiller : corriger la cause racine puis tester les cas limites.`,
        keyPoints: [
          'Corriger la cause racine, pas le symptôme visuel.',
          'Refactoriser uniquement lorsque les tests/vérifications passent.',
          'Éviter la duplication prématurée autant que l’abstraction excessive.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Cycle discipliné de résolution d’un problème logiciel',
      subtitle: 'De l’analyse du besoin jusqu’au code maintenable et vérifié',
      mode: 'flow',
      steps: [
        {
          id: 'prog-flow-1',
          stepLabel: 'Étape 1',
          title: 'Spécification',
          detail: 'Clarifier entrées, sorties, préconditions et cas limites.',
          metricTag: 'Contrat clair',
        },
        {
          id: 'prog-flow-2',
          stepLabel: 'Étape 2',
          title: 'Décomposition',
          detail: 'Découper en petites fonctions cohésives et sans effets cachés.',
          metricTag: 'Modularité',
        },
        {
          id: 'prog-flow-3',
          stepLabel: 'Étape 3',
          title: 'Implémentation sûre',
          detail: 'Gardes défensives, données immuables et noms explicites.',
          metricTag: 'Code défensif',
        },
        {
          id: 'prog-flow-4',
          stepLabel: 'Étape 4',
          title: 'Tests & Refactoring',
          detail: 'Valider cas nominaux/limites et simplifier sans changer le comportement.',
          metricTag: 'Zéro régression',
        },
      ],
      comparisons: [
        {
          id: 'prog-cmp-1',
          aspect: 'Validation des entrées',
          naiveApproach: 'Supposer que l’argument est toujours un tableau non vide',
          structuredApproach: 'Vérifier Array.isArray + bornes avec retour anticipé',
        },
        {
          id: 'prog-cmp-2',
          aspect: 'Lisibilité',
          naiveApproach: 'Boucles et conditions imbriquées sur 100+ lignes',
          structuredApproach: 'Fonctions courtes, gardes plates, nommage métier',
        },
        {
          id: 'prog-cmp-3',
          aspect: 'Correction de bug',
          naiveApproach: 'Modifier des lignes au hasard jusqu’à ce que ça passe',
          structuredApproach: 'Isoler la cause racine, corriger, vérifier les cas limites',
        },
      ],
    },
    interactiveScenario: {
      title: 'Atelier guidé : concevoir un calculateur de progression de révisions',
      prompt:
        'Clique sur chaque pôle pour suivre la construction propre d’une fonction utilitaire fiable.',
      steps: [
        {
          id: 'prog-sim-1',
          nodeId: 'prog-node-spec',
          actionLabel: '1. Poser le contrat',
          inputState: 'Tableau brut de tâches (peut contenir null)',
          outputState: '{ terminees, total, pourcentage } toujours bornés 0..100',
          explanation:
            'Définir la sortie garantie même sur entrée vide élimine les divisions par zéro.',
        },
        {
          id: 'prog-sim-2',
          nodeId: 'prog-node-design',
          actionLabel: '2. Séparer filtrage et calcul',
          inputState: 'Données brutes hétérogènes',
          outputState: 'Helper getValidTasks() + getProgress()',
          explanation:
            'Chaque fonction a une responsabilité unique et devient testable isolément.',
        },
        {
          id: 'prog-sim-3',
          nodeId: 'prog-node-impl',
          actionLabel: '3. Écrire les gardes',
          inputState: 'total === 0',
          outputState: 'pourcentage = 0 (aucun NaN)',
          explanation:
            'Les gardes bloquent les entrées non-tableaux et évitent 0 / 0 = NaN.',
        },
        {
          id: 'prog-sim-4',
          nodeId: 'prog-node-verify',
          actionLabel: '4. Valider les cas limites',
          inputState: '[], [null], 100% terminées, statuts inconnus',
          outputState: 'Tous les invariants passent sans mutation d’entrée',
          explanation:
            'Vérifier les cas limites confirme que le module résiste aux données réelles.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'prog-q-1',
        question: 'Quel est l’avantage principal des clauses de garde (early return) ?',
        options: [
          'Augmenter le nombre de boucles',
          'Réduire l’imbrication des if/else et traiter vite les cas invalides',
          'Éviter d’utiliser des paramètres',
          'Forcer l’exécution asynchrone',
        ],
        correctIndex: 1,
        explanation:
          'Traiter les cas d’erreur ou vides en début de fonction garde le chemin principal plat et lisible.',
      },
      {
        id: 'prog-q-2',
        question: 'Face à un bug intermittent, quelle est la première action recommandée ?',
        options: [
          'Réécrire tout le fichier',
          'Supprimer les tests qui échouent',
          'Construire un cas minimal reproductible pour observer la cause racine',
          'Ajouter un try/catch vide autour du programme',
        ],
        correctIndex: 2,
        explanation:
          'Reproduire et isoler le bug permet d’identifier la cause exacte avant d’appliquer un correctif ciblé.',
      },
      {
        id: 'prog-q-3',
        question: 'Que signifie le principe de responsabilité unique pour une fonction ?',
        options: [
          'Elle doit contenir au moins 50 lignes',
          'Elle ne doit être appelée qu’une seule fois',
          'Elle ne peut pas retourner d’objet',
          'Elle remplit une tâche précise et cohérente, facile à nommer et tester',
        ],
        correctIndex: 3,
        explanation:
          'Une fonction focalisée sur une seule responsabilité est simple à comprendre, réutiliser et tester.',
      },
      {
        id: 'prog-q-4',
        question: 'Pourquoi séparer la logique métier pure de l’accès au DOM ou au localStorage ?',
        options: [
          'Pour rendre la logique déterministe et testable indépendamment de l’interface',
          'Parce que JavaScript interdit le DOM dans les fonctions',
          'Pour doubler la taille du bundle',
          'Pour éviter d’utiliser des variables const',
        ],
        correctIndex: 0,
        explanation:
          'Des fonctions pures sans dépendance UI sont réutilisables partout et simples à vérifier.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Programmation logicielle',
      goldenRule:
        'Spécifie le contrat, protège les frontières, écris pour le prochain lecteur puis vérifie les cas limites.',
      items: [
        { id: 'prog-m-1', label: 'Clauses de garde', value: 'Traiter !valid / vide en début de fonction' },
        { id: 'prog-m-2', label: 'Fonctions pures', value: 'Zéro mutation externe, sortie prévisible' },
        { id: 'prog-m-3', label: 'Gestion d’erreurs', value: 'Valider aux frontières · replis sûrs et explicites' },
        { id: 'prog-m-4', label: 'Refactoring', value: 'Clarifier sans altérer le comportement vérifié' },
      ],
      checklist: [
        'Chaque fonction a-t-elle un nom qui décrit exactement son action ?',
        'Les cas limites (null, [], chaîne vide, NaN) sont-ils couverts ?',
        'La logique de calcul est-elle séparée des effets de bord (réseau, stockage, UI) ?',
        'Ai-je vérifié qu’aucune donnée d’entrée n’est mutée par erreur ?',
      ],
    },
  },

  'web-development': {
    chapters: [
      {
        id: 'web-ch-1',
        order: 1,
        title: 'HTML sémantique et accessibilité WCAG',
        duration: '20 min',
        definition:
          'Le HTML sémantique utilise des balises porteuses de sens (header, nav, main, article, button) pour structurer le document pour les humains et les lecteurs d’écran.',
        explanation:
          "Utiliser <button> pour une action et <a href> pour une navigation apporte gratuitement la navigation au clavier (Tab, Entrée, Espace), le focus natif et le bon rôle ARIA. Un document accessible respecte aussi la hiérarchie des titres h1→h2→h3 et un contraste WCAG >= 4.5:1.",
        exampleTitle: 'Carte sémantique accessible avec hiérarchie claire',
        exampleType: 'code',
        exampleLanguage: 'html',
        exampleContent: `<article aria-labelledby="course-title">
  <header>
    <h2 id="course-title">Développement Web</h2>
    <a href="/ressources?sujet=HTML">Explorer le sujet</a>
  </header>
  <button type="button" aria-pressed="false">Marquer comme lu</button>
</article>`,
        keyPoints: [
          'Un seul <h1> principal par page, sans sauter de niveaux de titres.',
          'Jamais de <div> cliquable là où un <button> ou <a> convient.',
          'Toujours associer un <label htmlFor> à chaque champ de formulaire.',
        ],
      },
      {
        id: 'web-ch-2',
        order: 2,
        title: 'Mise en page moderne : Flexbox, Grid et Responsive',
        duration: '25 min',
        definition:
          'Flexbox orchestre les alignements sur un axe (ligne ou colonne), tandis que CSS Grid structure les grilles bidimensionnelles.',
        explanation:
          "En combinant variables CSS (:root), unités fluides (rem, %, clamp) et conteneurs flexibles avec min-width: 0, une interface s'adapte proprement de 375 px (mobile) à 1440 px (desktop) sans débordement horizontal ni texte tronqué illisible.",
        exampleTitle: 'Grille responsive sans media query superflue',
        exampleType: 'code',
        exampleLanguage: 'css',
        exampleContent: `.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.25rem;
}
.course-card {
  min-width: 0; /* Empêche un texte long ou <pre> de casser la grille */
}`,
        keyPoints: [
          'min-width: 0 sur les enfants flex/grid évite les débordements horizontaux.',
          'Cibles tactiles >= 44×44 px sur mobile et écrans tactiles.',
          'Respecter prefers-reduced-motion pour les animations.',
        ],
      },
      {
        id: 'web-ch-3',
        order: 3,
        title: 'Protocoles Web : HTTP, CORS, cache et résilience',
        duration: '20 min',
        definition:
          "Le navigateur dialogue avec les API via HTTP/HTTPS en gérant méthodes, statuts, en-têtes de cache et politique de même origine (CORS).",
        explanation:
          "Une application frontend robuste prévoit toujours quatre états d'interface : chargement (spinner/skeleton), succès, résultat vide et erreur réseau récupérable (bouton Réessayer). La mise en cache locale et le débouncing évitent de saturer les API publiques.",
        exampleTitle: 'Cycle d’état complet d’une vue asynchrone',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. Loading : afficher un indicateur clair + désactiver les doublons.
2. Success : normaliser et afficher les données sécurisées.
3. Empty : proposer un message utile et une action alternative.
4. Error : message humain + bouton Réessayer sans crash de la page.`,
        keyPoints: [
          'Distinguer 4xx (requête/auth/ressource absente) et 5xx (panne serveur).',
          'Toujours traiter les états vide, chargement et erreur.',
          'Limiter la taille du bundle et différer le chargement des routes secondaires.',
        ],
      },
      {
        id: 'web-ch-4',
        order: 4,
        title: 'Sécurité Frontend et Performance Web Vitals',
        duration: '20 min',
        definition:
          'La sécurité côté client prévient XSS et injections, tandis que les Core Web Vitals (LCP, INP, CLS) mesurent la fluidité perçue.',
        explanation:
          "Ne jamais injecter de HTML/SVG brut non assaini provenant d'une source externe. Côté performance, définir les dimensions des images pour éviter les décalages de mise en page (CLS = 0) et charger les médias non critiques en lazy.",
        exampleTitle: 'Assainissement et attributs d’image performants',
        exampleType: 'code',
        exampleLanguage: 'html',
        exampleContent: `<img
  src="/assets/diagram.svg"
  alt="Architecture client-serveur"
  width="800"
  height="500"
  loading="lazy"
  decoding="async"
/>`,
        keyPoints: [
          'LCP <= 2.5 s, CLS <= 0.1, INP <= 200 ms.',
          'Assainir tout SVG/Markdown externe avant rendu.',
          'Zéro secret ou clé privée exposé en dur dans le code client.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Pipeline de rendu navigateur et cycle HTTP',
      subtitle: 'De la requête réseau jusqu’à l’affichage fluide et accessible à l’écran',
      mode: 'flow',
      steps: [
        {
          id: 'web-flow-1',
          stepLabel: 'Étape 1',
          title: 'HTML & DOM',
          detail: 'Analyse sémantique des balises, rôles ARIA et ordre de tabulation.',
          metricTag: 'Accessibilité',
        },
        {
          id: 'web-flow-2',
          stepLabel: 'Étape 2',
          title: 'CSSOM & Layout',
          detail: 'Calcul des styles, grilles Flexbox/Grid et dimensions stables (CLS).',
          metricTag: 'Responsive',
        },
        {
          id: 'web-flow-3',
          stepLabel: 'Étape 3',
          title: 'Logique JS & État',
          detail: 'Gestion des interactions, composants et mises à jour déclaratives.',
          metricTag: 'INP < 200 ms',
        },
        {
          id: 'web-flow-4',
          stepLabel: 'Étape 4',
          title: 'Réseau & Cache',
          detail: 'Appels API annulables, états Loading/Empty/Error et résilience.',
          metricTag: 'HTTP / JSON',
        },
      ],
      comparisons: [
        {
          id: 'web-cmp-1',
          aspect: 'Contrôles interactifs',
          naiveApproach: '<div onClick={...}> sans rôle, ni clavier, ni focus visible',
          structuredApproach: '<button type="button"> / <Link> natifs avec :focus-visible',
        },
        {
          id: 'web-cmp-2',
          aspect: 'États asynchrones',
          naiveApproach: 'Afficher uniquement le cas nominal quand l’API répond vite',
          structuredApproach: 'Gérer Loading, Empty, Error récupérable et AbortController',
        },
        {
          id: 'web-cmp-3',
          aspect: 'Grille mobile',
          naiveApproach: 'Largeurs fixes en px créant un scroll horizontal à 375 px',
          structuredApproach: 'Grille fluide, min-width: 0 et zones tactiles >= 44 px',
        },
      ],
    },
    interactiveScenario: {
      title: 'Parcours complet d’une page catalogue responsive et résiliente',
      prompt:
        'Explore les 4 couches qui transforment une simple page web en interface fiable sur desktop et mobile.',
      steps: [
        {
          id: 'web-sim-1',
          nodeId: 'web-node-dom',
          actionLabel: '1. Structurer le DOM sémantique',
          inputState: 'Maquette d’une fiche ressource',
          outputState: '<main>, <article>, <h1>, <Link>, <button> validés au clavier',
          explanation:
            'Chaque élément interactif est atteignable par Tab et compris par les technologies d’assistance.',
        },
        {
          id: 'web-sim-2',
          nodeId: 'web-node-css',
          actionLabel: '2. Appliquer la grille fluide',
          inputState: 'Écrans 375 px, 768 px et 1440 px',
          outputState: '1 → 2 → 4 colonnes sans débordement horizontal',
          explanation:
            'Flexbox, Grid et min-width: 0 garantissent un rendu net quelle que soit la largeur.',
        },
        {
          id: 'web-sim-3',
          nodeId: 'web-node-js',
          actionLabel: '3. Piloter les états d’interface',
          inputState: 'Saisie utilisateur "JavaScript"',
          outputState: 'Filtre mis à jour + état Loading puis cartes rendues',
          explanation:
            'La logique JS synchronise URL, filtres et état React sans rechargement complet.',
        },
        {
          id: 'web-sim-4',
          nodeId: 'web-node-net',
          actionLabel: '4. Sécuriser l’échange réseau',
          inputState: 'Timeout API ou réponse sans sujets',
          outputState: 'Repli propre + bouton Réessayer sans erreur console',
          explanation:
            'La couche réseau isole les pannes et garantit une expérience continue à l’utilisateur.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'web-q-1',
        question: 'Quelle balise HTML utiliser pour déclencher une action locale (ex. ouvrir un panneau) ?',
        options: ['<div role="text">', '<button type="button">', '<span>', '<a href="#">'],
        correctIndex: 1,
        explanation:
          '<button type="button"> fournit nativement le focus clavier, l’activation par Entrée/Espace et le bon rôle sémantique.',
      },
      {
        id: 'web-q-2',
        question: 'Pourquoi ajouter min-width: 0 sur un conteneur enfant dans un layout Flexbox ?',
        options: [
          'Pour autoriser la troncature (text-truncate) et éviter le débordement horizontal',
          'Pour masquer l’élément sur mobile',
          'Pour accélérer les requêtes HTTP',
          'Pour supprimer les bordures CSS',
        ],
        correctIndex: 0,
        explanation:
          'Par défaut, un flex item a min-width: auto et refuse de rétrécir sous la taille de son contenu long.',
      },
      {
        id: 'web-q-3',
        question: 'Quel indicateur Core Web Vitals mesure la stabilité visuelle lors du chargement ?',
        options: ['TTFB', 'DNS', 'CLS (Cumulative Layout Shift)', 'MIME'],
        correctIndex: 2,
        explanation:
          'Le CLS quantifie les sauts inattendus d’éléments à l’écran causés par des images ou blocs sans dimensions.',
      },
      {
        id: 'web-q-4',
        question: 'Quelle pratique réduit le risque de faille XSS lors d’un affichage dynamique ?',
        options: [
          'Désactiver HTTPS',
          'Éviter innerHTML brut et assainir tout markup externe',
          'Stocker les mots de passe dans l’URL',
          'Utiliser uniquement des tableaux mutables',
        ],
        correctIndex: 1,
        explanation:
          'L’échappement du texte (textContent / JSX) et l’assainissement strict empêchent l’injection de scripts.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Développement Web',
      goldenRule:
        'HTML sémantique d’abord, CSS fluide ensuite, JS progressif et états réseau complets.',
      items: [
        { id: 'web-m-1', label: 'Sémantique', value: '<button> pour agir · <a / Link> pour naviguer' },
        { id: 'web-m-2', label: 'Layout', value: 'Flex (1D) + Grid (2D) + min-width: 0' },
        { id: 'web-m-3', label: '4 états UI', value: 'Loading · Success · Empty · Error + Retry' },
        { id: 'web-m-4', label: 'A11y & Mobile', value: 'Contraste >= 4.5:1 · Cibles >= 44 px' },
      ],
      checklist: [
        'Toute action est-elle utilisable au clavier uniquement (Tab / Entrée / Échap) ?',
        'La page reste-t-elle sans scroll horizontal à 375 px de large ?',
        'Les images ont-elles un alt pertinent et des dimensions stables ?',
        'Les erreurs réseau affichent-elles un message clair avec possibilité de réessayer ?',
      ],
    },
  },

  databases: {
    chapters: [
      {
        id: 'db-ch-1',
        order: 1,
        title: 'Modélisation relationnelle, clés et normalisation',
        duration: '25 min',
        definition:
          'Une base relationnelle organise les données en tables liées par des clés primaires (PK) et étrangères (FK) pour garantir l’intégrité.',
        explanation:
          "La normalisation (1NF, 2NF, 3NF) élimine la redondance et les anomalies de mise à jour : une information métier vit à un seul endroit, et les relations N-N passent par une table d'association. Les contraintes NOT NULL, UNIQUE et FOREIGN KEY protègent la cohérence au niveau du SGBD.",
        exampleTitle: 'Schéma normalisé Étudiant ↔ Inscription ↔ Cours',
        exampleType: 'code',
        exampleLanguage: 'sql',
        exampleContent: `CREATE TABLE courses (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL
);

CREATE TABLE enrollments (
  student_id INTEGER NOT NULL,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (student_id, course_id)
);`,
        keyPoints: [
          'Chaque table possède une clé primaire stable et non nulle.',
          'Une relation N-N nécessite toujours une table pivot.',
          'Les contraintes SGBD restent le dernier rempart contre les données invalides.',
        ],
      },
      {
        id: 'db-ch-2',
        order: 2,
        title: 'Requêtes SQL, jointures et agrégations',
        duration: '25 min',
        definition:
          'SQL déclare QUOI obtenir plutôt que COMMENT le parcourir, grâce aux jointures (INNER, LEFT) et aux agrégations (GROUP BY, HAVING).',
        explanation:
          "L'ordre logique d'évaluation SQL diffère de l'ordre d'écriture : FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. Comprendre cette séquence explique pourquoi WHERE filtre les lignes brutes tandis que HAVING filtre les groupes calculés.",
        exampleTitle: 'Compter les cours actifs par domaine avec LEFT JOIN',
        exampleType: 'code',
        exampleLanguage: 'sql',
        exampleContent: `SELECT d.name AS domain_name, COUNT(c.id) AS total_courses
FROM domains d
LEFT JOIN courses c ON c.domain_id = d.id AND c.published = TRUE
GROUP BY d.id, d.name
HAVING COUNT(c.id) >= 1
ORDER BY total_courses DESC;`,
        keyPoints: [
          'INNER JOIN exclut les lignes sans correspondance ; LEFT JOIN garde toute la table de gauche.',
          'Placer les filtres de la table jointe droite dans ON pour préserver le LEFT JOIN.',
          'Éviter SELECT * en production : ne demander que les colonnes utiles.',
        ],
      },
      {
        id: 'db-ch-3',
        order: 3,
        title: 'Index B-Tree, plans d’exécution et requêtes N+1',
        duration: '20 min',
        definition:
          "Un index B-Tree maintient une structure triée permettant d'accéder aux lignes en O(log n) au lieu d'un scan complet de la table.",
        explanation:
          "EXPLAIN ANALYZE révèle si le SGBD effectue un Sequential Scan ou un Index Scan. Attention toutefois : chaque index accélère les lectures mais ralentit légèrement INSERT/UPDATE. Côté applicatif, le problème N+1 survient lorsqu'une boucle exécute une requête SQL par élément au lieu d'une jointure ou d'un IN.",
        exampleTitle: 'Index composite adapté à un filtre + tri fréquent',
        exampleType: 'code',
        exampleLanguage: 'sql',
        exampleContent: `CREATE INDEX idx_tasks_status_due
ON study_tasks (status, due_date);
-- Optimise : WHERE status = 'en_cours' ORDER BY due_date ASC`,
        keyPoints: [
          'L’ordre des colonnes dans un index composite compte (règle du préfixe gauche).',
          'Toujours vérifier le plan réel avec EXPLAIN ANALYZE sur des volumes réalistes.',
          'Regrouper les lectures pour éliminer les requêtes N+1.',
        ],
      },
      {
        id: 'db-ch-4',
        order: 4,
        title: 'Transactions ACID, concurrence et SQL vs NoSQL',
        duration: '20 min',
        definition:
          "Une transaction ACID garantit Atomicité, Cohérence, Isolation et Durabilité lors d'opérations critiques composées de plusieurs écritures.",
        explanation:
          "En cas de panne au milieu d'un virement ou d'une réservation, ROLLBACK annule l'ensemble de la transaction. Le choix SQL vs NoSQL (document, clé-valeur) dépend du besoin : intégrité relationnelle forte et requêtes ad hoc côté SQL ; schéma souple ou partitionnement massif côté NoSQL.",
        exampleTitle: 'Transaction atomique avec contrôle de concurrence',
        exampleType: 'code',
        exampleLanguage: 'sql',
        exampleContent: `BEGIN;
UPDATE accounts SET balance = balance - 50 WHERE id = 1 AND balance >= 50;
UPDATE accounts SET balance = balance + 50 WHERE id = 2;
COMMIT;`,
        keyPoints: [
          'Atomicité : tout réussit ou tout est annulé (COMMIT / ROLLBACK).',
          'Utiliser systématiquement des requêtes préparées paramétrées (anti-SQLi).',
          'SQL reste le choix par défaut pour les données structurées et relationnelles.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Cycle de traitement d’une requête SQL dans le SGBD',
      subtitle: 'Du texte SQL jusqu’à l’accès indexé et à la validation ACID',
      mode: 'architecture',
      steps: [
        {
          id: 'db-flow-1',
          stepLabel: 'Étape 1',
          title: 'Modèle & Contraintes',
          detail: 'Tables normalisées, PK/FK et règles d’intégrité vérifiées.',
          metricTag: '3NF · PK/FK',
        },
        {
          id: 'db-flow-2',
          stepLabel: 'Étape 2',
          title: 'Analyse & Planificateur',
          detail: 'Parsing SQL, estimation des coûts et choix Index Scan vs Seq Scan.',
          metricTag: 'EXPLAIN',
        },
        {
          id: 'db-flow-3',
          stepLabel: 'Étape 3',
          title: 'Moteur B-Tree / Pages',
          detail: 'Traversée logarithmique de l’index et lecture des pages en cache.',
          metricTag: 'O(log n)',
        },
        {
          id: 'db-flow-4',
          stepLabel: 'Étape 4',
          title: 'Journal WAL & ACID',
          detail: 'Verrous/MVCC pour l’isolation et journalisation durable au COMMIT.',
          metricTag: 'ACID',
        },
      ],
      comparisons: [
        {
          id: 'db-cmp-1',
          aspect: 'Recherche sur grande table',
          naiveApproach: 'Sequential Scan complet sur 1M de lignes sans index',
          structuredApproach: 'Index B-Tree ciblé réduisant les lectures à quelques pages',
        },
        {
          id: 'db-cmp-2',
          aspect: 'Sécurité des requêtes',
          naiveApproach: 'Concaténation directe de chaînes utilisateur dans le SQL',
          structuredApproach: 'Requêtes préparées avec paramètres liés ($1, ?)',
        },
        {
          id: 'db-cmp-3',
          aspect: 'Chargement de relations',
          naiveApproach: '1 requête liste + N requêtes en boucle (problème N+1)',
          structuredApproach: 'Jointure SQL unique ou chargement groupé par lots',
        },
      ],
    },
    interactiveScenario: {
      title: 'Inspecteur SGBD : optimiser une requête de tableau de bord étudiant',
      prompt:
        'Clique sur les 4 nœuds pour voir comment le SGBD modélise, interroge, indexe et sécurise les données.',
      steps: [
        {
          id: 'db-sim-1',
          nodeId: 'db-node-schema',
          actionLabel: '1. Définir les clés et contraintes',
          inputState: 'Entités Students, Subjects, Progress',
          outputState: 'Clé composite (student_id, subject_slug) + FK vérifiée',
          explanation:
            'La modélisation empêche les doublons de progression et les références orphelines.',
        },
        {
          id: 'db-sim-2',
          nodeId: 'db-node-query',
          actionLabel: '2. Écrire la requête déclarative',
          inputState: 'Besoin : score par domaine même si 0 cours fini',
          outputState: 'LEFT JOIN + GROUP BY + COUNT(completed)',
          explanation:
            'LEFT JOIN conserve les domaines sans progression au lieu de les faire disparaître.',
        },
        {
          id: 'db-sim-3',
          nodeId: 'db-node-index',
          actionLabel: '3. Accélérer par index B-Tree',
          inputState: '500 000 lignes dans progress',
          outputState: 'Index Scan sur (student_id, updated_at) : 1.2 ms',
          explanation:
            'Le planificateur évite le parcours complet grâce à l’index composite sur les colonnes filtrées.',
        },
        {
          id: 'db-sim-4',
          nodeId: 'db-node-acid',
          actionLabel: '4. Valider en transaction ACID',
          inputState: 'Mise à jour score + marquage chapitre',
          outputState: 'BEGIN … COMMIT atomique, zéro état partiel',
          explanation:
            'Les deux écritures sont validées ensemble : aucune coupure ne laisse la base incohérente.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'db-q-1',
        question: 'Dans l’ordre d’exécution SQL, quelle clause s’applique APRÈS le GROUP BY ?',
        options: ['WHERE', 'FROM', 'HAVING', 'JOIN'],
        correctIndex: 2,
        explanation:
          'WHERE filtre les lignes individuelles avant regroupement ; HAVING filtre les groupes agrégés.',
      },
      {
        id: 'db-q-2',
        question: 'Quel est le coût principal d’ajouter de nombreux index sur une table ?',
        options: [
          'Les requêtes SELECT deviennent impossibles',
          'Les opérations INSERT, UPDATE et DELETE deviennent plus coûteuses et occupent plus d’espace',
          'La clé primaire est supprimée',
          'Les transactions perdent la propriété d’atomicité',
        ],
        correctIndex: 1,
        explanation:
          'Chaque modification de ligne doit aussi mettre à jour les arbres B-Tree de tous les index associés.',
      },
      {
        id: 'db-q-3',
        question: 'Comment prévenir efficacement les injections SQL côté code applicatif ?',
        options: [
          'Utiliser des requêtes préparées avec paramètres liés',
          'Renommer toutes les tables en majuscules',
          'Masquer les erreurs en CSS',
          'Remplacer LEFT JOIN par CROSS JOIN',
        ],
        correctIndex: 0,
        explanation:
          'Les requêtes paramétrées empêchent le moteur SQL d’interpréter une donnée utilisateur comme une commande.',
      },
      {
        id: 'db-q-4',
        question: 'Que garantit la lettre A (Atomicité) dans ACID ?',
        options: [
          'Les données sont automatiquement répliquées sur 3 continents',
          'Toutes les colonnes sont indexées',
          'Une transaction s’exécute en moins d’une milliseconde',
          'Soit toutes les opérations de la transaction réussissent, soit toutes sont annulées',
        ],
        correctIndex: 3,
        explanation:
          'Tout ou rien : un ROLLBACK restaure l’état antérieur si une étape échoue.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Bases de données',
      goldenRule:
        'Normalise ton schéma, indexe tes filtres fréquents, paramètre chaque requête et protège les écritures par ACID.',
      items: [
        { id: 'db-m-1', label: 'Ordre logique SQL', value: 'FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER' },
        { id: 'db-m-2', label: 'Indexation', value: 'B-Tree O(log n) sur FK et colonnes WHERE/ORDER BY' },
        { id: 'db-m-3', label: 'ACID', value: 'Atomicité · Cohérence · Isolation · Durabilité' },
        { id: 'db-m-4', label: 'Sécurité', value: 'Requêtes préparées systématiques (jamais de concaténation)' },
      ],
      checklist: [
        'Chaque clé étrangère critique est-elle indexée ?',
        'Ai-je éliminé les boucles de requêtes N+1 ?',
        'Les écritures liées sont-elles regroupées dans une transaction ?',
        'Toutes les entrées utilisateur passent-elles par des paramètres liés ?',
      ],
    },
  },

  'computer-networks': {
    chapters: [
      {
        id: 'net-ch-1',
        order: 1,
        title: 'Modèle TCP/IP, encapsulation et DNS',
        duration: '20 min',
        definition:
          'Internet repose sur une pile de couches (Application, Transport, Internet, Accès réseau) où chaque couche encapsule la précédente.',
        explanation:
          "Lorsqu'un navigateur tape un nom de domaine, il interroge d'abord le DNS pour obtenir l'adresse IP cible. Les données applicatives sont ensuite découpées en segments TCP (avec numéro de port), placées dans des paquets IP (routés d'un saut à l'autre) puis transmises en trames sur le lien physique.",
        exampleTitle: 'Résolution DNS puis ouverture de socket vers un port',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. DNS : "openlibrary.org" -> IP 207.241.224.2
2. Transport : port source éphémère -> port destination 443 (HTTPS)
3. IP : routage inter-réseaux via table de routage et masques CIDR
4. Réception : désencapsulation symétrique côté serveur.`,
        keyPoints: [
          'IP identifie la machine/interface ; le port (TCP/UDP) identifie le service.',
          'IPv4 utilise 32 bits (ex. /24 = 256 adresses) ; IPv6 utilise 128 bits.',
          'Le DNS agit comme l’annuaire hiérarchique d’Internet avec cache TTL.',
        ],
      },
      {
        id: 'net-ch-2',
        order: 2,
        title: 'TCP vs UDP : fiabilité contre latence minimale',
        duration: '20 min',
        definition:
          'TCP garantit la livraison ordonnée et sans perte via handshake et acquittements, tandis qu’UDP envoie des datagrammes sans connexion.',
        explanation:
          "TCP démarre par une poignée de main en 3 temps (SYN, SYN-ACK, ACK), retransmet les paquets perdus et régule le débit (contrôle de congestion). UDP supprime ces mécanismes pour minimiser la latence dans le streaming temps réel, la VoIP, les jeux ou les requêtes DNS simples.",
        exampleTitle: 'Poignée de main TCP en 3 étapes (Three-way Handshake)',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Client --[ SYN (seq=100) ]-------------> Serveur
Client <--[ SYN-ACK (seq=300, ack=101) ]-- Serveur
Client --[ ACK (ack=301) ]-------------> Serveur
// Connexion établie : les octets peuvent circuler de façon ordonnée.`,
        keyPoints: [
          'TCP : fiable, orienté connexion, contrôle de flux et congestion.',
          'UDP : rapide, sans état ni retransmission automatique.',
          'HTTP/3 s’appuie sur QUIC (au-dessus d’UDP) pour éviter le blocage tête-de-ligne.',
        ],
      },
      {
        id: 'net-ch-3',
        order: 3,
        title: 'HTTP/HTTPS, REST, statuts et en-têtes',
        duration: '25 min',
        definition:
          'HTTP structure les échanges web en requêtes (méthode, URL, en-têtes, corps) et réponses portées par un code de statut normalisé.',
        explanation:
          "GET est sûr et idempotent (lecture) ; PUT/DELETE sont idempotents ; POST crée ou déclenche une action. Les codes 2xx indiquent le succès, 3xx une redirection, 4xx une erreur client (401 non authentifié, 403 interdit, 404 introuvable, 429 trop de requêtes) et 5xx une défaillance serveur.",
        exampleTitle: 'Requête API REST avec cache conditionnel et statut',
        exampleType: 'code',
        exampleLanguage: 'http',
        exampleContent: `GET /works/OL45883W.json HTTP/2
Host: openlibrary.org
Accept: application/json

--> HTTP/2 200 OK
Cache-Control: public, max-age=300
Content-Type: application/json; charset=utf-8`,
        keyPoints: [
          'Distinguer 401 (qui es-tu ?) de 403 (tu n’as pas le droit).',
          'Cache-Control et ETag réduisent fortement la latence et la bande passante.',
          '429 Too Many Requests impose un backoff avant de réessayer.',
        ],
      },
      {
        id: 'net-ch-4',
        order: 4,
        title: 'TLS, pare-feu et sécurité des échanges',
        duration: '20 min',
        definition:
          'TLS chiffre le tunnel HTTP (HTTPS) et authentifie le serveur par certificat X.509 signé par une autorité de confiance.',
        explanation:
          "Pendant le handshake TLS, client et serveur négocient la version, vérifient l'identité du serveur via cryptographie asymétrique, puis échangent une clé de session symétrique rapide (AES-GCM / ChaCha20) garantissant confidentialité et intégrité contre l'écoute ou l'altération en chemin.",
        exampleTitle: 'Garanties apportées par HTTPS (HTTP + TLS)',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. Confidentialité : un observateur réseau ne lit ni l'URL détaillée ni le corps JSON.
2. Intégrité : toute modification d'un octet en transit invalide le tag d'authentification.
3. Authenticité : le certificat prouve que le domaine appartient bien au serveur joint.`,
        keyPoints: [
          'Asymétrique pour authentifier et échanger la clé ; symétrique pour chiffrer le flux.',
          'HSTS empêche le downgrade silencieux vers HTTP non chiffré.',
          'Toujours définir des timeouts et limiter les redirections côté client.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Trajet complet d’une requête HTTPS à travers les couches TCP/IP',
      subtitle: 'De la résolution DNS jusqu’au chiffrement TLS et au routage IP',
      mode: 'architecture',
      steps: [
        {
          id: 'net-flow-1',
          stepLabel: 'Couche App',
          title: 'DNS & HTTP/2',
          detail: 'Résolution du nom de domaine en IP et construction de la requête REST.',
          metricTag: 'Port 443',
        },
        {
          id: 'net-flow-2',
          stepLabel: 'Sécurité',
          title: 'Handshake TLS',
          detail: 'Vérification du certificat et négociation de la clé symétrique de session.',
          metricTag: 'Chiffrement',
        },
        {
          id: 'net-flow-3',
          stepLabel: 'Transport',
          title: 'Segmentation TCP',
          detail: 'Ouverture SYN/ACK, numéros de séquence et contrôle de congestion.',
          metricTag: 'Fiabilité',
        },
        {
          id: 'net-flow-4',
          stepLabel: 'Internet',
          title: 'Routage IP',
          detail: 'Acheminement des paquets de routeur en routeur jusqu’à l’IP cible.',
          metricTag: 'Paquets IP',
        },
      ],
      comparisons: [
        {
          id: 'net-cmp-1',
          aspect: 'Choix de transport',
          naiveApproach: 'Utiliser UDP sans contrôle pour un transfert de fichier critique',
          structuredApproach: 'TCP (ou QUIC) pour la fiabilité, UDP pour la voix/vidéo live',
        },
        {
          id: 'net-cmp-2',
          aspect: 'Statuts HTTP',
          naiveApproach: 'Renvoyer 200 OK avec un champ { error: true } dans le JSON',
          structuredApproach: 'Utiliser les codes sémantiques exacts (200, 400, 401, 404, 429, 503)',
        },
        {
          id: 'net-cmp-3',
          aspect: 'Résilience client',
          naiveApproach: 'Appels réseau sans timeout ni gestion de perte de connexion',
          structuredApproach: 'Timeouts bornés, annulation AbortController et backoff sur 429/5xx',
        },
      ],
    },
    interactiveScenario: {
      title: 'Traceur réseau : appel GET https://openlibrary.org/search.json',
      prompt:
        'Clique sur chaque couche pour suivre le paquet depuis ton navigateur jusqu’au serveur Open Library.',
      steps: [
        {
          id: 'net-sim-1',
          nodeId: 'net-node-app',
          actionLabel: '1. Résoudre DNS & préparer HTTP',
          inputState: 'URL https://openlibrary.org/search.json?q=react',
          outputState: 'IP résolue + requête GET /search.json prête',
          explanation:
            'La couche application traduit le domaine en IP via DNS et formate la requête HTTP.',
        },
        {
          id: 'net-sim-2',
          nodeId: 'net-node-trans',
          actionLabel: '2. Établir la session TCP',
          inputState: 'Port client 52104 → Port serveur 443',
          outputState: 'Handshake SYN / SYN-ACK / ACK validé',
          explanation:
            'TCP ouvre un canal bidirectionnel fiable et numérote chaque segment transmis.',
        },
        {
          id: 'net-sim-3',
          nodeId: 'net-node-ip',
          actionLabel: '3. Router les paquets IP',
          inputState: 'Paquet IP source → IP destination',
          outputState: 'Acheminement via passerelle et routeurs intermédiaires (TTL)',
          explanation:
            'Chaque routeur lit l’adresse IP de destination et relaie le paquet vers le saut suivant.',
        },
        {
          id: 'net-sim-4',
          nodeId: 'net-node-sec',
          actionLabel: '4. Chiffrer et vérifier via TLS',
          inputState: 'Certificat serveur reçu',
          outputState: 'Tunnel chiffré HTTPS actif → réponse JSON intègre',
          explanation:
            'TLS authentifie le serveur et protège le contenu JSON contre toute interception.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'net-q-1',
        question: 'Quel code HTTP signifie « authentifié mais permissions insuffisantes » ?',
        options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '502 Bad Gateway'],
        correctIndex: 1,
        explanation:
          '401 indique une absence ou invalidité d’authentification ; 403 refuse l’accès malgré l’identité connue.',
      },
      {
        id: 'net-q-2',
        question: 'Dans quel ordre se déroule l’ouverture d’une connexion TCP ?',
        options: [
          'ACK → SYN → FIN',
          'GET → 200 → CLOSE',
          'SYN → SYN-ACK → ACK',
          'DNS → ARP → ICMP',
        ],
        correctIndex: 2,
        explanation:
          'La poignée de main TCP synchronise les numéros de séquence en trois messages : SYN, SYN-ACK, ACK.',
      },
      {
        id: 'net-q-3',
        question: 'Pourquoi TLS combine-t-il cryptographie asymétrique et symétrique ?',
        options: [
          'L’asymétrique authentifie et négocie le secret, puis la symétrique chiffre vite les données',
          'Parce que la symétrique ne fonctionne que sur UDP',
          'Pour supprimer l’usage des adresses IP',
          'Pour contourner le DNS',
        ],
        correctIndex: 0,
        explanation:
          'Le chiffrement symétrique (AES/ChaCha20) est beaucoup plus rapide pour transférer de gros volumes après l’échange initial.',
      },
      {
        id: 'net-q-4',
        question: 'Quel protocole choisir pour de la visioconférence temps réel où une trame perdue devient vite obsolète ?',
        options: ['FTP', 'SMTP', 'UDP', 'Telnet'],
        correctIndex: 2,
        explanation:
          'UDP évite d’attendre les retransmissions de vieux paquets audio/vidéo qui ralentiraient la conversation.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Réseaux informatiques',
      goldenRule:
        'DNS résout le nom, IP route les paquets, TCP/UDP assure le transport et TLS verrouille la confidentialité.',
      items: [
        { id: 'net-m-1', label: 'Ports clés', value: 'HTTP 80 · HTTPS 443 · DNS 53 · SSH 22' },
        { id: 'net-m-2', label: 'TCP vs UDP', value: 'TCP = fiable & ordonné · UDP = temps réel léger' },
        { id: 'net-m-3', label: 'Codes HTTP', value: '2xx OK · 3xx Redir · 4xx Client · 5xx Serveur' },
        { id: 'net-m-4', label: 'HTTPS / TLS', value: 'Authenticité (certificat) + Intégrité + Confidentialité' },
      ],
      checklist: [
        'Toutes les communications sensibles passent-elles par HTTPS/TLS ?',
        'Les appels API gèrent-ils les statuts 401, 403, 404, 429 et 5xx ?',
        'Ai-je prévu des timeouts et une annulation propre côté client ?',
        'Les en-têtes de cache et la compression sont-ils exploités ?',
      ],
    },
  },

  'artificial-intelligence': {
    chapters: [
      {
        id: 'ai-ch-1',
        order: 1,
        title: 'Paradigmes d’apprentissage et préparation des données',
        duration: '20 min',
        definition:
          "L'apprentissage automatique extrait des régularités statistiques à partir de données (supervisé, non supervisé ou par renforcement).",
        explanation:
          "En apprentissage supervisé, on dispose d'exemples étiquetés (régression ou classification). En non supervisé, on découvre des structures (clustering, réduction de dimension). Dans tous les cas, la qualité du nettoyage (valeurs manquantes, normalisation, fuite de données) pèse plus que la complexité du modèle.",
        exampleTitle: 'Pipeline sain sans fuite de données (Data Leakage)',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. Séparer d'abord les données : Train (70%) / Validation (15%) / Test (15%).
2. Calculer moyenne et écart-type UNIQUEMENT sur Train.
3. Appliquer cette même transformation à Validation et Test.
// Si on normalise avant le split, le modèle "voit" la distribution du Test.`,
        keyPoints: [
          'Toujours diviser Train / Validation / Test avant toute imputation ou scaling.',
          'Éviter les features corrélées au futur (data leakage).',
          'Commencer par un modèle simple (baseline) avant d’essayer des réseaux profonds.',
        ],
      },
      {
        id: 'ai-ch-2',
        order: 2,
        title: 'Entraînement, fonction de perte et descente de gradient',
        duration: '25 min',
        definition:
          'Entraîner un modèle consiste à ajuster ses paramètres θ pour minimiser une fonction de perte L(y, ŷ) mesurant l’erreur de prédiction.',
        explanation:
          "À chaque itération, le gradient indique la direction de plus forte pente de l'erreur ; on met à jour les poids dans le sens opposé avec un taux d'apprentissage η (learning rate). Un η trop grand fait diverger l'entraînement, tandis qu'un η trop petit bloque la convergence.",
        exampleTitle: 'Choix de fonction de perte selon la tâche',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `- Régression (prix, durée) : MSE ou MAE (erreur quadratique / absolue).
- Classification binaire ou multi-classe : Entropie croisée (Cross-Entropy).
- Mise à jour : θ_new = θ_old - η * ∇L(θ_old).`,
        keyPoints: [
          'La fonction de perte doit être dérivable pour guider la rétropropagation.',
          'Normaliser les entrées accélère et stabilise la descente de gradient.',
          'Les optimiseurs adaptatifs (Adam) ajustent le pas par paramètre.',
        ],
      },
      {
        id: 'ai-ch-3',
        order: 3,
        title: 'Biais-variance, surapprentissage et métriques justes',
        duration: '25 min',
        definition:
          'Un modèle sous-apprend (biais élevé) s’il est trop rigide, ou surapprend (variance élevée) s’il mémorise le bruit du jeu d’entraînement.',
        explanation:
          "Sur des données déséquilibrées (ex. 99% sains, 1% fraude), l'exactitude (accuracy) est trompeuse : un modèle qui prédit toujours « sain » obtient 99% ! On utilise alors Précision, Rappel, F1-score ou ROC-AUC, ainsi que la régularisation (L2, dropout, early stopping).",
        exampleTitle: 'Diagnostiquer Overfitting vs Underfitting',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `- Underfitting : Train score = 62%, Val score = 60% → modèle trop simple.
- Overfitting  : Train score = 99%, Val score = 68% → mémorisation du bruit.
  Remèdes : plus de données, régularisation L2, dropout ou validation croisée.`,
        keyPoints: [
          'Comparer systématiquement la perte Train et la perte Validation.',
          'Précision = fiabilité des positifs ; Rappel = couverture des vrais positifs.',
          'La validation croisée k-fold fiabilise l’estimation sur petits jeux.',
        ],
      },
      {
        id: 'ai-ch-4',
        order: 4,
        title: 'LLM, RAG et IA responsable en production',
        duration: '20 min',
        definition:
          'Les grands modèles de langage (Transformers) génèrent du texte probabiliste et gagnent en fiabilité lorsqu’ils sont ancrés sur des sources vérifiées (RAG).',
        explanation:
          "Un LLM peut produire des hallucinations plausibles mais fausses s'il manque de contexte. Le Retrieval-Augmented Generation (RAG) injecte les passages documentaires pertinents dans le prompt, réduit les erreurs factuelles et permet de citer les sources tout en surveillant les biais et la confidentialité.",
        exampleTitle: 'Architecture RAG pour un assistant pédagogique',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. Indexer les fiches de cours en vecteurs (embeddings).
2. À la question de l'étudiant, récupérer les 3 extraits les plus proches.
3. Construire un prompt contraint : "Réponds uniquement à partir de ces extraits".
4. Valider le format de sortie JSON/texte avant affichage.`,
        keyPoints: [
          'Toujours borner la sortie attendue et valider les schémas retournés.',
          'Auditer les biais statistiques et ne jamais envoyer de données sensibles sans accord.',
          'Mesurer latence, coût par requête et taux d’erreur factuelle.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Pipeline complet d’un projet Machine Learning fiable',
      subtitle: 'De la donnée brute à l’inférence surveillée sans fuite ni surapprentissage',
      mode: 'flow',
      steps: [
        {
          id: 'ai-flow-1',
          stepLabel: 'Étape 1',
          title: 'Données & Split',
          detail: 'Nettoyage, split Train/Val/Test et préparation sans fuite de données.',
          metricTag: 'Features propres',
        },
        {
          id: 'ai-flow-2',
          stepLabel: 'Étape 2',
          title: 'Entraînement',
          detail: 'Optimisation des poids par gradient sur une baseline puis modèle cible.',
          metricTag: 'Loss ↓',
        },
        {
          id: 'ai-flow-3',
          stepLabel: 'Étape 3',
          title: 'Évaluation & Métriques',
          detail: 'Contrôle F1/AUC/RMSE sur validation et vérification biais-variance.',
          metricTag: 'Généralisation',
        },
        {
          id: 'ai-flow-4',
          stepLabel: 'Étape 4',
          title: 'Inférence & Garde-fous',
          detail: 'Déploiement borné, suivi de dérive (drift) et validation des sorties.',
          metricTag: 'Production sûre',
        },
      ],
      comparisons: [
        {
          id: 'ai-cmp-1',
          aspect: 'Normalisation',
          naiveApproach: 'Scaler tout le dataset avant de séparer Train et Test',
          structuredApproach: 'Fit du scaler sur Train uniquement, transform sur Val/Test',
        },
        {
          id: 'ai-cmp-2',
          aspect: 'Choix de métrique',
          naiveApproach: 'Accuracy brute sur classes à 98% / 2%',
          structuredApproach: 'Matrice de confusion, Précision, Rappel et F1-score',
        },
        {
          id: 'ai-cmp-3',
          aspect: 'Usage de LLM',
          naiveApproach: 'Prompt libre sans contexte ni vérification du format',
          structuredApproach: 'Ancrage documentaire (RAG), consigne stricte et parseur sûr',
        },
      ],
    },
    interactiveScenario: {
      title: 'Simulateur ML : prédire le risque de décrochage étudiant',
      prompt:
        'Parcours les 4 étapes du pipeline pour éviter les pièges classiques du Machine Learning.',
      steps: [
        {
          id: 'ai-sim-1',
          nodeId: 'ai-node-data',
          actionLabel: '1. Nettoyer et séparer les cohortes',
          inputState: '10 000 dossiers étudiants bruts',
          outputState: 'Split 70/15/15 sans variables futures + scaling sur Train',
          explanation:
            'On retire toute donnée postérieure à la date de prédiction pour éviter une fuite de données.',
        },
        {
          id: 'ai-sim-2',
          nodeId: 'ai-node-train',
          actionLabel: '2. Entraîner et régulariser',
          inputState: 'Baseline logistique → Gradient Boosting',
          outputState: 'Perte Train et Validation convergentes',
          explanation:
            'La comparaison à une baseline simple prouve que le modèle plus complexe apporte un vrai gain.',
        },
        {
          id: 'ai-sim-3',
          nodeId: 'ai-node-eval',
          actionLabel: '3. Évaluer avec F1 & Rappel',
          inputState: 'Classe minoritaire : 12% des cas',
          outputState: 'Rappel = 0.84, F1 = 0.79 sur Test jamais vu',
          explanation:
            'Le rappel élevé garantit de repérer la majorité des étudiants ayant besoin d’accompagnement.',
        },
        {
          id: 'ai-sim-4',
          nodeId: 'ai-node-deploy',
          actionLabel: '4. Encadrer la décision',
          inputState: 'Score de risque + facteurs explicatifs',
          outputState: 'Recommandation humaine + suivi mensuel de dérive',
          explanation:
            'Un garde-fou humain et un monitoring détectent toute dégradation lorsque les données évoluent.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'ai-q-1',
        question: 'Quel symptôme caractérise clairement le surapprentissage (overfitting) ?',
        options: [
          'Score faible à la fois sur Train et sur Validation',
          'Score très élevé sur Train mais nettement plus faible sur Validation',
          'Temps d’inférence inférieur à 5 ms',
          'Jeu de données parfaitement équilibré',
        ],
        correctIndex: 1,
        explanation:
          'Un grand écart entre performance d’entraînement et validation montre que le modèle mémorise le bruit.',
      },
      {
        id: 'ai-q-2',
        question: 'Pourquoi calculer la moyenne de standardisation uniquement sur le jeu Train ?',
        options: [
          'Pour réduire le nombre de colonnes',
          'Pour doubler la vitesse de Python',
          'Pour éviter toute fuite statistique d’information du jeu Test vers l’entraînement',
          'Parce que Test ne contient jamais de nombres',
        ],
        correctIndex: 2,
        explanation:
          'Le jeu de test doit simuler des données totalement inconnues au moment de l’entraînement.',
      },
      {
        id: 'ai-q-3',
        question: 'Dans quel cas l’exactitude (accuracy) est-elle particulièrement trompeuse ?',
        options: [
          'Quand les classes sont fortement déséquilibrées',
          'Quand il y a exactement 50% de positifs et 50% de négatifs',
          'Quand on utilise une régression linéaire',
          'Quand le modèle est déjà régularisé',
        ],
        correctIndex: 0,
        explanation:
          'Sur 99% de négatifs, un classifieur trivial atteindrait 99% d’accuracy sans détecter un seul cas positif.',
      },
      {
        id: 'ai-q-4',
        question: 'Quel est le rôle principal du RAG (Retrieval-Augmented Generation) ?',
        options: [
          'Supprimer l’étape d’évaluation',
          'Ancrer la réponse d’un LLM dans des documents pertinents récupérés à la volée',
          'Remplacer la descente de gradient par du SQL',
          'Convertir une image PNG en SVG',
        ],
        correctIndex: 1,
        explanation:
          'Le RAG réduit les hallucinations en fournissant au modèle des sources à jour dans son contexte.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Intelligence artificielle',
      goldenRule:
        'Sépare Train/Val/Test avant toute transformation, commence par une baseline et évalue avec la bonne métrique.',
      items: [
        { id: 'ai-m-1', label: 'Anti-leakage', value: 'Split d’abord · fit sur Train uniquement' },
        { id: 'ai-m-2', label: 'Biais vs Variance', value: 'Underfitting (biais) · Overfitting (variance)' },
        { id: 'ai-m-3', label: 'Déséquilibre', value: 'Précision, Rappel, F1-score, ROC-AUC' },
        { id: 'ai-m-4', label: 'LLM fiable', value: 'RAG + validation de schéma + garde-fous' },
      ],
      checklist: [
        'Aucune donnée future ou issue du jeu Test n’a fui dans les features ?',
        'Ai-je comparé mon modèle à une baseline simple ?',
        'La métrique d’évaluation reflète-t-elle le coût réel des faux positifs/négatifs ?',
        'Les sorties du modèle sont-elles contrôlées avant action critique ?',
      ],
    },
  },

  mathematics: {
    chapters: [
      {
        id: 'math-ch-1',
        order: 1,
        title: 'Logique, ensembles et combinatoire discrète',
        duration: '20 min',
        definition:
          'Les mathématiques discrètes formalisent les objets finis et dénombrables (propositions, ensembles, relations, graphes) au cœur de l’informatique.',
        explanation:
          "Les lois de De Morgan permettent de simplifier les conditions booléennes complexes : !(A && B) équivaut à !A || !B. La combinatoire dénombre les configurations possibles (permutations n!, combinaisons C(n,k)) pour estimer la taille d'un espace de recherche ou la robustesse d'un mot de passe.",
        exampleTitle: 'Simplifier une garde logique avec les lois de De Morgan',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `// Au lieu de : if (!(hasToken && !isExpired)) return false
// Équivalent lisible :
if (!hasToken || isExpired) {
  return false
}`,
        keyPoints: [
          '!(A && B) ≡ !A || !B et !(A || B) ≡ !A && !B.',
          'Une implication A ⇒ B est équivalente à sa contraposée ¬B ⇒ ¬A.',
          'Le dénombrement évite d’explorer des espaces exponentiels O(2^n) sans borne.',
        ],
      },
      {
        id: 'math-ch-2',
        order: 2,
        title: 'Algèbre linéaire : vecteurs, matrices et produit scalaire',
        duration: '25 min',
        definition:
          'L’algèbre linéaire représente les données multidimensionnelles sous forme de vecteurs et les transformations linéaires sous forme de matrices.',
        explanation:
          "Dans la recherche sémantique, la 3D ou les réseaux de neurones, chaque entité devient un vecteur. Le produit scalaire u·v mesure l'alignement de deux vecteurs (similarité cosinus), tandis que le produit matriciel A×B enchaîne projections, rotations et couches neuronales.",
        exampleTitle: 'Similarité cosinus entre deux vecteurs d’embeddings',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `u = (3, 4), v = (6, 8)
u · v = 3*6 + 4*8 = 50
||u|| = 5, ||v|| = 10
cos(θ) = 50 / (5 * 10) = 1.0 → vecteurs parfaitement colinéaires !`,
        keyPoints: [
          'Un produit matriciel (m×k) × (k×n) exige des dimensions intérieures égales.',
          'La similarité cosinus reste comprise entre -1 et +1 indépendamment de la norme.',
          'Les valeurs propres révèlent les directions principales (ACP / PCA).',
        ],
      },
      {
        id: 'math-ch-3',
        order: 3,
        title: 'Probabilités, théorème de Bayes et statistiques',
        duration: '25 min',
        definition:
          'Les probabilités quantifient l’incertitude, et le théorème de Bayes met à jour la probabilité d’une hypothèse lorsqu’une nouvelle preuve arrive.',
        explanation:
          "Confondre moyenne et médiane fausse l'analyse de latence réseau où quelques valeurs extrêmes tirent la moyenne vers le haut : on préfère médiane et percentiles (p95, p99). Avec Bayes, P(A|B) = P(B|A)·P(A) / P(B) rappelle l'importance cruciale de la fréquence de base (prior).",
        exampleTitle: 'Piège de la fréquence de base en détection d’anomalie',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Prévalence réelle : 1% (P(A) = 0.01). Test sensible à 99%, 5% de faux positifs.
Sur 1000 requêtes : ~10 vraies attaques détectées, mais ~50 faux positifs !
P(Attaque | Alerte) ≈ 10 / 60 = 16.7% (et non 99%).`,
        keyPoints: [
          'Toujours vérifier le prior (taux de base) avant d’interpréter un test.',
          'Médiane et P95 résistent aux valeurs aberrantes contrairement à la moyenne.',
          'Corrélation ≠ causalité : rechercher les facteurs confondants.',
        ],
      },
      {
        id: 'math-ch-4',
        order: 4,
        title: 'Dérivées, convexité et optimisation numérique',
        duration: '20 min',
        definition:
          'Le calcul différentiel fournit le gradient ∇f qui indique comment ajuster des variables continues pour minimiser une fonction de coût.',
        explanation:
          "Sur une fonction convexe (forme de bol), tout minimum local est aussi le minimum global. Sur des surfaces non convexes (deep learning), la règle de dérivation en chaîne (chain rule) permet de propager les gradients couche par couche tout en évitant les divergences numériques.",
        exampleTitle: 'Règle de la chaîne sur fonction composée',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Soit y = (3x + 1)^2, on pose u = 3x + 1 et y = u^2.
dy/dx = (dy/du) * (du/dx) = (2u) * 3 = 6(3x + 1).
C'est exactement le principe de la rétropropagation.`,
        keyPoints: [
          'En un extremum différentiable intérieur, le gradient s’annule (∇f = 0).',
          'La règle de la chaîne décompose un grand graphe de calcul en dérivées locales.',
          'Attention à l’instabilité des flottants IEEE 754 (0.1 + 0.2 !== 0.3).',
        ],
      },
    ],
    flowDiagram: {
      title: 'Boîte à outils mathématique de l’ingénieur informatique',
      subtitle: 'Relier formalisation discrète, calcul vectoriel, incertitude et optimisation',
      mode: 'architecture',
      steps: [
        {
          id: 'math-flow-1',
          stepLabel: 'Socle 1',
          title: 'Logique & Discret',
          detail: 'Ensembles, graphes, preuves par récurrence et combinatoire.',
          metricTag: 'Preuves & Big-O',
        },
        {
          id: 'math-flow-2',
          stepLabel: 'Socle 2',
          title: 'Algèbre linéaire',
          detail: 'Vecteurs, produits scalaires, matrices et projections.',
          metricTag: 'Espaces R^n',
        },
        {
          id: 'math-flow-3',
          stepLabel: 'Socle 3',
          title: 'Probas & Stats',
          detail: 'Conditionnement bayésien, variance et percentiles robustes.',
          metricTag: 'Incertitude',
        },
        {
          id: 'math-flow-4',
          stepLabel: 'Socle 4',
          title: 'Optimisation',
          detail: 'Gradients, dérivées composées et recherche d’optimum.',
          metricTag: 'Convergence',
        },
      ],
      comparisons: [
        {
          id: 'math-cmp-1',
          aspect: 'Mesure de latence',
          naiveApproach: 'Se fier uniquement à la moyenne arithmétique',
          structuredApproach: 'Observer médiane, p95 et écart-type / IQR',
        },
        {
          id: 'math-cmp-2',
          aspect: 'Conditions booléennes',
          naiveApproach: 'Négations imbriquées difficiles à vérifier',
          structuredApproach: 'Simplification par lois de De Morgan et tables de vérité',
        },
        {
          id: 'math-cmp-3',
          aspect: 'Calcul sur flottants',
          naiveApproach: 'Tester === 0.3 après additions décimales binaires',
          structuredApproach: 'Comparer avec tolérance epsilon ou calculer en centimes entiers',
        },
      ],
    },
    interactiveScenario: {
      title: 'Application concrète : moteur de recommandation de cours SkillUp',
      prompt:
        'Clique sur chaque nœud pour voir comment les 4 branches mathématiques collaborent pour recommander le bon sujet.',
      steps: [
        {
          id: 'math-sim-1',
          nodeId: 'math-node-logic',
          actionLabel: '1. Filtrer par prédicats logiques',
          inputState: 'Ensemble des 16 cours et prérequis',
          outputState: 'Sous-ensemble éligible (non encore validés)',
          explanation:
            'La logique ensembliste exclut immédiatement les chapitres déjà acquis et vérifie les prérequis.',
        },
        {
          id: 'math-sim-2',
          nodeId: 'math-node-alg',
          actionLabel: '2. Mesurer la proximité vectorielle',
          inputState: 'Vecteur profil étudiant · Vecteurs sujets',
          outputState: 'Similarités cosinus classées dans [0, 1]',
          explanation:
            'Le produit scalaire normalisé évalue la proximité thématique en temps linéaire.',
        },
        {
          id: 'math-sim-3',
          nodeId: 'math-node-prob',
          actionLabel: '3. Pondérer selon l’incertitude',
          inputState: 'Peu d’historique sur un nouvel axe',
          outputState: 'Mise à jour bayésienne évitant les conclusions hâtives',
          explanation:
            'Bayes combine le signal faible observé avec un a priori équilibré.',
        },
        {
          id: 'math-sim-4',
          nodeId: 'math-node-opt',
          actionLabel: '4. Ajuster les poids du classement',
          inputState: 'Clics et réussites aux quiz',
          outputState: 'Descente de gradient calibrant les pondérations',
          explanation:
            'L’optimisation ajuste progressivement le compromis entre pertinence et découverte.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'math-q-1',
        question: 'Selon les lois de De Morgan, à quoi équivaut !(A || B) ?',
        options: ['!A || !B', 'A && B', '!A && !B', 'A || !B'],
        correctIndex: 2,
        explanation:
          'La négation d’un OU devient un ET des négations : ni A, ni B.',
      },
      {
        id: 'math-q-2',
        question: 'Quelle condition est requise pour multiplier une matrice A (3×4) par B ?',
        options: [
          'B doit avoir 4 lignes',
          'B doit avoir 3 lignes',
          'B doit être carrée 3×3',
          'Aucune contrainte sur les dimensions',
        ],
        correctIndex: 0,
        explanation:
          'Le nombre de colonnes de A (4) doit égaler le nombre de lignes de B (4).',
      },
      {
        id: 'math-q-3',
        question: 'Pourquoi surveiller le 95e percentile (p95) plutôt que la seule moyenne des temps de réponse ?',
        options: [
          'La moyenne est toujours nulle',
          'Le p95 révèle l’expérience réelle des requêtes lentes masquées par la moyenne',
          'Le p95 ignore les unités de temps',
          'La moyenne ne peut pas être calculée sur des entiers',
        ],
        correctIndex: 1,
        explanation:
          'Une poignée de lenteurs extrêmes peut affecter 5% des utilisateurs sans beaucoup bouger la médiane ou la moyenne.',
      },
      {
        id: 'math-q-4',
        question: 'Que vaut la similarité cosinus entre deux vecteurs orthogonaux (angle 90°) ?',
        options: ['1', '-1', '0.5', '0'],
        correctIndex: 3,
        explanation:
          'Le produit scalaire de deux vecteurs perpendiculaires est nul, donc cos(90°) = 0.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Mathématiques appliquées',
      goldenRule:
        'Vérifie les dimensions en algèbre, les invariants en logique, le prior en probabilités et la convexité en optimisation.',
      items: [
        { id: 'math-m-1', label: 'De Morgan', value: '!(A && B) = !A || !B  ·  !(A || B) = !A && !B' },
        { id: 'math-m-2', label: 'Produit scalaire', value: 'u · v = ||u|| · ||v|| · cos(θ)' },
        { id: 'math-m-3', label: 'Bayes', value: 'P(A|B) = P(B|A) · P(A) / P(B)' },
        { id: 'math-m-4', label: 'Stats robustes', value: 'Médiane + p95 plutôt que moyenne isolée' },
      ],
      checklist: [
        'Mes conditions booléennes complexes sont-elles simplifiées sans ambiguïté ?',
        'Les dimensions de vecteurs/matrices sont-elles vérifiées avant produit ?',
        'Ai-je contrôlé la fréquence de base avant d’interpréter un pourcentage ?',
        'Les comparaisons sur nombres flottants tiennent-elles compte de la précision ?',
      ],
    },
  },

  algorithms: {
    chapters: [
      {
        id: 'algo-ch-1',
        order: 1,
        title: 'Structures de données essentielles et compromis d’accès',
        duration: '25 min',
        definition:
          "Chaque structure de données optimise certaines opérations (lecture indexée, insertion, recherche, ordre) au détriment d'autres.",
        explanation:
          "Un tableau offre un accès O(1) par indice mais une insertion au milieu en O(n). Une table de hachage (Map/Set) apporte un test d'appartenance O(1) en moyenne, idéal pour dédoublonner sans boucle imbriquée O(n²). Piles (LIFO) et files (FIFO) orchestrent respectivement récursion/historique et parcours en largeur.",
        exampleTitle: 'Dédoublonner en O(n) avec Set au lieu de O(n²)',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `// O(n) en temps et O(n) en mémoire grâce au Set
export function uniqueCaseInsensitive(items) {
  const seen = new Set()
  const result = []
  for (const item of items) {
    const key = item.trim().toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      result[result.length] = item.trim()
    }
  }
  return result
}`,
        keyPoints: [
          'Remplacer les recherches .includes() dans une boucle par un Set passe de O(n²) à O(n).',
          'Pile (Stack) = LIFO ; File (Queue) = FIFO ; Tas (Heap) = min/max en O(log n).',
          'Toujours choisir la structure selon les opérations les plus fréquentes.',
        ],
      },
      {
        id: 'algo-ch-2',
        order: 2,
        title: 'Diviser pour régner : tris O(n log n) et recherche dichotomique',
        duration: '25 min',
        definition:
          'Le paradigme Diviser pour régner découpe un problème en sous-problèmes indépendants plus petits, les résout puis fusionne les résultats.',
        explanation:
          "MergeSort garantit O(n log n) dans le pire cas et reste stable, au prix de O(n) de mémoire auxiliaire. QuickSort est très rapide en pratique grâce au cache CPU mais demande un bon choix de pivot pour éviter O(n²). Sur tableau déjà trié, la dichotomie trouve une cible ou une borne en O(log n).",
        exampleTitle: 'Recherche dichotomique itérative (sans débordement d’indice)',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `export function binarySearch(sortedNums, target) {
  let left = 0
  let right = sortedNums.length - 1
  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2)
    if (sortedNums[mid] === target) return mid
    if (sortedNums[mid] < target) left = mid + 1
    else right = mid - 1
  }
  return -1
}`,
        keyPoints: [
          'left + Math.floor((right - left) / 2) évite tout overflow d’entiers.',
          'Vérifier les bornes left <= right et la progression stricte pour garantir la terminaison.',
          'Un tri stable préserve l’ordre relatif des clés égales.',
        ],
      },
      {
        id: 'algo-ch-3',
        order: 3,
        title: 'Graphes : BFS, DFS et plus court chemin',
        duration: '25 min',
        definition:
          'Un graphe modélise des entités (sommets) reliées par des relations (arêtes), explorées en largeur (BFS) ou en profondeur (DFS).',
        explanation:
          "BFS (avec une file) explore couche par couche et trouve le plus court chemin en nombre d'arêtes sur un graphe non pondéré. DFS (pile ou récursion) explore une branche jusqu'au bout : parfait pour détecter les cycles ou calculer un tri topologique des dépendances. Pour des poids positifs, Dijkstra généralise BFS avec une file de priorité.",
        exampleTitle: 'Quand choisir BFS, DFS ou Dijkstra ?',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `- Plus court chemin sans poids (degrés de séparation) → BFS
- Détection de cycle, composantes connexes, ordre de compilation → DFS / Topologique
- Plus court chemin avec distances positives (GPS, réseau) → Dijkstra O((V+E) log V)`,
        keyPoints: [
          'Toujours maintenir un ensemble visited pour éviter les boucles infinies sur cycles.',
          'Représenter les graphes creux par listes d’adjacence (O(V + E)).',
          'Dijkstra échoue si des arêtes ont un poids négatif (utiliser Bellman-Ford).',
        ],
      },
      {
        id: 'algo-ch-4',
        order: 4,
        title: 'Programmation dynamique et glouton',
        duration: '25 min',
        definition:
          'La programmation dynamique mémorise les solutions de sous-problèmes chevauchants pour éviter de les recalculer exponentiellement.',
        explanation:
          "Contrairement à Diviser pour régner (sous-problèmes disjoints), la programmation dynamique traite les sous-problèmes qui se répètent, soit par mémoïsation descendante (top-down), soit par table itérative ascendante (bottom-up). Les algorithmes gloutons prennent le meilleur choix local mais ne sont optimaux que si la propriété de choix glouton est prouvée.",
        exampleTitle: 'Transition itérative en O(n) temps et O(1) espace (Fibonacci)',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `export function fibonacci(n) {
  if (n <= 1) return n
  let prev = 0
  let curr = 1
  for (let i = 2; i <= n; i += 1) {
    const next = prev + curr
    prev = curr
    curr = next
  }
  return curr
}`,
        keyPoints: [
          'Identifier d’abord l’état DP, la relation de récurrence et les cas de base.',
          'Tester toujours un contre-exemple avant de supposer qu’un glouton est optimal.',
          'La fenêtre glissante et deux pointeurs résolvent de nombreux problèmes de séquences en O(n).',
        ],
      },
    ],
    flowDiagram: {
      title: 'Arbre de décision algorithmique face à un problème',
      subtitle: 'Choisir la bonne structure et la bonne stratégie avant de coder',
      mode: 'comparison',
      steps: [
        {
          id: 'algo-flow-1',
          stepLabel: 'Étape 1',
          title: 'Contraintes & Taille n',
          detail: 'Estimer n max : n <= 10^5 impose O(n) ou O(n log n), pas O(n²).',
          metricTag: 'Budget temps',
        },
        {
          id: 'algo-flow-2',
          stepLabel: 'Étape 2',
          title: 'Conteneur adapté',
          detail: 'Set/Map pour lookups O(1), Heap pour min/max, Liste d’adjacence pour graphes.',
          metricTag: 'Structure clé',
        },
        {
          id: 'algo-flow-3',
          stepLabel: 'Étape 3',
          title: 'Stratégie de parcours',
          detail: 'Deux pointeurs, dichotomie, BFS/DFS ou relation de récurrence DP.',
          metricTag: 'Patron algo',
        },
        {
          id: 'algo-flow-4',
          stepLabel: 'Étape 4',
          title: 'Preuve & Cas limites',
          detail: 'Vérifier invariant, terminaison, graphe vide, doublons et cycles.',
          metricTag: 'Robustesse',
        },
      ],
      comparisons: [
        {
          id: 'algo-cmp-1',
          aspect: 'Détection de doublons',
          naiveApproach: 'Double boucle comparant chaque paire : O(n²)',
          structuredApproach: 'Passage unique avec Set : O(n) temps, O(n) espace',
        },
        {
          id: 'algo-cmp-2',
          aspect: 'Sous-problèmes répétés',
          naiveApproach: 'Récursion brute recalculant les mêmes états en O(2^n)',
          structuredApproach: 'Mémoïsation ou table DP réduisant à O(n) ou O(n·W)',
        },
        {
          id: 'algo-cmp-3',
          aspect: 'Plus court chemin',
          naiveApproach: 'DFS complet sans file ni pondération',
          structuredApproach: 'BFS (non pondéré) ou Dijkstra + file de priorité (pondéré >= 0)',
        },
      ],
    },
    interactiveScenario: {
      title: 'Résolution pas-à-pas : ordonnancer des chapitres avec prérequis',
      prompt:
        'Clique sur les 4 nœuds pour voir comment structures, tri, graphes et DP résolvent des problèmes réels.',
      steps: [
        {
          id: 'algo-sim-1',
          nodeId: 'algo-node-struct',
          actionLabel: '1. Indexer en Map + Liste d’adjacence',
          inputState: 'Liste de cours avec dépendances [A→B, A→C, B→D]',
          outputState: 'Map(sommet -> voisins[]) + degrés entrants en O(V+E)',
          explanation:
            'La table de hachage donne un accès O(1) aux voisins de chaque chapitre.',
        },
        {
          id: 'algo-sim-2',
          nodeId: 'algo-node-sort',
          actionLabel: '2. Trier et rechercher les prérequis',
          inputState: 'Catalogue de 10 000 sujets',
          outputState: 'Recherche O(log n) sur titres triés ou O(1) sur Map',
          explanation:
            'Ordonner en amont permet des recherches quasi instantanées même à grande échelle.',
        },
        {
          id: 'algo-sim-3',
          nodeId: 'algo-node-graph',
          actionLabel: '3. Parcourir en tri topologique',
          inputState: 'Sommets sans prérequis restant (degré 0)',
          outputState: 'Ordre valide [A, B, C, D] ou détection de cycle',
          explanation:
            'L’algorithme de Kahn (BFS sur degrés entrants) valide l’ordre d’étude et détecte tout blocage circulaire.',
        },
        {
          id: 'algo-sim-4',
          nodeId: 'algo-node-dp',
          actionLabel: '4. Calculer le chemin de durée minimale',
          inputState: 'Durées de chaque chapitre dans le DAG',
          outputState: 'DP sur l’ordre topologique → chemin critique exact en O(V+E)',
          explanation:
            'En traitant les sommets dans l’ordre topologique, chaque durée cumulée n’est calculée qu’une seule fois.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'algo-q-1',
        question: 'Quel algorithme trouve le plus court chemin en nombre d’arêtes sur un graphe non pondéré ?',
        options: ['BFS (parcours en largeur)', 'DFS (parcours en profondeur)', 'Tri rapide', 'Table de hachage'],
        correctIndex: 0,
        explanation:
          'BFS visite tous les sommets à distance k avant ceux à distance k+1, garantissant le plus court chemin.',
      },
      {
        id: 'algo-q-2',
        question: 'Quelle structure garantit une insertion et un retrait du minimum en O(log n) ?',
        options: ['Liste simplement chaînée', 'Tas binaire (Binary Heap)', 'Tableau non trié', 'Pile LIFO'],
        correctIndex: 1,
        explanation:
          'Le tas binaire maintient le minimum à la racine et restaure sa propriété en hauteur O(log n).',
      },
      {
        id: 'algo-q-3',
        question: 'Quand utilise-t-on la programmation dynamique plutôt que Diviser pour régner seul ?',
        options: [
          'Quand le tableau est déjà trié',
          'Quand il n’y a aucun cas de base',
          'Quand les sous-problèmes se chevauchent et seraient recalculés plusieurs fois',
          'Uniquement pour les graphes complets',
        ],
        correctIndex: 2,
        explanation:
          'La mémoïsation / tabulation réutilise les résultats des sous-problèmes déjà résolus.',
      },
      {
        id: 'algo-q-4',
        question: 'Dans Dijkstra, quelle condition sur les poids des arêtes est indispensable ?',
        options: [
          'Tous les poids doivent être égaux à 1',
          'Les poids doivent être strictement supérieurs à 10',
          'Le graphe doit être un arbre',
          'Les poids des arêtes doivent être positifs ou nuls (>= 0)',
        ],
        correctIndex: 3,
        explanation:
          'Une arête négative peut rendre faux le postulat glouton selon lequel le sommet extrait a déjà sa distance finale.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Algorithmique',
      goldenRule:
        'Choisis la structure qui rend ton opération critique O(1) ou O(log n), puis prouve invariant et terminaison.',
      items: [
        { id: 'algo-m-1', label: 'Map / Set', value: 'Dédoublonnage et lookup en O(1) moyen' },
        { id: 'algo-m-2', label: 'Dichotomie / MergeSort', value: 'O(log n) recherche · O(n log n) tri garanti' },
        { id: 'algo-m-3', label: 'BFS vs DFS', value: 'BFS = plus court non pondéré · DFS = cycles / topo' },
        { id: 'algo-m-4', label: 'DP', value: 'État + récurrence + cas de base sur sous-problèmes communs' },
      ],
      checklist: [
        'Ma solution passe-t-elle sous le seuil de complexité pour la taille n maximale ?',
        'Ai-je éliminé les O(n²) cachés (includes/indexOf dans une boucle) ?',
        'Le parcours de graphe gère-t-il les sommets déjà visités et les cycles ?',
        'Les bornes vides (0 ou 1 élément) sont-elles testées ?',
      ],
    },
  },

  python: {
    chapters: [
      {
        id: 'py-ch-1',
        order: 1,
        title: 'Structures pythoniques, compréhensions et idiomes',
        duration: '20 min',
        definition:
          'Python privilégie la lisibilité (PEP 8), l’itération directe et des conteneurs natifs puissants (list, dict, set, tuple).',
        explanation:
          "Les compréhensions de listes et dictionnaires remplacent avantageusement les boucles verbeuses, tandis que enumerate() et zip() évitent la gestion manuelle d'indices. Attention au piège classique de la valeur d'argument mutable par défaut (def f(items=[])) : toujours utiliser None.",
        exampleTitle: 'Compréhension, comptage et argument par défaut sûr',
        exampleType: 'code',
        exampleLanguage: 'python',
        exampleContent: `def add_topic(topic: str, topics: list[str] | None = None) -> list[str]:
    clean = [t.strip() for t in (topics or []) if t.strip()]
    if topic.strip() and topic.strip() not in clean:
        return [*clean, topic.strip()]
    return clean`,
        keyPoints: [
          'Jamais de list ou dict mutable en valeur par défaut de fonction.',
          'Utiliser set pour tester l’appartenance in en O(1).',
          'Préférer enumerate(seq) et zip(a, b) à range(len(seq)).',
        ],
      },
      {
        id: 'py-ch-2',
        order: 2,
        title: 'Itérateurs, générateurs et gestionnaires de contexte',
        duration: '20 min',
        definition:
          "Un générateur (yield) produit les valeurs à la demande en O(1) de mémoire au lieu de matérialiser toute une liste en RAM.",
        explanation:
          "Le protocole d'itération (__iter__, __next__) permet de traiter des fichiers de plusieurs gigaoctets ligne par ligne. De même, l'instruction with (gestionnaire de contexte) garantit la fermeture d'un fichier ou d'une connexion même en cas d'exception.",
        exampleTitle: 'Lecture paresseuse d’un gros journal avec with et yield',
        exampleType: 'code',
        exampleLanguage: 'python',
        exampleContent: `def iter_error_lines(path: str):
    with open(path, encoding="utf-8") as handle:
        for line in handle:
            if "ERROR" in line:
                yield line.strip()`,
        keyPoints: [
          'yield transforme une fonction en générateur paresseux.',
          'Toujours ouvrir fichiers et verrous avec with.',
          'Un générateur ne se parcourt qu’une seule fois.',
        ],
      },
      {
        id: 'py-ch-3',
        order: 3,
        title: 'Typage progressif, dataclasses et environnements virtuels',
        duration: '20 min',
        definition:
          'Les annotations de types (PEP 484), dataclasses et environnements isolés (venv) fiabilisent les projets Python au-delà du script.',
        explanation:
          "Isoler les dépendances dans un venv par projet évite les conflits de versions entre bibliothèques. Côté code, @dataclass réduit le code répétitif des modèles de données et les type hints permettent à mypy/pyright et aux IDE de détecter les erreurs avant exécution.",
        exampleTitle: 'Modèle de cours clair avec dataclass figée',
        exampleType: 'code',
        exampleLanguage: 'python',
        exampleContent: `from dataclasses import dataclass

@dataclass(frozen=True)
class SubjectSummary:
    slug: str
    title: str
    chapters_count: int = 4`,
        keyPoints: [
          'Un environnement virtuel (python -m venv .venv) par projet + versions figées.',
          'frozen=True rend une dataclass immuable et hashable.',
          'Utiliser pathlib.Path plutôt que la concaténation manuelle de chemins.',
        ],
      },
      {
        id: 'py-ch-4',
        order: 4,
        title: 'Tests pytest, performance et écosystème Data / API',
        duration: '20 min',
        definition:
          "Python excelle comme langage d'orchestration (FastAPI, pytest, NumPy/pandas) dès que les calculs intensifs délèguent au C/Rust.",
        explanation:
          "Le GIL (Global Interpreter Lock) limite le parallélisme CPU des threads Python purs, mais n'entrave ni les entrées/sorties asynchrones (asyncio) ni les bibliothèques vectorisées (NumPy). Tester avec pytest et des fixtures claires sécurise les refactorings.",
        exampleTitle: 'Vectorisation vs boucle Python pure',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `- Boucle Python sur 10 millions de flottants : ~800 ms.
- Opération vectorisée NumPy (tableau contigu C) : ~12 ms.
- I/O réseau concurrentes : asyncio / httpx au lieu de threads bloquants.`,
        keyPoints: [
          'Utiliser asyncio pour les I/O concurrentes, multiprocessing/C pour le CPU.',
          'pytest encourage des tests courts fondés sur assert et fixtures.',
          'Éviter except Exception nu : capturer les exceptions précises.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Flux d’industrialisation d’un script vers un module Python propre',
      subtitle: 'De la syntaxe concise jusqu’aux générateurs, venv et tests pytest',
      mode: 'flow',
      steps: [
        {
          id: 'py-flow-1',
          stepLabel: 'Étape 1',
          title: 'Idiomes & Types',
          detail: 'Compréhensions lisibles, pathlib, dataclasses et annotations de types.',
          metricTag: 'PEP 8 · Typing',
        },
        {
          id: 'py-flow-2',
          stepLabel: 'Étape 2',
          title: 'Flux paresseux',
          detail: 'Générateurs yield et blocs with pour maîtriser mémoire et ressources.',
          metricTag: 'O(1) RAM',
        },
        {
          id: 'py-flow-3',
          stepLabel: 'Étape 3',
          title: 'Packaging & venv',
          detail: 'Environnement virtuel isolé, pyproject.toml et tests pytest.',
          metricTag: 'Reproductible',
        },
        {
          id: 'py-flow-4',
          stepLabel: 'Étape 4',
          title: 'Exécution ciblée',
          detail: 'asyncio pour le réseau, vectorisation NumPy/C pour le calcul lourd.',
          metricTag: 'Data & API',
        },
      ],
      comparisons: [
        {
          id: 'py-cmp-1',
          aspect: 'Valeur par défaut',
          naiveApproach: 'def add(x, arr=[]): muté entre tous les appels',
          structuredApproach: 'def add(x, arr=None): initialisation neuve à chaque appel',
        },
        {
          id: 'py-cmp-2',
          aspect: 'Lecture gros fichiers',
          naiveApproach: 'f = open(...); lines = f.readlines() chargeant tout en RAM',
          structuredApproach: 'with open(...) as f: for line in f: yield ...',
        },
        {
          id: 'py-cmp-3',
          aspect: 'Dépendances',
          naiveApproach: 'pip install global cassant les autres projets de la machine',
          structuredApproach: 'Environnement virtuel dédié (.venv) + fichier verrouillé',
        },
      ],
    },
    interactiveScenario: {
      title: 'Inspecteur Python : pipeline de traitement de logs pédagogiques',
      prompt:
        'Explore les 4 pôles pour transformer un script fragile en pipeline Python sobre et fiable.',
      steps: [
        {
          id: 'py-sim-1',
          nodeId: 'py-node-syntax',
          actionLabel: '1. Structurer avec dataclass',
          inputState: 'Dictionnaires non typés',
          outputState: '@dataclass(frozen=True) LogEvent typé et lisible',
          explanation:
            'Les dataclasses documentent les champs attendus et préviennent les fautes de frappe sur les clés.',
        },
        {
          id: 'py-sim-2',
          nodeId: 'py-node-iter',
          actionLabel: '2. Chaîner des générateurs',
          inputState: 'Fichier NDJSON de 2 Go',
          outputState: 'Flux yield filtré consommant < 5 Mo de RAM',
          explanation:
            'Chaque ligne est lue, parsée et agrégée à la volée sans jamais charger le fichier entier.',
        },
        {
          id: 'py-sim-3',
          nodeId: 'py-node-pkg',
          actionLabel: '3. Isoler dans .venv + pytest',
          inputState: 'Module parseur réutilisable',
          outputState: 'Dépendances épinglées + suite pytest verte',
          explanation:
            'Le projet s’installe à l’identique sur n’importe quelle machine et CI.',
        },
        {
          id: 'py-sim-4',
          nodeId: 'py-node-app',
          actionLabel: '4. Exporter vers API / Data',
          inputState: 'Métriques agrégées',
          outputState: 'DataFrame vectorisé ou endpoint FastAPI typé',
          explanation:
            'La séparation claire entre logique et adaptateur facilite l’usage web ou analytique.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'py-q-1',
        question: 'Pourquoi faut-il éviter `def f(items=[]):` en Python ?',
        options: [
          'La liste par défaut est créée une seule fois à la définition et partagée entre tous les appels',
          'Python lève toujours une SyntaxError',
          'Cela transforme la liste en tuple immuable',
          'Cela ralentit l’import du module de 10x',
        ],
        correctIndex: 0,
        explanation:
          'Les valeurs par défaut sont évaluées à la définition de la fonction : toute mutation persiste d’un appel à l’autre.',
      },
      {
        id: 'py-q-2',
        question: 'Quel avantage apporte `yield` par rapport à `return [ ... ]` sur 1 million d’éléments ?',
        options: [
          'Il trie automatiquement les éléments',
          'Il génère les éléments un par un sans allouer toute la liste en mémoire',
          'Il exécute le code sur GPU',
          'Il rend le résultat modifiable par index',
        ],
        correctIndex: 1,
        explanation:
          'Un générateur produit chaque valeur à la demande avec une empreinte mémoire constante.',
      },
      {
        id: 'py-q-3',
        question: 'Que garantit le mot-clé `with open(...) as f:` ?',
        options: [
          'Le fichier est chiffré automatiquement',
          'Le fichier est converti en JSON',
          'Le fichier est fermé proprement en sortie de bloc, même si une exception survient',
          'Le fichier devient accessible en écriture à tous',
        ],
        correctIndex: 2,
        explanation:
          'Le gestionnaire de contexte appelle __exit__ systématiquement pour libérer le descripteur de fichier.',
      },
      {
        id: 'py-q-4',
        question: 'Quel outil est recommandé en standard pour isoler les paquets d’un projet Python ?',
        options: ['Un environnement virtuel (venv)', 'Modifier /usr/bin directement', 'Copier site-packages dans git', 'Désactiver pip'],
        correctIndex: 0,
        explanation:
          'Un venv isole l’interpréteur et les dépendances propres à chaque projet.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Python',
      goldenRule:
        'Code lisible et typé, ressources sous with, flux sous yield, dépendances isolées en venv.',
      items: [
        { id: 'py-m-1', label: 'Piège classique', value: 'def fn(items=None): puis items = items or []' },
        { id: 'py-m-2', label: 'Sobriété RAM', value: 'Générateurs (yield) + expressions génératrices' },
        { id: 'py-m-3', label: 'Modèles sûrs', value: '@dataclass(frozen=True) + type hints' },
        { id: 'py-m-4', label: 'Ressources', value: 'with open(...) / pathlib.Path / pytest' },
      ],
      checklist: [
        'Aucune fonction n’a de valeur par défaut mutable (list, dict, set) ?',
        'Les fichiers et connexions utilisent-ils tous un bloc with ?',
        'Les fonctions publiques portent-elles des annotations de types claires ?',
        'Le projet utilise-t-il un environnement virtuel isolé avec tests pytest ?',
      ],
    },
  },

  react: {
    chapters: [
      {
        id: 'react-ch-1',
        order: 1,
        title: 'JSX, composants fonctionnels et composition par props',
        duration: '20 min',
        definition:
          "En React, l'interface est une fonction pure de l'état : UI = f(state), structurée par composition de composants réutilisables.",
        explanation:
          "Les props circulent de haut en bas (parent → enfant) et restent en lecture seule. Utiliser children et des composants spécialisés évite l'explosion de props booléennes, tandis qu'une prop key stable (id unique, jamais l'index du tableau) permet à React de réconcilier efficacement les listes.",
        exampleTitle: 'Liste sûre avec clé stable et composition par children',
        exampleType: 'code',
        exampleLanguage: 'jsx',
        exampleContent: `function SubjectList({ subjects, onSelect }) {
  return (
    <ul className="list-unstyled d-flex flex-wrap gap-2">
      {subjects.map((subject) => (
        <li key={subject.slug}>
          <button type="button" onClick={() => onSelect(subject.slug)}>
            {subject.title}
          </button>
        </li>
      ))}
    </ul>
  )
}`,
        keyPoints: [
          'Toujours utiliser une key stable issue des données (id/slug), jamais l’index.',
          'Préférer la composition via props/children à l’héritage.',
          'Ne jamais muter les props reçues.',
        ],
      },
      {
        id: 'react-ch-2',
        order: 2,
        title: 'État local useState, immuabilité et données dérivées',
        duration: '25 min',
        definition:
          "useState déclenche un nouveau rendu lorsque la référence de l'état change ; toute valeur calculable depuis les props ou un état existant doit être dérivée au rendu.",
        explanation:
          "Dupliquer une donnée calculable dans un second useState crée des désynchronisations. De même, pour mettre à jour un tableau ou un objet en état, il faut créer une nouvelle référence (map, filter, spread) ou passer un updater fonctionnel setCount(prev => prev + 1) quand le nouvel état dépend du précédent.",
        exampleTitle: 'Dériver une liste filtrée au rendu sans état redondant',
        exampleType: 'code',
        exampleLanguage: 'jsx',
        exampleContent: `function CourseCatalog({ courses }) {
  const [search, setSearch] = useState('')
  // Dérivé directement : zéro useEffect ni second useState nécessaire
  const visibleCourses = courses.filter((c) =>
    c.title.toLowerCase().includes(search.trim().toLowerCase()),
  )
  return <input value={search} onChange={(e) => setSearch(e.target.value)} />
}`,
        keyPoints: [
          'Ne jamais utiliser push, splice, sort ou reverse directement sur un state.',
          'Si une valeur dépend des props ou d’un state, la calculer directement au rendu.',
          'Utiliser prev => ... dès qu’une mise à jour dépend de l’état précédent.',
        ],
      },
      {
        id: 'react-ch-3',
        order: 3,
        title: 'useEffect, dépendances exactes et nettoyage',
        duration: '25 min',
        definition:
          "useEffect sert uniquement à synchroniser le composant avec un système externe (requête fetch, timer, écouteur DOM, localStorage), pas à transformer des données locales.",
        explanation:
          "Le tableau de dépendances doit lister fidèlement toutes les valeurs réactives lues dans l'effet. Retourner une fonction de nettoyage (controller.abort(), clearInterval) empêche les conditions de course (race conditions) lorsque l'utilisateur change vite de page ou de filtre.",
        exampleTitle: 'Requête réseau propre avec AbortController dans useEffect',
        exampleType: 'code',
        exampleLanguage: 'jsx',
        exampleContent: `useEffect(() => {
  const controller = new AbortController()
  fetchSubjectBooks(subjectSlug, controller.signal)
    .then((items) => setBooks(items))
    .catch((err) => {
      if (!controller.signal.aborted) setError(err.message)
    })
  return () => controller.abort()
}, [subjectSlug])`,
        keyPoints: [
          'Chaque effet nécessitant une ressource externe doit retourner son cleanup.',
          'Ne jamais mentir sur le tableau de dépendances (règle react/exhaustive-deps).',
          'Ne pas appeler setState en cascade dans useEffect pour une simple dérivation.',
        ],
      },
      {
        id: 'react-ch-4',
        order: 4,
        title: 'React Router, URL comme source de vérité et hooks custom',
        duration: '20 min',
        definition:
          "Placer les filtres et le sujet actif dans l'URL (?sujet=...) rend les vues partageables, rafraîchissables (F5) et navigables via Précédent/Suivant.",
        explanation:
          "Coupler React Router (useSearchParams, useLocation, Link) avec des hooks personnalisés comme useLocalStorage permet de synchroniser navigation et persistance sans état global lourd. Le lazy loading (React.lazy + Suspense) allège le chargement initial.",
        exampleTitle: 'Lire et mettre à jour le paramètre ?sujet= via React Router',
        exampleType: 'code',
        exampleLanguage: 'jsx',
        exampleContent: `const [searchParams, setSearchParams] = useSearchParams()
const activeSubject = (searchParams.get('sujet') || '').trim()

function openSubject(nextSubject) {
  setSearchParams({ sujet: nextSubject })
}`,
        keyPoints: [
          'L’URL survit à F5 ; location.state doit rester un bonus avec repli.',
          'Un composant React ne doit jamais exporter de fonctions utilitaires non-composants (Fast Refresh).',
          'Respecter les règles des hooks : jamais dans un if ou une boucle.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Cycle de rendu unidirectionnel et effets externes en React',
      subtitle: 'Flux de données descendant, dérivation pure et synchronisation contrôlée',
      mode: 'flow',
      steps: [
        {
          id: 'react-flow-1',
          stepLabel: 'Étape 1',
          title: 'Props & URL',
          detail: 'Entrées en lecture seule issues du parent et de React Router.',
          metricTag: 'Flux descendant',
        },
        {
          id: 'react-flow-2',
          stepLabel: 'Étape 2',
          title: 'État & Dérivation',
          detail: 'État minimal via useState + valeurs filtrées calculées au rendu.',
          metricTag: 'Immuable',
        },
        {
          id: 'react-flow-3',
          stepLabel: 'Étape 3',
          title: 'Réconciliation JSX',
          detail: 'Diff du Virtual DOM guidé par des props key stables et uniques.',
          metricTag: 'key={item.id}',
        },
        {
          id: 'react-flow-4',
          stepLabel: 'Étape 4',
          title: 'Effets & Cleanup',
          detail: 'useEffect synchronise API/timers puis annule proprement au démontage.',
          metricTag: 'AbortController',
        },
      ],
      comparisons: [
        {
          id: 'react-cmp-1',
          aspect: 'Valeurs dérivées',
          naiveApproach: 'Dupliquer filteredItems dans un state + useEffect de synchro',
          structuredApproach: 'Calculer const filteredItems = items.filter(...) au rendu',
        },
        {
          id: 'react-cmp-2',
          aspect: 'Clés de listes',
          naiveApproach: 'Utiliser la position numérique comme key, provoquant des bugs lors d’un tri/ajout',
          structuredApproach: 'key={item.id} ou key={item.slug} stable et unique',
        },
        {
          id: 'react-cmp-3',
          aspect: 'Appels API',
          naiveApproach: 'fetch() sans annulation écrasant une nouvelle recherche',
          structuredApproach: 'useEffect avec AbortController et cleanup return',
        },
      ],
    },
    interactiveScenario: {
      title: 'Cycle de vie d’une page de cours React pilotée par l’URL',
      prompt:
        'Clique sur les 4 pôles pour voir comment React orchestre JSX, état, effets et routage SPA.',
      steps: [
        {
          id: 'react-sim-1',
          nodeId: 'react-node-jsx',
          actionLabel: '1. Composer l’arbre JSX',
          inputState: 'Profile de cours + chapitres',
          outputState: 'Sous-composants modulaires rendus avec keys stables',
          explanation:
            'Chaque bloc pédagogique (chapitres, schéma, quiz, mémo) reçoit uniquement les props dont il a besoin.',
        },
        {
          id: 'react-sim-2',
          nodeId: 'react-node-state',
          actionLabel: '2. Mettre à jour l’état immuablement',
          inputState: 'Clic sur « Marquer le chapitre comme lu »',
          outputState: 'Nouveau tableau completedIds = [...prev, chapterId]',
          explanation:
            'Une nouvelle référence déclenche le rendu sans jamais muter l’état précédent.',
        },
        {
          id: 'react-sim-3',
          nodeId: 'react-node-effect',
          actionLabel: '3. Synchroniser les ouvrages associés',
          inputState: 'Changement de sujet → nouvel id dans deps',
          outputState: 'Ancien fetch annulé via AbortController, nouveau lancé',
          explanation:
            'La fonction de nettoyage garantit qu’une réponse lente précédente ne vient pas polluer la vue actuelle.',
        },
        {
          id: 'react-sim-4',
          nodeId: 'react-node-router',
          actionLabel: '4. Naviguer entre sujets liés',
          inputState: 'Clic sur un sujet connexe « JavaScript »',
          outputState: 'URL ?sujet=JavaScript mise à jour, bouton Retour fonctionnel',
          explanation:
            'Le routage par query param conserve l’historique navigateur et survit au rafraîchissement F5.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'react-q-1',
        question: 'Pourquoi faut-il éviter d’utiliser l’indice du tableau comme `key` dans un `.map()` sur une liste dynamique ?',
        options: [
          'Parce que React refuse les nombres comme key',
          'Parce qu’en cas d’ajout, suppression ou tri, React associe mal l’état DOM aux éléments déplacés',
          'Parce que cela bloque le routage React Router',
          'Parce que index vaut toujours undefined',
        ],
        correctIndex: 1,
        explanation:
          'Si l’ordre change, les indices glissent et React réutilise le mauvais nœud DOM ou état local.',
      },
      {
        id: 'react-q-2',
        question: 'Quelle est la bonne approche pour afficher un compteur de tâches filtrées ?',
        options: [
          'Créer un useState séparé synchronisé avec useEffect',
          'Modifier directement le tableau reçu en props',
          'Calculer directement le compteur au rendu depuis le tableau de tâches existant',
          'Stocker le compteur dans window',
        ],
        correctIndex: 2,
        explanation:
          'Dériver au rendu évite un rendu supplémentaire inutile et toute désynchronisation d’état.',
      },
      {
        id: 'react-q-3',
        question: 'Quand la fonction retournée par `useEffect` (cleanup) est-elle exécutée ?',
        options: [
          'Avant la ré-exécution suivante de l’effet et lors du démontage du composant',
          'Uniquement lorsque l’utilisateur ferme le navigateur',
          'Uniquement en mode production',
          'Avant le tout premier montage du composant',
        ],
        correctIndex: 0,
        explanation:
          'Le nettoyage s’exécute avant chaque nouvel effet (si les dépendances changent) et au démontage.',
      },
      {
        id: 'react-q-4',
        question: 'Que se passe-t-il si on modifie un tableau d’état sur place avant d’appeler `setItems(items)` ?',
        options: [
          'React re-rend deux fois par sécurité',
          'L’état est réinitialisé à []',
          'La référence du tableau reste identique : React peut ignorer la mise à jour et casser la pureté',
          'React convertit le tableau en Map',
        ],
        correctIndex: 2,
        explanation:
          'React compare les références avec Object.is : muter sur place garde la même référence.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · React',
      goldenRule:
        'État minimal, zéro mutation, dérivation au rendu et nettoyage systématique des effets externes.',
      items: [
        { id: 'react-m-1', label: 'Immuabilité', value: 'setArr(prev => [...prev, item]) · filter · map' },
        { id: 'react-m-2', label: 'Clés', value: 'key={item.id} stable (jamais index)' },
        { id: 'react-m-3', label: 'useEffect', value: 'Dépendances exactes + cleanup AbortController/clear' },
        { id: 'react-m-4', label: 'URL state', value: 'useSearchParams + Link pour survivre à F5' },
      ],
      checklist: [
        'Ai-je éliminé tout useState/useEffect redondant pour une donnée calculable ?',
        'Chaque .map() utilise-t-il une key unique et stable ?',
        'Tous mes effets réseau ou timers ont-ils une fonction de nettoyage ?',
        'Le fichier .jsx exporte-t-il uniquement des composants React ?',
      ],
    },
  },

  'operating-systems': {
    chapters: [
      {
        id: 'os-ch-1',
        order: 1,
        title: 'Processus, threads et ordonnancement CPU',
        duration: '25 min',
        definition:
          "Un processus est une instance de programme isolée avec son propre espace d'adressage, tandis que ses threads partagent cette mémoire tout en ayant chacun leur pile.",
        explanation:
          "L'ordonnanceur (scheduler) du noyau partage les cœurs CPU entre les tâches prêtes via des changements de contexte (context switch) régis par des algorithmes comme Round-Robin ou CFS (Completely Fair Scheduler). Les appels système (syscalls) assurent le passage contrôlé du mode utilisateur au mode noyau.",
        exampleTitle: 'Comparer le coût d’isolation : Processus vs Thread',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Processus (fork/exec) :
- Espace mémoire virtuel isolé → un crash ne corrompt pas les autres.
- Communication explicite via IPC (pipes, sockets, mémoire partagée).
Thread (pthread / worker) :
- Partage le tas (heap) et les descripteurs → création rapide, mais risque de data race.`,
        keyPoints: [
          'Mode utilisateur vs mode noyau protège le matériel contre les programmes buggés.',
          'Deux threads partagent code et tas, mais ont chacun pile et registres.',
          'Trop de changements de contexte dégradent le débit utile.',
        ],
      },
      {
        id: 'os-ch-2',
        order: 2,
        title: 'Mémoire virtuelle, pagination et page faults',
        duration: '25 min',
        definition:
          'La mémoire virtuelle donne à chaque processus l’illusion d’un espace mémoire privé et continu, traduit en adresses physiques par la MMU.',
        explanation:
          "La mémoire est découpée en pages (souvent 4 Ko). La table des pages et son cache matériel (TLB) convertissent les adresses virtuelles en cadres physiques. Si une page est absente de la RAM, la MMU déclenche un défaut de page (page fault) que le noyau résout depuis le disque ou le swap.",
        exampleTitle: 'Traduction d’adresse virtuelle via TLB et table des pages',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Adresse virtuelle [ Numéro de page | Offset 12 bits ]
1. Consultation du TLB (cache matériel rapide).
2. En cas de TLB miss → lecture de la table des pages en RAM.
3. Si bit présent = 0 → interruption Page Fault gérée par le noyau.
4. Si accès hors droits → signal SIGSEGV (Segmentation Fault).`,
        keyPoints: [
          'La pagination isole les processus : un processus ne peut lire la RAM d’un autre.',
          'Le thrashing survient quand le système passe plus de temps à swapper qu’à calculer.',
          'Le TLB rend la traduction virtuelle quasi instantanée en localité spatiale.',
        ],
      },
      {
        id: 'os-ch-3',
        order: 3,
        title: 'Système de fichiers, permissions POSIX et descripteurs',
        duration: '20 min',
        definition:
          'Sous Unix/Linux, presque tout est fichier (fichiers réguliers, répertoires, pipes, sockets), identifié par un inode et des permissions rwx.',
        explanation:
          "Le nom du fichier vit dans le répertoire ; les métadonnées (taille, propriétaire, permissions, pointeurs vers les blocs disque) vivent dans l'inode. L'OS maintient un Page Cache en RAM pour accélérer les lectures/écritures disque avant leur synchronisation.",
        exampleTitle: 'Décoder les droits POSIX chmod 750 et redirections shell',
        exampleType: 'code',
        exampleLanguage: 'bash',
        exampleContent: `chmod 750 deploy.sh
# 7 (rwx) propriétaire · 5 (r-x) groupe · 0 (---) autres
ls -la | grep ".jsx" > resultats.txt 2>&1`,
        keyPoints: [
          'Octal : r=4, w=2, x=1 (ex. 644 = rw-r--r--, 755 = rwxr-xr-x).',
          'Les tubes (pipes |) relient stdout d’un processus à stdin du suivant.',
          'Un lien symbolique pointe vers un chemin ; un hard link partage l’inode.',
        ],
      },
      {
        id: 'os-ch-4',
        order: 4,
        title: 'Concurrence, synchronisation et interblocage (Deadlock)',
        duration: '20 min',
        definition:
          "Lorsque plusieurs threads accèdent à une ressource partagée avec au moins une écriture, des mutex ou sémaphores sont requis pour éviter les race conditions.",
        explanation:
          "Un verrou mal ordonné peut provoquer un interblocage (deadlock) si quatre conditions (Coffman) sont réunies : exclusion mutuelle, détention et attente, non-préemption, attente circulaire. Briser l'attente circulaire en acquérant toujours les verrous dans un ordre global fixe élimine le deadlock.",
        exampleTitle: 'Éviter l’interblocage par ordre d’acquisition fixe',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Risque de deadlock :
Thread 1 verrouille A puis attend B ; Thread 2 verrouille B puis attend A.
Solution fiable :
Toujours verrouiller les ressources par ordre croissant d'identifiant (min(id) puis max(id)).`,
        keyPoints: [
          'Race condition : le résultat dépend de l’entrelacement aléatoire des threads.',
          'Garder les sections critiques les plus courtes possible.',
          'Ordonner globalement les verrous supprime les cycles d’attente.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Couches d’exécution entre programme utilisateur et matériel',
      subtitle: 'Comment le noyau orchestre CPU, mémoire virtuelle, fichiers et verrous',
      mode: 'architecture',
      steps: [
        {
          id: 'os-flow-1',
          stepLabel: 'Ressource 1',
          title: 'Ordonnanceur CPU',
          detail: 'Découpe le temps processeur entre processus/threads et gère les syscalls.',
          metricTag: 'User ↔ Kernel',
        },
        {
          id: 'os-flow-2',
          stepLabel: 'Ressource 2',
          title: 'MMU & Pagination',
          detail: 'Traduit les adresses virtuelles, isole les processus et gère le cache TLB.',
          metricTag: 'Pages 4 Ko',
        },
        {
          id: 'os-flow-3',
          stepLabel: 'Ressource 3',
          title: 'VFS & Page Cache',
          detail: 'Unifie disques, pipes et sockets via inodes et tampons mémoire.',
          metricTag: 'Inodes · I/O',
        },
        {
          id: 'os-flow-4',
          stepLabel: 'Ressource 4',
          title: 'Synchronisation',
          detail: 'Mutex, sémaphores et ordonnancement strict évitant races et deadlocks.',
          metricTag: 'Sûreté concurrente',
        },
      ],
      comparisons: [
        {
          id: 'os-cmp-1',
          aspect: 'Accès partagé',
          naiveApproach: 'Incrémenter un compteur global depuis 4 threads sans verrou',
          structuredApproach: 'Protéger par mutex ou utiliser des opérations atomiques',
        },
        {
          id: 'os-cmp-2',
          aspect: 'Prise de verrous',
          naiveApproach: 'Verrouiller A puis B d’un côté, B puis A de l’autre',
          structuredApproach: 'Ordre canonique unique A → B dans tout le code',
        },
        {
          id: 'os-cmp-3',
          aspect: 'Permissions fichiers',
          naiveApproach: 'Appliquer chmod 777 par facilité sur des scripts ou secrets',
          structuredApproach: 'Moindre privilège (600 pour secrets, 750/755 pour exécutables)',
        },
      ],
    },
    interactiveScenario: {
      title: 'Cycle système : lancement et exécution d’un serveur web sous Linux',
      prompt:
        'Clique sur chaque nœud pour suivre ce que fait le noyau du démarrage du processus jusqu’à ses I/O.',
      steps: [
        {
          id: 'os-sim-1',
          nodeId: 'os-node-cpu',
          actionLabel: '1. Créer le processus et l’ordonnancer',
          inputState: 'Commande `node server.js`',
          outputState: 'PID alloué (fork + exec) et placé en file READY du scheduler',
          explanation:
            'Le noyau crée la structure de processus et lui attribue des tranches de temps CPU.',
        },
        {
          id: 'os-sim-2',
          nodeId: 'os-node-mem',
          actionLabel: '2. Mapper l’espace virtuel',
          inputState: 'Binaire, tas et pile alloués paresseusement',
          outputState: 'Pages allouées à la demande via la MMU sans voir les autres PID',
          explanation:
            'La mémoire virtuelle isole le serveur tout en ne consommant la RAM réelle que pour les pages touchées.',
        },
        {
          id: 'os-sim-3',
          nodeId: 'os-node-io',
          actionLabel: '3. Ouvrir sockets et logs',
          inputState: 'Descripteurs fd=3 (socket :8080), fd=4 (access.log)',
          outputState: 'Entrées/sorties non bloquantes via epoll + Page Cache',
          explanation:
            'Tout passe par des descripteurs de fichiers gérés uniformément par le noyau.',
        },
        {
          id: 'os-sim-4',
          nodeId: 'os-node-sync',
          actionLabel: '4. Coordonner les workers',
          inputState: '4 threads de travail écrivant dans le journal',
          outputState: 'Mutex court ou file dédiée : zéro ligne corrompue ni deadlock',
          explanation:
            'La synchronisation préserve l’intégrité des structures partagées sous forte charge.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'os-q-1',
        question: 'Quelle est la différence clé entre deux processus et deux threads d’un même processus ?',
        options: [
          'Les threads d’un même processus partagent l’espace mémoire (tas) mais ont chacun leur pile',
          'Les processus ne peuvent jamais exécuter de code C',
          'Les threads nécessitent deux noyaux Linux distincts',
          'Un processus n’a jamais de PID',
        ],
        correctIndex: 0,
        explanation:
          'Les threads partagent le tas et les descripteurs ouverts du processus hôte tout en gardant leur pile d’appels.',
      },
      {
        id: 'os-q-2',
        question: 'À quoi servent les permissions `chmod 600 secret.key` sous Linux ?',
        options: [
          'Donner lecture/écriture/exécution à tous les utilisateurs',
          'Autoriser uniquement la lecture et l’écriture pour le propriétaire',
          'Rendre le fichier exécutable par le groupe',
          'Supprimer le fichier au redémarrage',
        ],
        correctIndex: 1,
        explanation:
          '6 = 4 (lecture) + 2 (écriture) pour le propriétaire ; 0 et 0 retirent tout accès au groupe et aux autres.',
      },
      {
        id: 'os-q-3',
        question: 'Quel matériel accélère la traduction d’adresses virtuelles en adresses physiques ?',
        options: ['Le BIOS', 'La carte son', 'Le TLB (Translation Lookaside Buffer) dans la MMU', 'Le contrôleur USB'],
        correctIndex: 2,
        explanation:
          'Le TLB met en cache les traductions récentes page virtuelle → cadre physique pour éviter de consulter la RAM.',
      },
      {
        id: 'os-q-4',
        question: 'Comment prévenir simplement un interblocage (deadlock) lors de l’acquisition de deux verrous ?',
        options: [
          'Utiliser chmod 777',
          'Doubler la taille du swap',
          'Désactiver l’ordonnanceur',
          'Toujours acquérir les verrous dans un même ordre global prédéfini',
        ],
        correctIndex: 3,
        explanation:
          'Un ordre d’acquisition strict brise la condition d’attente circulaire de Coffman.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Systèmes d’exploitation',
      goldenRule:
        'Le noyau isole la mémoire (MMU), partage le CPU (scheduler), unifie les I/O (fichiers) et arbitre la concurrence.',
      items: [
        { id: 'os-m-1', label: 'Processus vs Thread', value: 'Isolation mémoire vs mémoire partagée + pile propre' },
        { id: 'os-m-2', label: 'Mémoire virtuelle', value: 'Pages 4 Ko · MMU + TLB · Isolation & Page Faults' },
        { id: 'os-m-3', label: 'Droits POSIX', value: 'r=4, w=2, x=1 (644 fichiers, 755 dossiers/scripts)' },
        { id: 'os-m-4', label: 'Anti-deadlock', value: 'Ordre canonique des verrous · sections critiques courtes' },
      ],
      checklist: [
        'Mes workers/threads protègent-ils toute donnée partagée modifiable ?',
        'L’ordre d’acquisition de verrous multiples est-il garanti sans cycle ?',
        'Les permissions de fichiers suivent-elles le principe du moindre privilège ?',
        'La consommation mémoire évite-t-elle le thrashing sur le swap ?',
      ],
    },
  },

  'software-engineering': {
    chapters: [
      {
        id: 'se-ch-1',
        order: 1,
        title: 'Architecture modulaire, SOLID et séparation des responsabilités',
        duration: '20 min',
        definition:
          "Le génie logiciel organise le code en modules cohésifs à couplage faible afin qu'un projet reste évolutif sur plusieurs années.",
        explanation:
          "Séparer les services réseau, les utilitaires purs de domaine et les composants d'interface (UI) empêche qu'un changement d'API externe casse toute l'application. Les principes SOLID (notamment Responsabilité Unique et Inversion de Dépendance) favorisent des abstractions stables.",
        exampleTitle: 'Découpler la vue du client HTTP Open Library',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Pages / Composants UI  -->  utils/helpers & subjectBuilder (purs)
         |
         v
services/openLibraryService.js  -->  API externe Open Library
// Si le format JSON distant change, seul l'adaptateur/normalizer est ajusté.`,
        keyPoints: [
          'Cohésion forte : ce qui change ensemble vit ensemble.',
          'Couplage faible : communiquer par interfaces/props simples.',
          'Éviter la sur-ingénierie : abstraire lorsque le besoin réel apparaît.',
        ],
      },
      {
        id: 'se-ch-2',
        order: 2,
        title: 'Workflow Git propre et revues de code constructives',
        duration: '20 min',
        definition:
          'Git trace l’historique des décisions techniques via des branches ciblées, des commits atomiques et des revues par les pairs.',
        explanation:
          "Un bon commit porte un seul changement cohérent (Conventional Commits : feat, fix, refactor, docs) et passe le build avant d'être fusionné. En revue de code, on vérifie d'abord la justesse logique, les cas limites, la sécurité et la maintenabilité avant les détails cosmétiques automatisés par le linter.",
        exampleTitle: 'Anatomie d’une Pull Request fiable',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `1. Branche ciblée : feat/subject-courses-m1
2. Commits atomiques avec messages explicites ("feat: add 16 curated subject courses")
3. Vérifications automatiques vertes : lint + build + tests E2E
4. Diff relu pour détecter régressions, mutations cachées ou secrets.`,
        keyPoints: [
          'Un commit atomique se relit et se réverte facilement en cas de régression.',
          'Ne jamais committer de secrets (.env.local) ni de fichiers générés inutiles.',
          'Automatiser le style via linter pour concentrer la revue sur la logique.',
        ],
      },
      {
        id: 'se-ch-3',
        order: 3,
        title: 'Pyramide des tests et analyse statique',
        duration: '25 min',
        definition:
          "Une stratégie de qualité combine analyse statique instantanée (linter), nombreux tests unitaires rapides et tests E2E sur les parcours critiques.",
        explanation:
          "Les tests unitaires vérifient la logique métier pure (normaliseurs, sanitizers, calculateurs) en quelques millisecondes. Les tests d'intégration valident le dialogue entre modules, et les tests E2E vérifient le comportement réel dans le navigateur (F5, responsive, console sans erreur).",
        exampleTitle: 'Matrice de vérification avant livraison',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `- Niveau 1 (ms) : Linter statique (oxlint) → 0 warning, 0 error.
- Niveau 2 (s)  : Tests unitaires sur fonctions pures et cas limites.
- Niveau 3 (s)  : Build de production (vite build) sans avertissement.
- Niveau 4 (m)  : Parcours E2E navigateur desktop + mobile.`,
        keyPoints: [
          'Tester le comportement observable, pas les détails privés d’implémentation.',
          'Chaque bug corrigé mérite un test de non-régression.',
          'L’analyse statique attrape hooks cassés et imports morts dès la saisie.',
        ],
      },
      {
        id: 'se-ch-4',
        order: 4,
        title: 'CI/CD, documentation ADR et gestion de la dette technique',
        duration: '20 min',
        definition:
          "L'intégration continue (CI) exécute automatiquement lint, build et tests à chaque push ; les ADR documentent le « pourquoi » des choix structurants.",
        explanation:
          "La dette technique n'est pas forcément une erreur : c'est un compromis conscient qu'il faut tracer et rembourser avant qu'il ne bloque les nouvelles fonctionnalités. Documenter les contrats d'interface et décisions (ADR) accélère l'accueil de nouveaux contributeurs.",
        exampleTitle: 'Structure minimale d’un ADR (Architecture Decision Record)',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `- Contexte : Besoin de pages de cours par sujet sans ajouter de 7e route.
- Décision : Utiliser /ressources?sujet=<slug> avec repli dynamique déterministe.
- Conséquences : 6 routes conservées, URL partageable, zéro backend requis.`,
        keyPoints: [
          'Automatiser les contrôles répétitifs en CI pour éliminer l’erreur humaine.',
          'Documenter les raisons d’un choix plutôt que paraphraser le code.',
          'Livrer par incréments vérifiables (jalons) avec critères d’acceptation clairs.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Cycle d’ingénierie logicielle d’une fonctionnalité fiable',
      subtitle: 'De la spécification et architecture jusqu’aux tests et à la livraison continue',
      mode: 'flow',
      steps: [
        {
          id: 'se-flow-1',
          stepLabel: 'Étape 1',
          title: 'Cahier & Contrats',
          detail: 'Valider le périmètre, les schémas de données et les décisions (ADR).',
          metricTag: 'Périmètre net',
        },
        {
          id: 'se-flow-2',
          stepLabel: 'Étape 2',
          title: 'Design modulaire',
          detail: 'Découper en couches indépendantes avec responsabilités claires.',
          metricTag: 'Couplage faible',
        },
        {
          id: 'se-flow-3',
          stepLabel: 'Étape 3',
          title: 'Qualité & Tests',
          detail: 'Linter 0 warning, tests unitaires de comportement et revue de diff.',
          metricTag: 'CI / QA',
        },
        {
          id: 'se-flow-4',
          stepLabel: 'Étape 4',
          title: 'Livraison & Suivi',
          detail: 'Build propre, vérification E2E réelle et rétrospective technique.',
          metricTag: 'Pérennité',
        },
      ],
      comparisons: [
        {
          id: 'se-cmp-1',
          aspect: 'Évolution du code',
          naiveApproach: 'Tout coder dans un composant géant de 1500 lignes',
          structuredApproach: 'Extraire données, logique pure et sous-composants ciblés',
        },
        {
          id: 'se-cmp-2',
          aspect: 'Validation avant merge',
          naiveApproach: 'Vérifier uniquement "ça compile sur mon poste"',
          structuredApproach: 'Lint 0 warning + build + tests unitaires + E2E responsive',
        },
        {
          id: 'se-cmp-3',
          aspect: 'Historique Git',
          naiveApproach: 'Un commit géant "fix stuff" mélangeant 12 sujets',
          structuredApproach: 'Commits atomiques conventionnels et diff minimal ciblé',
        },
      ],
    },
    interactiveScenario: {
      title: 'Livraison d’un jalon produit en équipe sans régression',
      prompt:
        'Clique sur chaque nœud pour suivre le workflow professionnel de la spécification au déploiement.',
      steps: [
        {
          id: 'se-sim-1',
          nodeId: 'se-node-spec',
          actionLabel: '1. Figer les contrats d’interface',
          inputState: 'Besoin utilisateur : cours structurés par sujet',
          outputState: 'Schéma CourseProfile validé avant l’écriture des vues',
          explanation:
            'Définir les contrats tôt permet à plusieurs développeurs d’avancer sans conflit.',
        },
        {
          id: 'se-sim-2',
          nodeId: 'se-node-mod',
          actionLabel: '2. Séparer données, builder et vues',
          inputState: 'Catalogue 16 sujets + générateur dynamique',
          outputState: 'Modules séparés (subjectCourses, subjectBuilder, composants UI)',
          explanation:
            'Chaque module reste court, lisible et modifiable indépendamment.',
        },
        {
          id: 'se-sim-3',
          nodeId: 'se-node-qa',
          actionLabel: '3. Exécuter lint, build et tests',
          inputState: 'Code implémenté sur la branche M1',
          outputState: 'oxlint 0 erreur/warning + tests de contrat verts',
          explanation:
            'Les portes qualité automatiques bloquent les régressions avant intégration.',
        },
        {
          id: 'se-sim-4',
          nodeId: 'se-node-ops',
          actionLabel: '4. Vérifier en navigateur réel et documenter',
          inputState: 'Build prêt',
          outputState: 'Handoff documenté + vérification E2E desktop/mobile validée',
          explanation:
            'La boucle se referme par une vérification de bout en bout et une traçabilité claire.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'se-q-1',
        question: 'Que signifie l’objectif « couplage faible et cohésion forte » ?',
        options: [
          'Regrouper des éléments sans rapport dans un même fichier',
          'Regrouper les responsabilités liées ensemble tout en limitant les dépendances entre modules',
          'Supprimer toutes les fonctions utilitaires',
          'Dupliquer le code dans chaque composant',
        ],
        correctIndex: 1,
        explanation:
          'Des modules cohésifs et faiblement couplés permettent de modifier une brique sans casser les voisines.',
      },
      {
        id: 'se-q-2',
        question: 'Quel type de test vérifie un scénario complet utilisateur dans un navigateur réel ?',
        options: ['Analyse statique', 'Test unitaire pur', 'Test End-to-End (E2E)', 'Linting'],
        correctIndex: 2,
        explanation:
          'Les tests E2E valident l’intégration complète UI + routage + stockage dans le navigateur.',
      },
      {
        id: 'se-q-3',
        question: 'À quoi sert un ADR (Architecture Decision Record) ?',
        options: [
          'À conserver le contexte, les options et la raison d’un choix architectural important',
          'À remplacer package.json',
          'À minifier le CSS',
          'À chiffrer les cookies HTTP',
        ],
        correctIndex: 0,
        explanation:
          'Un ADR évite à l’équipe future de défaire un choix structurant sans en comprendre les contraintes.',
      },
      {
        id: 'se-q-4',
        question: 'Pourquoi privilégier de petits commits atomiques plutôt qu’un gros commit final ?',
        options: [
          'Pour augmenter la taille du dépôt',
          'Pour interdire les revues de code',
          'Pour contourner le linter',
          'Pour faciliter la relecture, git bisect et l’annulation ciblée en cas de bug',
        ],
        correctIndex: 3,
        explanation:
          'Des commits ciblés rendent l’historique exploitable et accélèrent l’identification d’une régression.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Génie logiciel',
      goldenRule:
        'Contraste et clarifie les contrats avant de coder, découple en modules testables et automatise les vérifications.',
      items: [
        { id: 'se-m-1', label: 'Architecture', value: 'UI ↔ Logique pure ↔ Services externes' },
        { id: 'se-m-2', label: 'Pyramide QA', value: 'Linter (ms) → Unitaires (s) → E2E parcours critiques' },
        { id: 'se-m-3', label: 'Git propre', value: 'Branches courtes · commits atomiques · 0 secret' },
        { id: 'se-m-4', label: 'ADR', value: 'Contexte → Décision → Alternatives → Conséquences' },
      ],
      checklist: [
        'Chaque modification respecte-t-elle le périmètre et les contrats du module ?',
        'Le linter et le build passent-ils avec 0 erreur et 0 avertissement ?',
        'Mes tests vérifient-ils le comportement et les cas limites clés ?',
        'Le code est-il suffisamment clair pour être expliqué en soutenance ?',
      ],
    },
  },

  cybersecurity: {
    chapters: [
      {
        id: 'sec-ch-1',
        order: 1,
        title: 'Validation des entrées, XSS et injections (OWASP)',
        duration: '25 min',
        definition:
          "Ne jamais faire confiance aux entrées externes : toute donnée venant d'une URL, d'un formulaire, d'une API ou du localStorage doit être validée et assainie.",
        explanation:
          "Une faille XSS survient lorsqu'un script non fiable s'exécute dans le navigateur d'une victime via innerHTML ou un SVG piégé (<script>, onload=). L'injection SQL survient par concaténation de requêtes. La défense combine liste blanche de schéma, échappement contextuel et requêtes paramétrées.",
        exampleTitle: 'Assainissement défensif contre SVG/URL dangereux',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `// Bloquer javascript:, data: non sûr et balises exécutables
export function isSafeHttpOrRelativeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false
  const trimmed = rawUrl.trim()
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//')
  return /^https?:\\/\\//i.test(trimmed)
}`,
        keyPoints: [
          'Échapper selon le contexte : HTML, attribut, URL ou XML/SVG.',
          'Utiliser des requêtes SQL préparées (jamais de concaténation).',
          'Valider aussi côté serveur : le contrôle client ne sert qu’à l’UX.',
        ],
      },
      {
        id: 'sec-ch-2',
        order: 2,
        title: 'Cryptographie appliquée : hachage, chiffrement et signatures',
        duration: '25 min',
        definition:
          'Le chiffrement protège la confidentialité (réversible avec clé), le hachage vérifie l’intégrité ou stocke des mots de passe (irréversible), et la signature prouve l’authenticité.',
        explanation:
          "On ne « chiffre » jamais un mot de passe : on le hache avec un algorithme lent et salé (Argon2id ou bcrypt). Pour l'intégrité/authenticité de jetons, HMAC ou les signatures asymétriques (Ed25519/ECDSA) prouvent que rien n'a été altéré. Côté transport, HTTPS/TLS reste obligatoire.",
        exampleTitle: 'Associer le bon primitif cryptographique au besoin',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `- Mot de passe en base : Argon2id / bcrypt avec sel unique par utilisateur.
- Confidentialité au repos : AES-256-GCM (authentifié).
- Intégrité d'un fichier : SHA-256 (jamais MD5/SHA-1 pour la sécurité).
- Transport réseau : TLS 1.3 (HTTPS).`,
        keyPoints: [
          'Ne jamais inventer son propre algorithme cryptographique.',
          'Un sel unique empêche les attaques par tables arc-en-ciel.',
          'SHA-256 est trop rapide pour des mots de passe (utiliser Argon2/bcrypt).',
        ],
      },
      {
        id: 'sec-ch-3',
        order: 3,
        title: 'Contrôle d’accès, IDOR et gestion des secrets',
        duration: '20 min',
        definition:
          'L’authentification vérifie qui vous êtes ; l’autorisation vérifie ce que vous avez le droit de faire selon le principe du moindre privilège.',
        explanation:
          "L'une des failles les plus fréquentes (IDOR / Broken Access Control) consiste à changer ?id=42 en ?id=43 dans une URL sans que le serveur vérifie que la ressource appartient à l'utilisateur connecté. Par ailleurs, aucune clé API secrète ne doit jamais être embarquée dans le code frontend.",
        exampleTitle: 'Hygiène des secrets dans une application frontend',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `- Ne jamais écrire de clé privée ou token admin dans src/ ou un dépôt Git.
- Utiliser .env.local (ignoré par Git) ou un proxy backend pour les clés privées.
- Masquer les clés dans les logs, captures d'écran et messages d'erreur.`,
        keyPoints: [
          'Contrôler les droits objet par objet côté serveur (anti-IDOR).',
          'Zéro secret en clair dans le bundle client.',
          'Principe du moindre privilège sur tokens, rôles et permissions.',
        ],
      },
      {
        id: 'sec-ch-4',
        order: 4,
        title: 'Défense en profondeur, en-têtes HTTP et audit',
        duration: '20 min',
        definition:
          'La défense en profondeur empile plusieurs barrières indépendantes pour qu’une seule faille ne compromette pas tout le système.',
        explanation:
          "Les en-têtes HTTP (Content-Security-Policy, X-Content-Type-Options: nosniff, Strict-Transport-Security) limitent la surface d'attaque même en cas d'erreur applicative. Des audits réguliers des dépendances, des sanitizers idempotents contre la pollution de prototype (__proto__) et des journaux propres complètent la protection.",
        exampleTitle: 'Bloquer la pollution de prototype lors de la lecture JSON',
        exampleType: 'code',
        exampleLanguage: 'javascript',
        exampleContent: `const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype'])
for (const [key, val] of Object.entries(rawInput)) {
  if (FORBIDDEN.has(key)) continue
  safeMap[key] = val
}`,
        keyPoints: [
          'Rejeter __proto__, constructor et prototype sur les clés dynamiques d’objets.',
          'CSP restreint les origines de scripts et bloque eval() / inline non autorisé.',
          'Tenir les dépendances à jour et supprimer les bibliothèques inutilisées.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Chaîne de défense en profondeur d’une application web',
      subtitle: 'De la validation des entrées jusqu’aux en-têtes et au contrôle continu',
      mode: 'architecture',
      steps: [
        {
          id: 'sec-flow-1',
          stepLabel: 'Barrière 1',
          title: 'Assainissement strict',
          detail: 'Validation de schéma, rejet __proto__, échappement HTML/SVG/URL.',
          metricTag: 'Anti-XSS / SQLi',
        },
        {
          id: 'sec-flow-2',
          stepLabel: 'Barrière 2',
          title: 'Crypto & Transport',
          detail: 'HTTPS/TLS 1.3, hachage salé lent (Argon2id) et SHA-256 pour intégrité.',
          metricTag: 'Confidentialité',
        },
        {
          id: 'sec-flow-3',
          stepLabel: 'Barrière 3',
          title: 'Autorisation & Secrets',
          detail: 'Moindre privilège, contrôle anti-IDOR et zéro clé secrète côté client.',
          metricTag: 'Access Control',
        },
        {
          id: 'sec-flow-4',
          stepLabel: 'Barrière 4',
          title: 'En-têtes & Audit',
          detail: 'CSP, HSTS, journalisation sans données sensibles et revue régulière.',
          metricTag: 'Résilience',
        },
      ],
      comparisons: [
        {
          id: 'sec-cmp-1',
          aspect: 'Rendu de SVG/HTML',
          naiveApproach: 'Injecter directement une chaîne générée dans le DOM',
          structuredApproach: 'Parser/filtrer les balises exécutables et servir via data URL <img>',
        },
        {
          id: 'sec-cmp-2',
          aspect: 'Stockage de secrets',
          naiveApproach: 'Coller une clé API dans constants.js pour tester vite',
          structuredApproach: 'Variables d’environnement locales non versionnées ou proxy serveur',
        },
        {
          id: 'sec-cmp-3',
          aspect: 'Mots de passe',
          naiveApproach: 'Chiffrement réversible ou SHA-256 sans sel',
          structuredApproach: 'Argon2id ou bcrypt avec sel aléatoire unique',
        },
      ],
    },
    interactiveScenario: {
      title: 'Audit de sécurité pas-à-pas d’une fonctionnalité de partage de cours',
      prompt:
        'Clique sur chaque nœud pour neutraliser les vulnérabilités classiques sur une feature frontend/API.',
      steps: [
        {
          id: 'sec-sim-1',
          nodeId: 'sec-node-input',
          actionLabel: '1. Assainir URL & localStorage',
          inputState: '?sujet=<script>alert(1)</script> + JSON altéré',
          outputState: 'Texte échappé en JSX + clés __proto__ rejetées',
          explanation:
            'Le sanitizer valide le format attendu et bloque toute exécution de script ou pollution de prototype.',
        },
        {
          id: 'sec-sim-2',
          nodeId: 'sec-node-crypto',
          actionLabel: '2. Protéger les échanges par TLS',
          inputState: 'Requêtes API Open Library / Assistant',
          outputState: 'Connexions HTTPS exclusives avec vérification d’intégrité',
          explanation:
            'Aucune requête sensible ne transite en clair sur le réseau.',
        },
        {
          id: 'sec-sim-3',
          nodeId: 'sec-node-auth',
          actionLabel: '3. Isoler les secrets et privilèges',
          inputState: 'Audit des fichiers sources',
          outputState: '0 clé en dur dans src/ · accès strictement borné',
          explanation:
            'Les secrets restent hors du code client et hors du dépôt Git.',
        },
        {
          id: 'sec-sim-4',
          nodeId: 'sec-node-audit',
          actionLabel: '4. Auditer CSP et régression',
          inputState: 'Déploiement de la version',
          outputState: 'CSP restrictive + contrôle statique des motifs dangereux',
          explanation:
            'La vérification automatisée confirme qu’aucune régression de sécurité n’a été introduite.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'sec-q-1',
        question: 'Comment stocker des mots de passe utilisateur en base de données ?',
        options: [
          'En clair avec accès restreint',
          'Avec un hachage lent et salé (Argon2id ou bcrypt)',
          'Encodés en Base64',
          'Avec MD5 sans sel',
        ],
        correctIndex: 1,
        explanation:
          'Argon2id/bcrypt ralentissent les attaques par force brute et chaque sel unique neutralise les tables précalculées.',
      },
      {
        id: 'sec-q-2',
        question: 'Qu’est-ce qu’une vulnérabilité IDOR (Insecure Direct Object Reference) ?',
        options: [
          'Une erreur de syntaxe CSS',
          'Une coupure DNS',
          'Accéder à la ressource d’un autre utilisateur en modifiant son identifiant sans contrôle d’autorisation',
          'Une boucle infinie dans useEffect',
        ],
        correctIndex: 2,
        explanation:
          'Le serveur doit vérifier que l’utilisateur authentifié possède le droit d’accès sur l’identifiant demandé.',
      },
      {
        id: 'sec-q-3',
        question: 'Pourquoi rejeter les clés `__proto__`, `constructor` et `prototype` dans un sanitizer d’objet JS ?',
        options: [
          'Pour prévenir les attaques par pollution de prototype',
          'Pour accélérer le rendu Flexbox',
          'Pour compresser le JSON',
          'Pour autoriser les requêtes CORS',
        ],
        correctIndex: 0,
        explanation:
          'Assigner obj["__proto__"] depuis une entrée JSON non filtrée peut modifier Object.prototype globalement.',
      },
      {
        id: 'sec-q-4',
        question: 'Quel en-tête HTTP aide à limiter les scripts autorisés à s’exécuter contre le XSS ?',
        options: ['Accept-Language', 'Content-Length', 'ETag', 'Content-Security-Policy (CSP)'],
        correctIndex: 3,
        explanation:
          'La CSP définit une liste blanche d’origines autorisées pour les scripts, styles et ressources.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Cybersécurité',
      goldenRule:
        'Valide toute entrée externe, applique le moindre privilège, protège tes secrets et empile les défenses.',
      items: [
        { id: 'sec-m-1', label: 'Entrées', value: 'Échappement contextuel + requêtes SQL préparées' },
        { id: 'sec-m-2', label: 'Mots de passe', value: 'Argon2id / bcrypt salé (jamais réversible ni Base64)' },
        { id: 'sec-m-3', label: 'Objets JS', value: 'Bloquer __proto__, constructor, prototype' },
        { id: 'sec-m-4', label: 'Secrets', value: '0 clé privée dans le frontend ou dans Git' },
      ],
      checklist: [
        'Toute donnée affichée depuis URL/API/storage est-elle échappée ou assainie ?',
        'Le code source et l’historique sont-ils exempts de clés API ou mots de passe ?',
        'Les sanitizers rejettent-ils les clés de pollution de prototype ?',
        'Les échanges réseau utilisent-ils exclusivement HTTPS ?',
      ],
    },
  },

  compilers: {
    chapters: [
      {
        id: 'comp-ch-1',
        order: 1,
        title: 'Analyse lexicale (Lexer) : des caractères aux tokens',
        duration: '20 min',
        definition:
          "L'analyseur lexical regroupe le flux brut de caractères du code source en unités lexicales typées appelées tokens.",
        explanation:
          "Le lexer ignore les espaces et commentaires tout en reconnaissant mots-clés (if, const), identifiants, littéraux numériques et opérateurs via des automates finis déterministes (DFA). Il attache à chaque token sa ligne et sa colonne pour produire des diagnostics d'erreur précis.",
        exampleTitle: 'Flux de tokens produit par le lexer',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Source : "let x = 10 * (2 + 3);"
Tokens :
  [LET, "let"] [IDENT, "x"] [EQ, "="] [NUM, 10] [STAR, "*"]
  [LPAREN, "("] [NUM, 2] [PLUS, "+"] [NUM, 3] [RPAREN, ")"] [SEMI, ";"]`,
        keyPoints: [
          'Règle du plus long préfixe (maximal munch) : >= est un token, pas > puis =.',
          'Chaque token mémorise sa position (ligne, colonne) dans le source.',
          'Les commentaires et blancs non significatifs sont filtrés dès cette étape.',
        ],
      },
      {
        id: 'comp-ch-2',
        order: 2,
        title: 'Analyse syntaxique (Parser) et construction de l’AST',
        duration: '25 min',
        definition:
          "Le parser vérifie que la suite de tokens respecte la grammaire du langage et construit l'Arbre Syntaxique Abstrait (AST).",
        explanation:
          "Deux grandes familles dominent : les parsers descendants (LL / descente récursive / Pratt pour les expressions) faciles à écrire à la main avec de bons messages d'erreur, et les parsers ascendants (LR / LALR) générés automatiquement. L'AST capture la priorité des opérations sans garder les parenthèses.",
        exampleTitle: 'AST de l’expression `10 * (2 + 3)`',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `      (*)
     /   \\
   10     (+)
         /   \\
        2     3
// L'arbre exprime directement que (2 + 3) s'évalue avant la multiplication par 10.`,
        keyPoints: [
          'La grammaire doit éviter toute ambiguïté (ex. dangling else, précédence).',
          'Le parsing de Pratt gère élégamment opérateurs unaires, binaires et associativité.',
          'L’AST est la représentation pivot de tout le front-end du compilateur.',
        ],
      },
      {
        id: 'comp-ch-3',
        order: 3,
        title: 'Analyse sémantique, table des symboles et IR',
        duration: '25 min',
        definition:
          'L’analyse sémantique vérifie la cohérence logique (portées, types) puis traduit l’AST vers une Représentation Intermédiaire (IR) normalisée.',
        explanation:
          "Une table des symboles hiérarchique suit chaque bloc de portée pour détecter les variables non déclarées ou incompatibilités de types. Le programme est ensuite abaissé en IR (souvent en forme SSA — Static Single Assignment, comme dans LLVM) où chaque variable n'est assignée qu'une fois, simplifiant énormément les optimisations.",
        exampleTitle: 'Code à trois adresses en forme SSA',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Source : x = 10 * (2 + 3); y = x + 1;
IR SSA :
  t1 = add 2, 3
  t2 = mul 10, t1
  x1 = copy t2
  y1 = add x1, 1`,
        keyPoints: [
          'Un code syntaxiquement valide peut rester sémantiquement invalide (type mismatch).',
          'Une IR découple les N langages sources des M architectures cibles (N+M vs N×M).',
          'La forme SSA facilite l’analyse des dépendances et l’élimination de code mort.',
        ],
      },
      {
        id: 'comp-ch-4',
        order: 4,
        title: 'Optimisations, allocation de registres et génération de code',
        duration: '25 min',
        definition:
          'Le back-end transforme l’IR en code optimisé (constant folding, dead code elimination, inlining) puis alloue les registres CPU pour émettre le binaire ou bytecode.',
        explanation:
          "Des passes successives simplifient les expressions constantes à la compilation (10 * 5 → 50), suppriment les branches inatteignables et utilisent la coloration de graphe pour placer un maximum de variables dans les registres CPU plutôt qu'en RAM. Les compilateurs JIT appliquent ces passes à chaud sur le bytecode.",
        exampleTitle: 'Constant Folding & Dead Code Elimination sur l’IR',
        exampleType: 'case',
        exampleLanguage: 'text',
        exampleContent: `Avant optimisation : t1 = add 2, 3 ; t2 = mul 10, t1 ; if (false) log(t2)
Après passes IR :
- Constant Folding : t2 remplacé directement par 50.
- Dead Code Elimination : la branche if (false) disparaît totalement.`,
        keyPoints: [
          'Une optimisation ne doit jamais changer le comportement observable du programme.',
          'L’allocation de registres se modélise comme un problème de coloration de graphe.',
          'Interpréteur, JIT et compilateur AOT forment un spectre de compromis latence/débit.',
        ],
      },
    ],
    flowDiagram: {
      title: 'Pipeline classique d’un compilateur moderne (Front-end → Middle-end → Back-end)',
      subtitle: 'Comment la représentation intermédiaire relie analyse du source et code machine',
      mode: 'flow',
      steps: [
        {
          id: 'comp-flow-1',
          stepLabel: 'Front-end',
          title: 'Lexer',
          detail: 'Transforme le texte source en tokens typés avec numéro de ligne/colonne.',
          metricTag: 'Automates DFA',
        },
        {
          id: 'comp-flow-2',
          stepLabel: 'Front-end',
          title: 'Parser → AST',
          detail: 'Vérifie la grammaire et bâtit l’arbre syntaxique abstrait.',
          metricTag: 'LL / LR / Pratt',
        },
        {
          id: 'comp-flow-3',
          stepLabel: 'Middle-end',
          title: 'Sémantique & IR',
          detail: 'Contrôle types/portées, génère l’IR (SSA) et applique les optimisations.',
          metricTag: 'IR · SSA',
        },
        {
          id: 'comp-flow-4',
          stepLabel: 'Back-end',
          title: 'Registres & Émission',
          detail: 'Sélectionne les instructions cibles et émet bytecode ou binaire natif.',
          metricTag: 'x86 / ARM / Wasm',
        },
      ],
      comparisons: [
        {
          id: 'comp-cmp-1',
          aspect: 'Architecture multi-cibles',
          naiveApproach: 'Traduire directement chaque langage vers chaque CPU (N × M)',
          structuredApproach: 'Converger vers une IR commune (LLVM/JVM) en N + M modules',
        },
        {
          id: 'comp-cmp-2',
          aspect: 'Diagnostics d’erreur',
          naiveApproach: 'S’arrêter au premier caractère inattendu sans contexte',
          structuredApproach: 'Conserver spans (ligne, colonne) sur tokens et nœuds AST',
        },
        {
          id: 'comp-cmp-3',
          aspect: 'Optimisation',
          naiveApproach: 'Optimiser en modifiant directement le texte source',
          structuredApproach: 'Passes prouvées équivalentes sur l’IR en forme SSA',
        },
      ],
    },
    interactiveScenario: {
      title: 'Suivi de compilation : de `const sec = 60 * 60` au code cible',
      prompt:
        'Clique sur les 4 étapes du pipeline pour suivre la transformation exacte d’une instruction.',
      steps: [
        {
          id: 'comp-sim-1',
          nodeId: 'comp-node-lex',
          actionLabel: '1. Découper en tokens',
          inputState: '"const sec = 60 * 60"',
          outputState: '[CONST] [IDENT:"sec"] [EQ] [NUM:60] [STAR] [NUM:60]',
          explanation:
            'Le lexer identifie mots-clés, identifiant et opérateur tout en ignorant les espaces.',
        },
        {
          id: 'comp-sim-2',
          nodeId: 'comp-node-parse',
          actionLabel: '2. Construire l’AST',
          inputState: 'Flux de 6 tokens',
          outputState: 'ConstDecl(sec, Binary("*", Literal(60), Literal(60)))',
          explanation:
            'Le parser structure l’affectation et le nœud de multiplication binaire.',
        },
        {
          id: 'comp-sim-3',
          nodeId: 'comp-node-sem',
          actionLabel: '3. Typer et plier les constantes',
          inputState: 'Table symboles + IR non optimisée',
          outputState: 'sec: int = 3600 (Constant Folding effectué)',
          explanation:
            'L’analyseur vérifie que sec n’est pas déjà déclaré, puis évalue 60 * 60 à la compilation.',
        },
        {
          id: 'comp-sim-4',
          nodeId: 'comp-node-gen',
          actionLabel: '4. Émettre l’instruction cible',
          inputState: 'IR simplifiée : sec = 3600',
          outputState: 'MOV R0, #3600 (zéro multiplication à l’exécution !)',
          explanation:
            'Le back-end émet une instruction directe de chargement immédiat en registre.',
        },
      ],
    },
    miniQuiz: [
      {
        id: 'comp-q-1',
        question: 'Quel est le rôle exact de l’analyseur lexical (Lexer) ?',
        options: [
          'Allouer les registres CPU',
          'Découper le texte source brut en tokens typés',
          'Vérifier la compatibilité des types entre fonctions',
          'Exécuter le bytecode en mémoire',
        ],
        correctIndex: 1,
        explanation:
          'Le lexer transforme le flux de caractères en tokens (mots-clés, identifiants, nombres, opérateurs).',
      },
      {
        id: 'comp-q-2',
        question: 'Pourquoi les compilateurs modernes utilisent-ils une Représentation Intermédiaire (IR) ?',
        options: [
          'Pour éviter d’avoir un lexer',
          'Pour obliger à écrire en assembleur',
          'Pour découpler les langages sources des architectures cibles et centraliser les optimisations',
          'Pour ralentir volontairement la compilation',
        ],
        correctIndex: 2,
        explanation:
          'Une IR commune réduit le problème de N×M traducteurs à N front-ends + M back-ends.',
      },
      {
        id: 'comp-q-3',
        question: 'En quoi consiste l’optimisation « Constant Folding » ?',
        options: [
          'Évaluer dès la compilation les expressions dont tous les opérandes sont connus à l’avance',
          'Supprimer toutes les constantes du programme',
          'Convertir les entiers en chaînes JSON',
          'Dupliquer les boucles à l’infini',
        ],
        correctIndex: 0,
        explanation:
          'Calculer par exemple 24 * 60 * 60 à la compilation évite de refaire la multiplication à chaque exécution.',
      },
      {
        id: 'comp-q-4',
        question: 'Dans quelle phase détecte-t-on qu’une variable est utilisée sans avoir été déclarée ?',
        options: [
          'Analyse lexicale',
          'Coloration de registres',
          'Émission de code machine',
          'Analyse sémantique (table des symboles)',
        ],
        correctIndex: 3,
        explanation:
          'Le lexer et le parser ne vérifient que la forme ; la table des symboles vérifie la portée et la déclaration.',
      },
    ],
    memoCard: {
      title: 'Mémo Express · Compilateurs & Interpréteurs',
      goldenRule:
        'Lexer (tokens) → Parser (AST) → Sémantique (portées/types) → IR optimisée → Code cible.',
      items: [
        { id: 'comp-m-1', label: 'Front-end', value: 'Caractères → Tokens → AST → Table des symboles' },
        { id: 'comp-m-2', label: 'Middle-end', value: 'IR (SSA) · Constant Folding · Dead Code Elimination' },
        { id: 'comp-m-3', label: 'Back-end', value: 'Coloration de registres + sélection d’instructions' },
        { id: 'comp-m-4', label: 'AOT vs JIT', value: 'Compilé d’avance vs optimisé à chaud à l’exécution' },
      ],
      checklist: [
        'Sais-je distinguer erreur lexicale, syntaxique et sémantique ?',
        'Les opérateurs respectent-ils la priorité et l’associativité dans l’AST ?',
        'Pourquoi la forme SSA facilite-t-elle les optimisations en middle-end ?',
        'Chaque passe d’optimisation préserve-t-elle strictement le comportement ?',
      ],
    },
  },
}
