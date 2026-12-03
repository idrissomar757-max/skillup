// Catalogue de fiches pédagogiques curées pour les sujets Open Library courants
// et table d'alias O(1) gérant les descripteurs LCSH avec parenthèses ou subdivisions.

import { CURATED_SUBJECT_COURSES } from './subjectCourses.js'

const BASE_CURATED_SUBJECTS = {
  'computer-science': {
    slug: 'computer-science',
    displayTitle: 'Science informatique',
    subtitle: 'Fondements théoriques, algorithmique, architecture et génie logiciel',
    domainLabel: 'Informatique générale',
    axisId: 'algo',
    level: 'Fondamental → Avancé',
    estimatedDuration: '8–12 h',
    summary:
      "La science informatique étudie le traitement automatique de l'information, depuis la logique formelle et la calculabilité jusqu'à l'architecture des machines, les systèmes d'exploitation et la conception logicielle.",
    keyConcepts: [
      {
        id: 'cs-abstraction',
        term: 'Abstraction & Modularité',
        summary:
          'Décomposer un problème complexe en couches indépendantes et interfaces claires.',
      },
      {
        id: 'cs-complexity',
        term: 'Algorithmique & Complexité',
        summary:
          'Mesurer le temps et la mémoire requis (notation Big-O) pour choisir la bonne structure de données.',
      },
      {
        id: 'cs-architecture',
        term: 'Architecture matérielle',
        summary:
          'Comprendre le dialogue processeur, mémoire vive, cache, entrées/sorties et représentation binaire.',
      },
      {
        id: 'cs-systems',
        term: 'Systèmes & Réseaux',
        summary:
          'Orchestrer processus, concurrence, persistance et protocoles de communication distribués.',
      },
    ],
    studySteps: [
      {
        id: 'cs-step-1',
        title: 'Maîtriser la logique et la représentation des données',
        detail:
          'Binaire, algèbre de Boole, types primitifs et encodage mémoire des nombres et chaînes.',
      },
      {
        id: 'cs-step-2',
        title: 'Pratiquer les structures de données fondamentales',
        detail:
          'Tableaux, listes chaînées, piles, files, tables de hachage, arbres et graphes.',
      },
      {
        id: 'cs-step-3',
        title: 'Comprendre le fonctionnement du système et du compilateur',
        detail:
          'Pile d’appels, gestion de la mémoire (tas/pile), processus et cycle d’exécution.',
      },
      {
        id: 'cs-step-4',
        title: 'Relier théorie et projets logiciels concrets',
        detail:
          'Appliquer ces bases dans une application Web, une API ou une base de données.',
      },
    ],
    pitfalls: [
      'Apprendre la syntaxe d’un langage sans comprendre la complexité ni le coût mémoire des opérations.',
      'Négliger les cas limites (entrées vides, débordements, concurrence) lors de la conception.',
      'Confondre science informatique (modèles et principes durables) et maîtrise ponctuelle d’un outil.',
    ],
    diagramNodes: [
      {
        id: 'cs-node-logic',
        title: 'Logique & Calculabilité',
        role: 'Socle théorique',
        description:
          'Modélise ce qui est calculable via la logique booléenne, les automates et la notion de complexité.',
        keywords: ['Big-O', 'Automates', 'Récursivité'],
        example: 'Passer d’une recherche linéaire O(n) à une recherche binaire O(log n).',
      },
      {
        id: 'cs-node-data',
        title: 'Structures de données',
        role: 'Organisation mémoire',
        description:
          'Organise l’information pour optimiser lectures, insertions, tris et parcours.',
        keywords: ['Table de hachage', 'Arbre B', 'Graphe'],
        example: 'Utiliser une Map O(1) plutôt qu’un balayage répétitif de tableau.',
      },
      {
        id: 'cs-node-arch',
        title: 'Architecture & OS',
        role: 'Exécution machine',
        description:
          'Relie le code source au matériel : registres, mémoire virtuelle, ordonnancement et système de fichiers.',
        keywords: ['CPU', 'Pile & Tas', 'Processus'],
        example: 'Éviter les fuites mémoire et comprendre le coût des appels système.',
      },
      {
        id: 'cs-node-eng',
        title: 'Génie logiciel',
        role: 'Qualité & Évolutivité',
        description:
          'Structure le code maintenable avec tests automatisés, découplage et gestion de version.',
        keywords: ['Tests', 'Modularité', 'Git'],
        example: 'Séparer la logique métier pure des appels réseau et de l’interface.',
      },
    ],
    relatedTopics: [
      'Algorithms',
      'Programming Languages',
      'Operating systems',
      'Software engineering',
    ],
    searchQuery: 'computer science',
    fallbackQuery: 'computing',
  },

  javascript: {
    slug: 'javascript',
    displayTitle: 'JavaScript',
    subtitle: 'Langage dynamique du Web, programmation asynchrone et interfaces réactives',
    domainLabel: 'JavaScript & Web',
    axisId: 'web',
    level: 'Débutant → Avancé',
    estimatedDuration: '6–10 h',
    summary:
      "JavaScript est le langage incontournable des navigateurs modernes et de l'écosystème Node.js. Il combine typage dynamique, fonctions de première classe, closures et boucle d'événements asynchrone.",
    keyConcepts: [
      {
        id: 'js-scope',
        term: 'Portée & Closures',
        summary:
          'Une fonction mémorise son environnement lexical même après la fin d’exécution de sa fonction parente.',
      },
      {
        id: 'js-event-loop',
        term: "Boucle d'événements & Promises",
        summary:
          'Gérer les appels réseau et minuteurs sans bloquer le fil principal avec async/await et AbortController.',
      },
      {
        id: 'js-immutability',
        term: 'Immutabilité & Méthodes ES2023+',
        summary:
          'Privilégier map, filter, toSorted et la déstructuration pour préserver la prévisibilité des états.',
      },
      {
        id: 'js-dom',
        term: 'DOM & Modules ESM',
        summary:
          'Structurer l’application en modules import/export et manipuler l’interface de façon déclarative.',
      },
    ],
    studySteps: [
      {
        id: 'js-step-1',
        title: 'Maîtriser les types, const/let et fonctions fléchées',
        detail:
          'Comprendre la différence entre valeurs primitives et références d’objets ou de tableaux.',
      },
      {
        id: 'js-step-2',
        title: 'Manipuler tableaux et objets sans mutation',
        detail:
          'Utiliser map, filter, reduce, toSorted et le spread operator (...) dans les composants.',
      },
      {
        id: 'js-step-3',
        title: 'Dompter l’asynchrone (Promises, async/await, fetch/Axios)',
        detail:
          'Gérer les états de chargement, les erreurs et l’annulation via AbortController.',
      },
      {
        id: 'js-step-4',
        title: 'Appliquer dans React et l’écosystème moderne',
        detail:
          'Connecter événements utilisateur, hooks d’état et API REST avec propreté.',
      },
    ],
    pitfalls: [
      'Muter directement un tableau d’état sur place (ajout ou tri destructif) au lieu de créer une nouvelle copie.',
      'Oublier la comparaison stricte === et subir des conversions implicites avec ==.',
      'Laisser des requêtes asynchrones actives après démontage sans AbortController.',
    ],
    diagramNodes: [
      {
        id: 'js-node-runtime',
        title: 'Moteur & Pile d’appels',
        role: 'Exécution synchrone',
        description:
          'Le moteur (V8/SpiderMonkey) exécute le code ligne par ligne dans une pile d’appels unique.',
        keywords: ['Call Stack', 'Contexte lexical', 'Hoisting'],
        example: 'Chaque appel de fonction empile un cadre puis le dépile au return.',
      },
      {
        id: 'js-node-async',
        title: 'Event Loop & Promises',
        role: 'Concurrence non bloquante',
        description:
          'Les micro-tâches (Promises) et macro-tâches (timers, I/O) sont orchestrées dès que la pile est vide.',
        keywords: ['async/await', 'Microtask Queue', 'AbortController'],
        example: 'await api.get(...) libère le thread UI pendant l’attente réseau.',
      },
      {
        id: 'js-node-closures',
        title: 'Fonctions & Closures',
        role: 'Abstraction fonctionnelle',
        description:
          'Les fonctions sont des valeurs transmissibles en props/callbacks et encapsulent leur état lexical.',
        keywords: ['Higher-Order', 'Callback', 'Closure'],
        example: 'Un gestionnaire onClick={() => onToggle(item)} capture item.',
      },
      {
        id: 'js-node-ui',
        title: 'DOM & État déclaratif',
        role: 'Interface utilisateur',
        description:
          'Transforme des données immuables en interface accessible, réactive et sans fuite mémoire.',
        keywords: ['ESM', 'JSON', 'LocalStorage'],
        example: 'Synchroniser un état React immuable avec l’URL ou le localStorage.',
      },
    ],
    relatedTopics: ['Web development', 'Programming Languages', 'React', 'Computer science'],
    searchQuery: 'javascript',
    fallbackQuery: 'ecmascript',
  },

  'programming-languages': {
    slug: 'programming-languages',
    displayTitle: 'Langages de programmation',
    subtitle: 'Paradigmes, systèmes de types, compilation et conception des langages',
    domainLabel: 'Langages & Compilation',
    axisId: 'algo',
    level: 'Intermédiaire → Avancé',
    estimatedDuration: '6–9 h',
    summary:
      'Étudier les langages de programmation permet de comprendre comment nos idées sont traduites en instructions machine : grammaires, paradigmes (impératif, fonctionnel, objet), typage et gestion mémoire.',
    keyConcepts: [
      {
        id: 'pl-paradigms',
        term: 'Paradigmes de programmation',
        summary:
          'Impératif, orienté objet, fonctionnel ou déclaratif : chaque paradigme structure différemment la résolution.',
      },
      {
        id: 'pl-types',
        term: 'Systèmes de types',
        summary:
          'Typage statique vs dynamique, inférence de types et sûreté mémoire avant exécution.',
      },
      {
        id: 'pl-syntax',
        term: 'Syntaxe & Sémantique',
        summary:
          'Grammaires formelles (BNF), arbres syntaxiques abstraits (AST) et règles d’évaluation.',
      },
      {
        id: 'pl-runtime',
        term: 'Compilation vs Interprétation',
        summary:
          'Compilateurs natifs, bytecode, machines virtuelles (JVM) et ramasse-miettes (GC).',
      },
    ],
    studySteps: [
      {
        id: 'pl-step-1',
        title: 'Comparer deux paradigmes contrastés',
        detail:
          'Implémenter un même problème en style impératif puis en style fonctionnel pur.',
      },
      {
        id: 'pl-step-2',
        title: 'Analyser portée statique vs dynamique et liaisons',
        detail:
          'Comprendre comment les variables, fermetures et résolutions de méthodes fonctionnent.',
      },
      {
        id: 'pl-step-3',
        title: 'Découvrir le pipeline Lexer → Parser → AST',
        detail:
          'Transformer une expression arithmétique ou un mini-langage en arbre syntaxique.',
      },
      {
        id: 'pl-step-4',
        title: 'Évaluer les compromis performance / productivité',
        detail:
          'Choisir le langage adapté selon la latence, la portabilité et l’écosystème.',
      },
    ],
    pitfalls: [
      'Croire qu’un langage « meilleur » existe dans l’absolu sans tenir compte du domaine cible.',
      'Confondre syntaxe de surface (accolades, indentation) et modèle sémantique profond.',
      'Ignorer les mécanismes de gestion mémoire (GC, ownership, comptage de références).',
    ],
    diagramNodes: [
      {
        id: 'pl-node-lex',
        title: 'Analyse lexicale & syntaxique',
        role: 'Lecture du source',
        description:
          'Découpe le texte en jetons (tokens) puis construit l’arbre syntaxique abstrait (AST).',
        keywords: ['Tokens', 'BNF', 'AST'],
        example: 'const x = 2 + 3 devient un nœud Assignation(x, Addition(2, 3)).',
      },
      {
        id: 'pl-node-sem',
        title: 'Typage & Sémantique',
        role: 'Validation logique',
        description:
          'Vérifie la portée des symboles, la compatibilité des types et les invariants.',
        keywords: ['Scope', 'Inférence', 'Polymorphisme'],
        example: 'Détecter qu’on additionne un booléen avec une structure incompatible.',
      },
      {
        id: 'pl-node-paradigm',
        title: 'Modèle d’exécution',
        role: 'Paradigme',
        description:
          'Définit comment l’état évolue : objets et messages, fonctions pures ou pipelines de données.',
        keywords: ['Objet', 'Fonctionnel', 'Déclaratif'],
        example: 'Privilégier map/filter immuables pour limiter les effets de bord.',
      },
      {
        id: 'pl-node-target',
        title: 'Compilation & Runtime',
        role: 'Exécution cible',
        description:
          'Génère du code machine, du bytecode ou pilote une machine virtuelle avec GC.',
        keywords: ['JIT', 'Bytecode', 'Garbage Collector'],
        example: 'Le moteur JIT optimise les boucles chaudes à l’exécution.',
      },
    ],
    relatedTopics: ['JavaScript', 'Python', 'Compilers', 'Programming'],
    searchQuery: 'programming languages',
    fallbackQuery: 'programming',
  },

  programming: {
    slug: 'programming',
    displayTitle: 'Programmation logicielle',
    subtitle: 'Conception structurée, résolution de problèmes et bonnes pratiques de code',
    domainLabel: 'Programmation',
    axisId: 'algo',
    level: 'Débutant → Intermédiaire',
    estimatedDuration: '6–8 h',
    summary:
      'La programmation consiste à traduire un besoin réel en algorithmes clairs, testables et maintenables, en maîtrisant variables, structures de contrôle, découpage en fonctions et gestion des erreurs.',
    keyConcepts: [
      {
        id: 'prog-decompose',
        term: 'Décomposition fonctionnelle',
        summary:
          'Découper chaque traitement en petites fonctions pures à responsabilité unique.',
      },
      {
        id: 'prog-control',
        term: 'Flux de contrôle & Garde-fous',
        summary:
          'Utiliser retours anticipés, conditions claires et gestion défensive des entrées nulles.',
      },
      {
        id: 'prog-clean',
        term: 'Lisibilité & Nommage',
        summary:
          'Choisir des noms explicites et commenter le « pourquoi » plutôt que le « comment ».',
      },
      {
        id: 'prog-debug',
        term: 'Débogage & Tests',
        summary:
          'Reproduire un bug sur un cas minimal, vérifier les invariants et automatiser les cas limites.',
      },
    ],
    studySteps: [
      {
        id: 'prog-step-1',
        title: 'Formuler le problème avant d’écrire la première ligne',
        detail:
          'Identifier clairement les entrées, sorties attendues et cas d’erreur.',
      },
      {
        id: 'prog-step-2',
        title: 'Écrire des fonctions courtes et prévisibles',
        detail:
          'Limiter l’imbrication des conditions et éviter les effets de bord cachés.',
      },
      {
        id: 'prog-step-3',
        title: 'Tester les valeurs limites systématiquement',
        detail:
          'Tableaux vides, chaînes nulles, grands nombres et entrées malformées.',
      },
      {
        id: 'prog-step-4',
        title: 'Refactoriser par petites itérations vérifiées',
        detail:
          'Éliminer la duplication tout en gardant un code simple à expliquer.',
      },
    ],
    pitfalls: [
      'Copier-coller du code sans en comprendre les hypothèses ni les cas limites.',
      'Ignorer les erreurs silencieusement dans un bloc try/catch vide.',
      'Optimiser prématurément au détriment de la clarté et de la maintenabilité.',
    ],
    diagramNodes: [
      {
        id: 'prog-node-spec',
        title: 'Analyse & Contrat',
        role: 'Comprendre le besoin',
        description:
          'Spécifie entrées valides, cas limites et résultat attendu avant de coder.',
        keywords: ['Entrées/Sorties', 'Cas limites', 'Spécification'],
        example: 'Définir que normalizeWorkId("") retourne "" sans lever d’exception.',
      },
      {
        id: 'prog-node-design',
        title: 'Découpage modulaire',
        role: 'Structurer la solution',
        description:
          'Sépare les utilitaires purs, l’accès aux données et l’affichage UI.',
        keywords: ['Fonctions pures', 'Modules', 'Cohesion'],
        example: 'Isoler les appels Axios dans services/ et la logique dans utils/.',
      },
      {
        id: 'prog-node-impl',
        title: 'Implémentation défensive',
        role: 'Écrire un code sûr',
        description:
          'Valide les types, utilise l’immutabilité et gère proprement les erreurs.',
        keywords: ['Immutabilité', 'Validation', 'Clarté'],
        example: 'Vérifier Array.isArray(list) avant de parcourir des données API.',
      },
      {
        id: 'prog-node-verify',
        title: 'Vérification & Refactoring',
        role: 'Garantir la qualité',
        description:
          'Exécute lint, build et scénarios utilisateurs pour détecter toute régression.',
        keywords: ['Lint', 'Tests', 'Revue'],
        example: 'Corriger les dépendances d’un hook détectées par oxlint.',
      },
    ],
    relatedTopics: ['Algorithms', 'Programming Languages', 'JavaScript', 'Software engineering'],
    searchQuery: 'programming',
    fallbackQuery: 'coding',
  },

  'web-development': {
    slug: 'web-development',
    displayTitle: 'Développement Web',
    subtitle: 'HTML sémantique, CSS moderne, accessibilité WCAG et applications SPA',
    domainLabel: 'Développement web',
    axisId: 'web',
    level: 'Débutant → Avancé',
    estimatedDuration: '6–10 h',
    summary:
      'Le développement Web regroupe la création d’interfaces accessibles, rapides et responsives sur navigateur : sémantique HTML5, mise en page CSS Grid/Flexbox, requêtes HTTP/REST et architecture de composants.',
    keyConcepts: [
      {
        id: 'web-semantic',
        term: 'HTML sémantique & ARIA',
        summary:
          'Utiliser main, nav, article, button et Link au bon endroit pour le clavier et les lecteurs d’écran.',
      },
      {
        id: 'web-layout',
        term: 'CSS Grid, Flexbox & Tokens',
        summary:
          'Centraliser les variables de thème et adapter l’affichage du mobile 375 px au grand écran.',
      },
      {
        id: 'web-state',
        term: 'État & Routage client',
        summary:
          'Synchroniser l’URL (query params), le stockage local et les chargements asynchrones.',
      },
      {
        id: 'web-perf',
        term: 'Performance & Sécurité XSS',
        summary:
          'Code-splitting, images dimensionnées, sanitation SVG et gestion propre du cache.',
      },
    ],
    studySteps: [
      {
        id: 'web-step-1',
        title: 'Poser une structure HTML sémantique et hiérarchisée',
        detail:
          'Respecter un seul h1 par vue puis h2/h3 séquentiels, avec des labels explicites.',
      },
      {
        id: 'web-step-2',
        title: 'Construire un système CSS cohérent et responsive',
        detail:
          'Variables CSS, contrastes ≥ 4.5:1, cibles tactiles ≥ 44 px sur mobile.',
      },
      {
        id: 'web-step-3',
        title: 'Orchestrer données asynchrones et états UI',
        detail:
          'Toujours prévoir chargement (Spinner), erreur actionnable (Réessayer) et état vide.',
      },
      {
        id: 'web-step-4',
        title: 'Auditer accessibilité clavier et Core Web Vitals',
        detail:
          'Tester navigation Tab/Shift+Tab, :focus-visible et prefers-reduced-motion.',
      },
    ],
    pitfalls: [
      'Utiliser des <div> cliquables au lieu de <button> ou <Link>, cassant la navigation clavier.',
      'Oublier min-width: 0 sur les conteneurs flex/grid face aux textes longs sans espaces.',
      'Injecter du HTML ou SVG non nettoyé via dangerouslySetInnerHTML.',
    ],
    diagramNodes: [
      {
        id: 'web-node-dom',
        title: 'Structure & Accessibilité',
        role: 'Sémantique HTML',
        description:
          'Garantit la lisibilité par les navigateurs, moteurs de recherche et lecteurs d’écran.',
        keywords: ['Landmarks', 'ARIA', 'Focus'],
        example: 'Associer role="alert" aux messages d’erreur pour l’annonce vocale.',
      },
      {
        id: 'web-node-css',
        title: 'Design System & Layout',
        role: 'Rendu visuel',
        description:
          'Grilles fluides, tokens CSS et hiérarchie typographique adaptée à chaque écran.',
        keywords: ['Grid/Flex', 'Tokens', 'Responsive'],
        example: 'Passer de 4 colonnes desktop à 1 colonne propre sous 576 px.',
      },
      {
        id: 'web-node-js',
        title: 'Composants & État',
        role: 'Logique interactive',
        description:
          'Composants réutilisables, routage URL et flux de données descendant.',
        keywords: ['React', 'Router', 'Hooks'],
        example: 'Piloter les filtres via useSearchParams pour survivre à F5.',
      },
      {
        id: 'web-node-net',
        title: 'API & Résilience',
        role: 'Échanges réseau',
        description:
          'Cache intelligent, annulation des requêtes obsolètes et repli en cas d’erreur.',
        keywords: ['REST/JSON', 'Cache', 'AbortController'],
        example: 'Annuler la recherche précédente dès qu’un nouveau mot-clé est validé.',
      },
    ],
    relatedTopics: ['JavaScript', 'React', 'Computer networks', 'Software engineering'],
    searchQuery: 'web development',
    fallbackQuery: 'web',
  },

  databases: {
    slug: 'databases',
    displayTitle: 'Bases de données',
    subtitle: 'Modélisation relationnelle, SQL, indexation, transactions ACID et NoSQL',
    domainLabel: 'Bases de données',
    axisId: 'db',
    level: 'Fondamental → Avancé',
    estimatedDuration: '6–9 h',
    summary:
      'Les bases de données permettent de structurer, sécuriser et interroger durablement de grands volumes d’informations grâce aux modèles relationnels (SQL), aux index B-Tree et aux garanties transactionnelles.',
    keyConcepts: [
      {
        id: 'db-model',
        term: 'Modélisation & Normalisation',
        summary:
          'Clés primaires, clés étrangères et formes normales (1NF–3NF) pour éviter les anomalies.',
      },
      {
        id: 'db-sql',
        term: 'Requêtes SQL & Jointures',
        summary:
          'INNER/LEFT JOIN, agrégations GROUP BY et sous-requêtes lisibles et performantes.',
      },
      {
        id: 'db-index',
        term: 'Indexation & Plans d’exécution',
        summary:
          'Accélérer les recherches via index B-Tree ou hash en analysant EXPLAIN.',
      },
      {
        id: 'db-acid',
        term: 'Transactions ACID',
        summary:
          'Atomicité, Cohérence, Isolation et Durabilité pour protéger les écritures critiques.',
      },
    ],
    studySteps: [
      {
        id: 'db-step-1',
        title: 'Concevoir le schéma entité-association (MCD/MLD)',
        detail:
          'Identifier entités, cardinalités 1-N / N-N et tables de jonction.',
      },
      {
        id: 'db-step-2',
        title: 'Pratiquer SELECT, JOIN, GROUP BY et HAVING',
        detail:
          'Écrire des requêtes progressives sur des jeux de données réalistes.',
      },
      {
        id: 'db-step-3',
        title: 'Analyser les performances avec EXPLAIN',
        detail:
          'Repérer les scans séquentiels coûteux et poser les index pertinents.',
      },
      {
        id: 'db-step-4',
        title: 'Comparer SGBDR (PostgreSQL) et approches NoSQL',
        detail:
          'Choisir le bon moteur selon la structure des données et la cohérence exigée.',
      },
    ],
    pitfalls: [
      'Multiplier les requêtes en boucle (problème N+1) au lieu d’une jointure ou d’un lot.',
      'Indexer toutes les colonnes aveuglément, ralentissant chaque insertion et mise à jour.',
      'Concaténer des entrées utilisateur dans une requête SQL au lieu d’utiliser des paramètres préparés.',
    ],
    diagramNodes: [
      {
        id: 'db-node-schema',
        title: 'Schéma & Relations',
        role: 'Modèle de données',
        description:
          'Définit tables, types stricts, contraintes d’intégrité et clés étrangères.',
        keywords: ['PK / FK', '3NF', 'Contraintes'],
        example: 'Relier Étudiant (1,N) Inscription (N,1) Cours via une table dédiée.',
      },
      {
        id: 'db-node-query',
        title: 'Langage SQL',
        role: 'Interrogation déclarative',
        description:
          'Exprime ce que l’on veut obtenir (jointures, filtres, agrégats) sans coder la boucle.',
        keywords: ['JOIN', 'GROUP BY', 'CTE'],
        example: 'Calculer le top 5 des cours les plus consultés avec ORDER BY + LIMIT.',
      },
      {
        id: 'db-node-index',
        title: 'Stockage & Index',
        role: 'Performance lecture',
        description:
          'Structures B-Tree sur disque/mémoire pour retrouver une ligne en temps logarithmique.',
        keywords: ['B-Tree', 'EXPLAIN', 'Cardinale'],
        example: 'Un index composite (user_id, created_at) accélère l’historique récent.',
      },
      {
        id: 'db-node-acid',
        title: 'Transactions & Concurrence',
        role: 'Fiabilité',
        description:
          'Assure qu’un ensemble d’opérations réussit ou s’annule en bloc sans corruption.',
        keywords: ['ACID', 'Verrous', 'Rollback'],
        example: 'Débiter un compte et créditer l’autre dans une même transaction.',
      },
    ],
    relatedTopics: ['Computer science', 'Algorithms', 'Software engineering', 'Python'],
    searchQuery: 'databases',
    fallbackQuery: 'sql',
  },

  'computer-networks': {
    slug: 'computer-networks',
    displayTitle: 'Réseaux informatiques',
    subtitle: 'Modèle TCP/IP, DNS, HTTP/HTTPS, routage et sécurité des échanges',
    domainLabel: 'Réseaux informatiques',
    axisId: 'net',
    level: 'Fondamental → Intermédiaire',
    estimatedDuration: '5–8 h',
    summary:
      'Les réseaux informatiques orchestrent le transport fiable et sécurisé des données entre machines à travers les couches physique, IP, transport (TCP/UDP) et application (DNS, HTTP/TLS).',
    keyConcepts: [
      {
        id: 'net-layers',
        term: 'Encapsulation TCP/IP & OSI',
        summary:
          'Chaque couche ajoute son en-tête (Ethernet, IP, TCP, HTTP) pour séparer les responsabilités.',
      },
      {
        id: 'net-dns',
        term: 'Adressage IP, Sous-réseaux & DNS',
        summary:
          'Traduire un nom de domaine en adresse IPv4/IPv6 et router les paquets via masques CIDR.',
      },
      {
        id: 'net-tcp',
        term: 'TCP fiable vs UDP rapide',
        summary:
          'Poignée de main 3-way, contrôle de congestion et acquittements face au streaming temps réel.',
      },
      {
        id: 'net-http',
        term: 'HTTP/HTTPS, REST & TLS',
        summary:
          'Méthodes, codes de statut, cache HTTP et chiffrement de bout en bout par certificats.',
      },
    ],
    studySteps: [
      {
        id: 'net-step-1',
        title: 'Suivre le trajet complet d’une requête Web',
        detail:
          'Résolution DNS → connexion TCP → négociation TLS → requête/réponse HTTP.',
      },
      {
        id: 'net-step-2',
        title: 'Maîtriser IP, CIDR et tables de routage',
        detail:
          'Calculer plage d’adresses, masque de sous-réseau et passerelle par défaut.',
      },
      {
        id: 'net-step-3',
        title: 'Observer les trames et en-têtes HTTP',
        detail:
          'Utiliser l’onglet Réseau du navigateur pour inspecter statuts, latence et cache.',
      },
      {
        id: 'net-step-4',
        title: 'Intégrer les réflexes sécurité réseau',
        detail:
          'TLS, CORS, validation des en-têtes et protection contre les dépassements de délai.',
      },
    ],
    pitfalls: [
      'Confondre bande passante (débit maximal) et latence (temps d’aller-retour RTT).',
      'Oublier de configurer un timeout réseau, laissant l’interface bloquée indéfiniment.',
      'Mélanger erreur de résolution DNS, blocage pare-feu et erreur applicative HTTP 4xx/5xx.',
    ],
    diagramNodes: [
      {
        id: 'net-node-app',
        title: 'Couche Application',
        role: 'HTTP · DNS · TLS',
        description:
          'Traduit les noms de domaine (DNS) et transporte les ressources chiffrées (HTTPS).',
        keywords: ['HTTP/2', 'DNS', 'REST'],
        example: 'GET /works/OL15444205W.json renvoie un JSON 200 OK.',
      },
      {
        id: 'net-node-trans',
        title: 'Couche Transport',
        role: 'TCP · UDP · Ports',
        description:
          'Aiguille les flux vers les bons ports et assure la fiabilité ou la faible latence.',
        keywords: ['TCP 3-Way', 'UDP', 'Ports'],
        example: 'Port 443 pour HTTPS avec réémission des paquets perdus.',
      },
      {
        id: 'net-node-ip',
        title: 'Couche Internet / IP',
        role: 'Routage des paquets',
        description:
          'Achemine les paquets d’un réseau à l’autre grâce aux adresses IP et routeurs.',
        keywords: ['IPv4/IPv6', 'CIDR', 'Routage'],
        example: 'Chaque routeur consulte sa table pour choisir le saut suivant.',
      },
      {
        id: 'net-node-sec',
        title: 'Sécurité & Résilience',
        role: 'Chiffrement & Contrôle',
        description:
          'Protège intégrité et confidentialité via TLS, certificats, pare-feux et timeouts.',
        keywords: ['TLS 1.3', 'Certificats', 'Timeouts'],
        example: 'Axios timeout: 10000 ms évite les attentes infinies côté client.',
      },
    ],
    relatedTopics: ['Cybersecurity', 'Web development', 'Operating systems', 'Computer science'],
    searchQuery: 'computer networks',
    fallbackQuery: 'networking',
  },

  'artificial-intelligence': {
    slug: 'artificial-intelligence',
    displayTitle: 'Intelligence artificielle',
    subtitle: 'Apprentissage automatique, réseaux de neurones, LLM et évaluation rigoureuse',
    domainLabel: 'Intelligence artificielle',
    axisId: 'ai',
    level: 'Intermédiaire → Avancé',
    estimatedDuration: '7–11 h',
    summary:
      'L’intelligence artificielle regroupe les méthodes permettant à un système d’apprendre à partir de données, de raisonner sous incertitude et de générer ou classer des contenus avec des métriques mesurables.',
    keyConcepts: [
      {
        id: 'ai-ml',
        term: 'Apprentissage supervisé & non supervisé',
        summary:
          'Régression, classification, clustering et séparation stricte train / validation / test.',
      },
      {
        id: 'ai-nn',
        term: 'Réseaux de neurones & Transformers',
        summary:
          'Descente de gradient, rétropropagation et mécanismes d’attention pour texte et image.',
      },
      {
        id: 'ai-eval',
        term: 'Métriques & Surapprentissage',
        summary:
          'Détecter l’overfitting, équilibrer précision/rappel et valider hors échantillon.',
      },
      {
        id: 'ai-ethics',
        term: 'Fiabilité, Biais & Prompting',
        summary:
          'Vérifier les sorties (hallucinations), structurer les prompts et protéger les données.',
      },
    ],
    studySteps: [
      {
        id: 'ai-step-1',
        title: 'Consolider algèbre linéaire et probabilités',
        detail:
          'Vecteurs, matrices, produit scalaire, espérance et distributions.',
      },
      {
        id: 'ai-step-2',
        title: 'Maîtriser la préparation et la séparation des données',
        detail:
          'Nettoyage, normalisation et prévention des fuites de données (data leakage).',
      },
      {
        id: 'ai-step-3',
        title: 'Comparer modèles simples et réseaux profonds',
        detail:
          'Commencer par une baseline interprétable avant de complexifier l’architecture.',
      },
      {
        id: 'ai-step-4',
        title: 'Encadrer les LLM par schémas et garde-fous',
        detail:
          'Sorties JSON validées, gestion des erreurs API et vérification factuelle.',
      },
    ],
    pitfalls: [
      'Évaluer la performance d’un modèle sur les mêmes données que celles d’entraînement.',
      'Prendre la sortie d’un modèle génératif pour vérité absolue sans vérification.',
      'Négliger la qualité des données au profit d’un réglage excessif d’hyperparamètres.',
    ],
    diagramNodes: [
      {
        id: 'ai-node-data',
        title: 'Données & Features',
        role: 'Matière première',
        description:
          'Collecte, nettoyage, encodage et séparation train/test sans fuite d’information.',
        keywords: ['Datasets', 'Normalisation', 'Split'],
        example: 'Réserver 20 % des observations pour une évaluation finale neutre.',
      },
      {
        id: 'ai-node-train',
        title: 'Modèle & Optimisation',
        role: 'Apprentissage',
        description:
          'Ajuste les paramètres pour minimiser une fonction de perte sur les exemples.',
        keywords: ['Gradient', 'Loss', 'Transformers'],
        example: 'Ajuster les poids couche par couche lors de la rétropropagation.',
      },
      {
        id: 'ai-node-eval',
        title: 'Évaluation & Généralisation',
        role: 'Contrôle qualité',
        description:
          'Mesure précision, rappel, F1-score et détecte biais ou surapprentissage.',
        keywords: ['F1-Score', 'Overfitting', 'Validation'],
        example: 'Sur classes déséquilibrées, l’exactitude seule est trompeuse.',
      },
      {
        id: 'ai-node-deploy',
        title: 'Inférence & Garde-fous',
        role: 'Usage applicatif',
        description:
          'Intègre le modèle avec validation des sorties, quotas et repli déterministe.',
        keywords: ['Prompts', 'JSON Schema', 'Fallback'],
        example: 'Valider et nettoyer un SVG produit par l’IA via DOMParser.',
      },
    ],
    relatedTopics: ['Python', 'Mathematics', 'Algorithms', 'Computer science'],
    searchQuery: 'artificial intelligence',
    fallbackQuery: 'machine learning',
  },

  mathematics: {
    slug: 'mathematics',
    displayTitle: 'Mathématiques appliquées',
    subtitle: 'Logique discrète, algèbre linéaire, probabilités et raisonnement formel',
    domainLabel: 'Mathématiques',
    axisId: 'ai',
    level: 'Fondamental → Avancé',
    estimatedDuration: '6–10 h',
    summary:
      'Les mathématiques fournissent le langage formel de l’informatique : mathématiques discrètes pour les algorithmes et graphes, algèbre linéaire pour la 3D et l’IA, et probabilités pour l’analyse de données.',
    keyConcepts: [
      {
        id: 'math-discrete',
        term: 'Logique, Ensembles & Graphes',
        summary:
          'Quantificateurs, preuves par récurrence, combinatoire et relations d’ordre.',
      },
      {
        id: 'math-linear',
        term: 'Algèbre linéaire',
        summary:
          'Vecteurs, matrices, transformations linéaires et valeurs propres.',
      },
      {
        id: 'math-proba',
        term: 'Probabilités & Statistiques',
        summary:
          'Théorème de Bayes, variance, corrélation et intervalles de confiance.',
      },
      {
        id: 'math-calc',
        term: 'Analyse & Optimisation',
        summary:
          'Dérivées, gradients et recherche de minima pour les modèles numériques.',
      },
    ],
    studySteps: [
      {
        id: 'math-step-1',
        title: 'Maîtriser les preuves par récurrence et contraposée',
        detail:
          'Indispensable pour démontrer qu’un algorithme termine et donne le bon résultat.',
      },
      {
        id: 'math-step-2',
        title: 'Visualiser vecteurs et matrices géométriquement',
        detail:
          'Relier les calculs matriciels à des rotations, projections et mises à l’échelle.',
      },
      {
        id: 'math-step-3',
        title: 'Traduire des énoncés réels en probabilités conditionnelles',
        detail:
          'Appliquer Bayes et distinguer corrélation statistique et causalité.',
      },
      {
        id: 'math-step-4',
        title: 'Implémenter les formules par le code',
        detail:
          'Vérifier intuitivement chaque théorème avec de petits scripts Python ou JS.',
      },
    ],
    pitfalls: [
      'Appliquer des formules par cœur sans vérifier les hypothèses d’application.',
      'Confondre P(A|B) et P(B|A) dans les raisonnements probabilistes.',
      'Négliger les erreurs d’arrondi en virgule flottante dans les calculs numériques.',
    ],
    diagramNodes: [
      {
        id: 'math-node-logic',
        title: 'Mathématiques discrètes',
        role: 'Fondation informatique',
        description:
          'Logique, ensembles, dénombrement et théorie des graphes pour modéliser des systèmes finis.',
        keywords: ['Récurrence', 'Graphes', 'Combinatoire'],
        example: 'Compter les chemins possibles dans un graphe acyclique.',
      },
      {
        id: 'math-node-alg',
        title: 'Algèbre linéaire',
        role: 'Espaces & Transformations',
        description:
          'Manipule vecteurs et matrices utilisés en infographie, radar et apprentissage.',
        keywords: ['Matrices', 'Produit scalaire', 'Normes'],
        example: 'Projeter des coordonnées polaires sur un diagramme radar SVG.',
      },
      {
        id: 'math-node-prob',
        title: 'Probabilités & Stats',
        role: 'Modéliser l’incertitude',
        description:
          'Quantifie le hasard, la dispersion et la fiabilité des estimations.',
        keywords: ['Bayes', 'Espérance', 'Variance'],
        example: 'Estimer la probabilité réelle d’un test positif selon la prévalence.',
      },
      {
        id: 'math-node-opt',
        title: 'Calcul & Optimisation',
        role: 'Trouver l’optimum',
        description:
          'Utilise dérivées et gradients pour ajuster des modèles continus.',
        keywords: ['Dérivée', 'Gradient', 'Convergence'],
        example: 'Suivre la pente opposée au gradient pour minimiser une erreur.',
      },
    ],
    relatedTopics: ['Algorithms', 'Artificial intelligence', 'Computer science', 'Python'],
    searchQuery: 'mathematics',
    fallbackQuery: 'algebra',
  },

  algorithms: {
    slug: 'algorithms',
    displayTitle: 'Algorithmique & Structures de données',
    subtitle: 'Tris, parcours de graphes, programmation dynamique et analyse asymptotique',
    domainLabel: 'Algorithmique',
    axisId: 'algo',
    level: 'Intermédiaire → Avancé',
    estimatedDuration: '7–10 h',
    summary:
      'L’algorithmique conçoit des méthodes systématiques pour résoudre des problèmes efficacement en temps et en espace, en choisissant la structure de données adaptée à chaque contrainte.',
    keyConcepts: [
      {
        id: 'algo-bigo',
        term: 'Complexité temporelle & spatiale',
        summary:
          'Comparer O(1), O(log n), O(n), O(n log n) et O(n²) sur de grands jeux de données.',
      },
      {
        id: 'algo-structs',
        term: 'Structures linéaires & hiérarchiques',
        summary:
          'Piles, files, tables de hachage, tas binaires et arbres équilibrés.',
      },
      {
        id: 'algo-graphs',
        term: 'Parcours BFS / DFS & Plus court chemin',
        summary:
          'Explorer réseaux, dépendances et cartes avec files d’attente et Dijkstra.',
      },
      {
        id: 'algo-dp',
        term: 'Diviser pour régner & Programmation dynamique',
        summary:
          'Mémoïser les sous-problèmes chevauchants pour éviter les recalculs exponentiels.',
      },
    ],
    studySteps: [
      {
        id: 'algo-step-1',
        title: 'Savoir justifier la complexité d’une boucle ou récursion',
        detail:
          'Repérer boucles imbriquées, divisions par deux et appels récursifs.',
      },
      {
        id: 'algo-step-2',
        title: 'Choisir Map/Set avant les doubles boucles',
        detail:
          'Ramener une recherche ou déduplication de O(n²) à O(n).',
      },
      {
        id: 'algo-step-3',
        title: 'Coder à la main BFS, DFS et tri fusion',
        detail:
          'Visualiser l’état de la pile ou file à chaque étape sur un petit exemple.',
      },
      {
        id: 'algo-step-4',
        title: 'Identifier les sous-problèmes de programmation dynamique',
        detail:
          'Passer d’une récursion naïve à une table mémoïsée itérative.',
      },
    ],
    pitfalls: [
      'Confondre complexité dans le pire cas et complexité moyenne (ex. table de hachage).',
      'Oublier le cas d’arrêt d’une fonction récursive et provoquer un débordement de pile.',
      'Implémenter un algorithme complexe alors qu’un pré-tri ou un Set résout le problème.',
    ],
    diagramNodes: [
      {
        id: 'algo-node-struct',
        title: 'Structures de données',
        role: 'Accès rapide',
        description:
          'Map/Set pour O(1), tas pour les priorités, arbres et graphes pour les relations.',
        keywords: ['Map/Set', 'Heap', 'Graphe'],
        example: 'Dédoublonner une liste de sujets sans casse via un Set.',
      },
      {
        id: 'algo-node-sort',
        title: 'Tri & Recherche',
        role: 'Ordonner efficacement',
        description:
          'Tri fusion / quicksort en O(n log n) et recherche dichotomique en O(log n).',
        keywords: ['Binary Search', 'MergeSort', 'Diviser'],
        example: 'Diviser l’intervalle par 2 à chaque comparaison sur un tableau trié.',
      },
      {
        id: 'algo-node-graph',
        title: 'Parcours de graphes',
        role: 'Exploration & Chemins',
        description:
          'BFS pour la distance minimale non pondérée, DFS pour cycles et tri topologique.',
        keywords: ['BFS', 'DFS', 'Dijkstra'],
        example: 'Détecter l’ordre de compilation de modules interdépendants.',
      },
      {
        id: 'algo-node-dp',
        title: 'Optimisation & DP',
        role: 'Éliminer la redondance',
        description:
          'Stratégies gloutonnes et mémoïsation des sous-problèmes déjà résolus.',
        keywords: ['Mémoïsation', 'Glouton', 'Big-O'],
        example: 'Transformer Fibonacci O(2^n) en calcul linéaire O(n).',
      },
    ],
    relatedTopics: ['Computer science', 'Programming', 'Mathematics', 'Programming Languages'],
    searchQuery: 'algorithms',
    fallbackQuery: 'data structures',
  },

  python: {
    slug: 'python',
    displayTitle: 'Python',
    subtitle: 'Langage polyvalent : scripting, algorithmique, backend et science des données',
    domainLabel: 'Programmation Python',
    axisId: 'algo',
    level: 'Débutant → Avancé',
    estimatedDuration: '5–8 h',
    summary:
      'Python privilégie la lisibilité du code grâce à une syntaxe épurée et une bibliothèque standard très riche, tout en dominant la data science, l’automatisation et l’apprentissage automatique.',
    keyConcepts: [
      {
        id: 'py-data',
        term: 'Listes, Dictionnaires & Compréhensions',
        summary:
          'Construire et filtrer des collections de façon concise et expressive.',
      },
      {
        id: 'py-iter',
        term: 'Générateurs & Itérateurs',
        summary:
          'Traiter de grands flux paresseusement avec yield sans saturer la mémoire.',
      },
      {
        id: 'py-env',
        term: 'Environnements virtuels & Typage',
        summary:
          'Isoler les dépendances (venv) et documenter les contrats via type hints.',
      },
      {
        id: 'py-eco',
        term: 'Écosystème scientifique & Web',
        summary:
          'Bibliothèque standard, scripts d’automatisation, tests pytest et calcul numérique.',
      },
    ],
    studySteps: [
      {
        id: 'py-step-1',
        title: 'Maîtriser les structures natives (list, dict, set, tuple)',
        detail:
          'Connaître les opérations O(1) sur dict/set et le slicing sur les séquences.',
      },
      {
        id: 'py-step-2',
        title: 'Structurer ses scripts avec fonctions, classes et modules',
        detail:
          'Utiliser if __name__ == "__main__": et des gestionnaires de contexte with.',
      },
      {
        id: 'py-step-3',
        title: 'Ajouter des annotations de type et tests unitaires',
        detail:
          'Clarifier les signatures et fiabiliser les cas limites.',
      },
      {
        id: 'py-step-4',
        title: 'Explorer un domaine cible (automatisation, API ou Data)',
        detail:
          'Construire un petit projet de bout en bout.',
      },
    ],
    pitfalls: [
      'Utiliser une valeur mutable (ex. def f(x=[]):) comme argument par défaut d’une fonction.',
      'Modifier une liste pendant qu’on itère dessus avec for item in ma_liste.',
      'Installer des paquets globalement au lieu d’utiliser un environnement virtuel isolé.',
    ],
    diagramNodes: [
      {
        id: 'py-node-syntax',
        title: 'Syntaxe & Structures',
        role: 'Lisibilité',
        description:
          'Indentation sémantique, compréhensions et structures natives dict/set très rapides.',
        keywords: ['dict/set', 'Compréhension', 'PEP 8'],
        example: '[x * 2 for x in nums if x > 0] filtre et transforme en une passe.',
      },
      {
        id: 'py-node-iter',
        title: 'Protocoles & Générateurs',
        role: 'Sobriété mémoire',
        description:
          'Itération paresseuse (yield) et context managers (with) pour gérer les ressources.',
        keywords: ['yield', 'with', 'Itérateurs'],
        example: 'with open(...) garantit la fermeture automatique du fichier.',
      },
      {
        id: 'py-node-pkg',
        title: 'Modules & Environnements',
        role: 'Industrialisation',
        description:
          'Découpage en paquets, isolation venv et annotations de type.',
        keywords: ['venv', 'Type Hints', 'pytest'],
        example: 'def moyenne(notes: list[float]) -> float documente le contrat.',
      },
      {
        id: 'py-node-app',
        title: 'Domaines applicatifs',
        role: 'Polyvalence',
        description:
          'Automatisation, backends API, algorithmique et pipelines d’intelligence artificielle.',
        keywords: ['Scripting', 'Data', 'IA'],
        example: 'Prototyper un traitement de données puis exposer les résultats en JSON.',
      },
    ],
    relatedTopics: ['Programming Languages', 'Artificial intelligence', 'Algorithms', 'Programming'],
    searchQuery: 'python programming',
    fallbackQuery: 'python',
  },

  react: {
    slug: 'react',
    displayTitle: 'React & Interfaces modernes',
    subtitle: 'Composants fonctionnels, flux de données déclaratif, hooks et performance',
    domainLabel: 'Web & React',
    axisId: 'web',
    level: 'Intermédiaire',
    estimatedDuration: '6–9 h',
    summary:
      'React modélise l’interface utilisateur comme une fonction pure de l’état : composants composables, props descendantes, hooks d’état/effets et mise à jour ciblée du DOM.',
    keyConcepts: [
      {
        id: 'react-comp',
        term: 'Composants & Props descendantes',
        summary:
          'Découper l’interface en briques réutilisables recevant données et callbacks par props.',
      },
      {
        id: 'react-state',
        term: 'État immuable & Dérivation',
        summary:
          'Dériver ce qui est calculable pendant le rendu plutôt que dupliquer des états.',
      },
      {
        id: 'react-effects',
        term: 'useEffect & Nettoyage',
        summary:
          'Synchroniser avec les systèmes externes (API, listeners) et annuler via AbortController.',
      },
      {
        id: 'react-keys',
        term: 'Clés stables & Routage',
        summary:
          'Identifier chaque élément de liste par un ID unique et gérer les transitions sans rechargement.',
      },
    ],
    studySteps: [
      {
        id: 'react-step-1',
        title: 'Penser en arbre de composants et flux unidirectionnel',
        detail:
          'Remonter l’état partagé au plus proche ancêtre commun (Lifting State Up).',
      },
      {
        id: 'react-step-2',
        title: 'Maîtriser les mises à jour fonctionnelles et immuables',
        detail:
          'setItems((prev) => [...prev, item]) et création de nouvelles références.',
      },
      {
        id: 'react-step-3',
        title: 'Sécuriser les effets asynchrones',
        detail:
          'Tableaux de dépendances exacts et fonction de nettoyage return () => controller.abort().',
      },
      {
        id: 'react-step-4',
        title: 'Optimiser rendu, code-splitting et accessibilité',
        detail:
          'React.lazy, Suspense, useId() pour SVG et attributs ARIA.',
      },
    ],
    pitfalls: [
      'Utiliser l’index de tableau comme key={} dans une liste dynamique ou filtrable.',
      'Copier des props ou paramètres d’URL dans un useState + useEffect redondant.',
      'Déclarer un composant à l’intérieur d’un autre composant, réinitialisant son état à chaque rendu.',
    ],
    diagramNodes: [
      {
        id: 'react-node-jsx',
        title: 'JSX & Composition',
        role: 'Vue déclarative',
        description:
          'Décrit l’interface attendue en fonction des props sans manipuler le DOM manuellement.',
        keywords: ['Props', 'Children', 'Keys'],
        example: '<ResourceCard key={item.id} resource={item} />.',
      },
      {
        id: 'react-node-state',
        title: 'useState & Dérivation',
        role: 'Données réactives',
        description:
          'Stocke l’état minimal et calcule les valeurs dérivées directement au rendu.',
        keywords: ['Immutabilité', 'Derived State', 'useId'],
        example: 'Calculer filteredList pendant le rendu au lieu d’un second state.',
      },
      {
        id: 'react-node-effect',
        title: 'useEffect & Cycle externe',
        role: 'Synchronisation',
        description:
          'Déclenche requêtes Open Library ou abonnements avec nettoyage propre au démontage.',
        keywords: ['Deps exacts', 'AbortController', 'Cleanup'],
        example: 'Annuler l’appel réseau précédent si le sujet URL change.',
      },
      {
        id: 'react-node-router',
        title: 'Routage & Expérience SPA',
        role: 'Navigation fluide',
        description:
          'Gère routes, paramètres URL et lazy loading sans recharger la page.',
        keywords: ['useSearchParams', 'Link', 'Suspense'],
        example: 'Afficher la vue sujet via /ressources?fiche=... dans les 6 routes.',
      },
    ],
    relatedTopics: ['JavaScript', 'Web development', 'Software engineering', 'Computer science'],
    searchQuery: 'react javascript',
    fallbackQuery: 'javascript',
  },

  'operating-systems': {
    slug: 'operating-systems',
    displayTitle: "Systèmes d'exploitation",
    subtitle: 'Processus, threads, mémoire virtuelle, systèmes de fichiers et Linux',
    domainLabel: 'Systèmes & OS',
    axisId: 'sys',
    level: 'Intermédiaire → Avancé',
    estimatedDuration: '6–10 h',
    summary:
      "Le système d'exploitation joue le rôle de chef d'orchestre entre le matériel et les programmes : il alloue le temps processeur, isole la mémoire virtuelle et gère les fichiers et périphériques.",
    keyConcepts: [
      {
        id: 'os-proc',
        term: 'Processus, Threads & Ordonnancement',
        summary:
          'Partager le CPU entre tâches concurrentes via changements de contexte.',
      },
      {
        id: 'os-mem',
        term: 'Mémoire virtuelle & Pagination',
        summary:
          'Isoler l’espace d’adressage de chaque programme grâce à la MMU et aux tables de pages.',
      },
      {
        id: 'os-sync',
        term: 'Synchronisation & Interblocages',
        summary:
          'Mutex, sémaphores et prévention des deadlocks en programmation concurrente.',
      },
      {
        id: 'os-fs',
        term: 'Systèmes de fichiers & Permissions',
        summary:
          'Inodes, descripteurs de fichiers, droits POSIX et appels système.',
      },
    ],
    studySteps: [
      {
        id: 'os-step-1',
        title: 'Distinguer mode noyau et mode utilisateur',
        detail:
          'Comprendre le rôle des appels système (syscalls) et la protection matérielle.',
      },
      {
        id: 'os-step-2',
        title: 'Visualiser pile, tas et pagination mémoire',
        detail:
          'Comprendre comment une adresse virtuelle est traduite en adresse physique.',
      },
      {
        id: 'os-step-3',
        title: 'Pratiquer le shell Linux et la gestion de processus',
        detail:
          'ps, top, signaux, redirections, pipes et permissions chmod/chown.',
      },
      {
        id: 'os-step-4',
        title: 'Expérimenter threads et conditions de course',
        detail:
          'Identifier et protéger les sections critiques.',
      },
    ],
    pitfalls: [
      'Confondre parallélisme (exécution simultanée multi-cœurs) et concurrence (entrelacement).',
      'Acquérir plusieurs verrous dans des ordres différents et créer un interblocage (deadlock).',
      'Ignorer le coût des changements de contexte et des défauts de page disque.',
    ],
    diagramNodes: [
      {
        id: 'os-node-cpu',
        title: 'Ordonnanceur & Processus',
        role: 'Partage CPU',
        description:
          'Décide quel thread ou processus s’exécute sur chaque cœur à un instant donné.',
        keywords: ['Scheduler', 'Threads', 'Context Switch'],
        example: 'Préempter un calcul long pour garder l’interface fluide.',
      },
      {
        id: 'os-node-mem',
        title: 'Mémoire virtuelle',
        role: 'Isolation & Sécurité',
        description:
          'Fournit à chaque processus un espace privé mappé sur la RAM physique par pages.',
        keywords: ['MMU', 'Pages', 'Swap'],
        example: 'Un processus ne peut pas lire la mémoire d’un autre processus.',
      },
      {
        id: 'os-node-io',
        title: 'Fichiers & Périphériques',
        role: 'Persistance & Flux',
        description:
          'Unifie disques, sockets et terminaux derrière des descripteurs de fichiers.',
        keywords: ['Inodes', 'Descripteurs', 'Cache'],
        example: 'Le cache de pages accélère les relectures de fichiers fréquents.',
      },
      {
        id: 'os-node-sync',
        title: 'Concurrence & IPC',
        role: 'Coordination',
        description:
          'Pipes, sockets et verrous permettent aux tâches de communiquer sans corruption.',
        keywords: ['Mutex', 'Signaux', 'Pipes'],
        example: 'Protéger une ressource partagée contre deux écritures simultanées.',
      },
    ],
    relatedTopics: ['Computer science', 'Computer networks', 'Cybersecurity', 'Programming'],
    searchQuery: 'operating systems',
    fallbackQuery: 'linux',
  },

  'software-engineering': {
    slug: 'software-engineering',
    displayTitle: 'Génie logiciel',
    subtitle: 'Architecture modulaire, patrons de conception, tests et qualité continue',
    domainLabel: 'Génie logiciel',
    axisId: 'sys',
    level: 'Intermédiaire → Avancé',
    estimatedDuration: '6–9 h',
    summary:
      'Le génie logiciel rassemble les méthodes d’architecture, de spécification, de test et de collaboration permettant de livrer des logiciels fiables, compréhensibles et évolutifs dans le temps.',
    keyConcepts: [
      {
        id: 'se-arch',
        term: 'Séparation des responsabilités',
        summary:
          'Isoler présentation, logique métier, services API et persistance pour limiter le couplage.',
      },
      {
        id: 'se-tests',
        term: 'Pyramide de tests & Lint',
        summary:
          'Tests unitaires, d’intégration, E2E et analyse statique pour prévenir les régressions.',
      },
      {
        id: 'se-git',
        term: 'Gestion de version & Revues',
        summary:
          'Commits atomiques, branches propres et revues de code centrées sur les risques.',
      },
      {
        id: 'se-docs',
        term: 'Contrats & Documentation',
        summary:
          'Cahier des charges, ADR et interfaces stables partagées entre équipes.',
      },
    ],
    studySteps: [
      {
        id: 'se-step-1',
        title: 'Définir architecture et contrats avant de coder',
        detail:
          'Établir les frontières entre composants, services et formats de données.',
      },
      {
        id: 'se-step-2',
        title: 'Appliquer les principes de cohésion et faible couplage',
        detail:
          'Chaque module doit pouvoir être compris et testé indépendamment.',
      },
      {
        id: 'se-step-3',
        title: 'Automatiser qualité statique et scénarios critiques',
        detail:
          'Linter zéro warning, build propre et vérification bout en bout.',
      },
      {
        id: 'se-step-4',
        title: 'Documenter les décisions et limites connues',
        detail:
          'Faciliter la maintenance et la reprise par d’autres développeurs.',
      },
    ],
    pitfalls: [
      'Sur-architecturer un petit projet avec des abstractions inutiles avant d’en avoir besoin.',
      'Mélanger logique d’appel réseau, transformation de données et rendu UI dans un seul bloc.',
      'Livrer sans vérifier le build final ni les parcours d’erreur.',
    ],
    diagramNodes: [
      {
        id: 'se-node-spec',
        title: 'Cahier & Architecture',
        role: 'Vision système',
        description:
          'Aligne exigences fonctionnelles, contraintes techniques et découpage des dossiers.',
        keywords: ['Contraintes', 'Couches', 'Contrats'],
        example: 'Respecter strictement les 6 routes et l’organisation src/.',
      },
      {
        id: 'se-node-mod',
        title: 'Modularité & Patterns',
        role: 'Maintenabilité',
        description:
          'Encapsule la complexité dans des modules cohérents et réutilisables.',
        keywords: ['Cohésion', 'Faible couplage', 'Pureté'],
        example: 'Séparer subjectBuilder.js du composant React SubjectDetailView.',
      },
      {
        id: 'se-node-qa',
        title: 'Tests & Analyse statique',
        role: 'Fiabilité',
        description:
          'Vérifie hooks, dépendances, types de données et comportements aux bornes.',
        keywords: ['Oxlint', 'Build', 'E2E'],
        example: 'Vérifier 0 erreur oxlint et le rendu de chaque sujet Open Library.',
      },
      {
        id: 'se-node-ops',
        title: 'Livraison & Évolution',
        role: 'Pérennité',
        description:
          'Historique Git lisible, documentation claire et refactoring maîtrisé.',
        keywords: ['Git', 'Walkthrough', 'Maintenance'],
        example: 'Préparer des modifications ciblées et vérifiables étape par étape.',
      },
    ],
    relatedTopics: ['Computer science', 'Programming', 'Web development', 'Databases'],
    searchQuery: 'software engineering',
    fallbackQuery: 'software',
  },

  cybersecurity: {
    slug: 'cybersecurity',
    displayTitle: 'Cybersécurité',
    subtitle: 'Sécurité applicative OWASP, cryptographie, authentification et défense',
    domainLabel: 'Réseaux & Sécurité',
    axisId: 'net',
    level: 'Intermédiaire → Avancé',
    estimatedDuration: '6–9 h',
    summary:
      'La cybersécurité protège la confidentialité, l’intégrité et la disponibilité des systèmes : prévention des injections (XSS/SQLi), chiffrement moderne, principe du moindre privilège et durcissement.',
    keyConcepts: [
      {
        id: 'sec-cia',
        term: 'Triade CIA & Moindre privilège',
        summary:
          'Confidentialité, Intégrité, Disponibilité et limitation stricte des droits d’accès.',
      },
      {
        id: 'sec-owasp',
        term: 'Prévention XSS & Injections',
        summary:
          'Échapper/assainir toute donnée non fiable, notamment SVG, HTML et requêtes.',
      },
      {
        id: 'sec-crypto',
        term: 'Cryptographie appliquée',
        summary:
          'Hachage robuste, chiffrement symétrique/asymétrique et signatures numériques.',
      },
      {
        id: 'sec-secrets',
        term: 'Gestion des secrets & En-têtes',
        summary:
          'Ne jamais exposer de clés dans le dépôt et durcir CSP / CORS / HTTPS.',
      },
    ],
    studySteps: [
      {
        id: 'sec-step-1',
        title: 'Cartographier la surface d’attaque d’une application',
        detail:
          'Identifier toutes les entrées externes : formulaires, URL, API tierces, localStorage.',
      },
      {
        id: 'sec-step-2',
        title: 'Appliquer la défense en profondeur sur les rendus',
        detail:
          'Échappement XML/HTML, DOMParser pour les SVG, et balises <img> isolées.',
      },
      {
        id: 'sec-step-3',
        title: 'Comprendre TLS, hachage et authentification',
        detail:
          'Distinguer chiffrement réversible, hachage irréversible et signature.',
      },
      {
        id: 'sec-step-4',
        title: 'Auditer régulièrement dépendances et code',
        detail:
          'Vérifier absence de secrets codés en dur et gestion sûre des erreurs.',
      },
    ],
    pitfalls: [
      'Confondre encodage (Base64, URL) avec du chiffrement sécurisé.',
      'Rendre du HTML ou SVG reçu d’une API externe directement dans le DOM.',
      'Commiter des clés API ou jetons privés dans les fichiers sources.',
    ],
    diagramNodes: [
      {
        id: 'sec-node-input',
        title: 'Validation & Assainissement',
        role: 'Périmètre d’entrée',
        description:
          'Nettoie paramètres d’URL, payloads API et SVG avant tout traitement ou rendu.',
        keywords: ['XSS', 'Sanitization', 'DOMParser'],
        example: 'sanitizeSvgMarkup supprime <script>, <foreignObject> et on*.',
      },
      {
        id: 'sec-node-crypto',
        title: 'Chiffrement & Intégrité',
        role: 'Protection des données',
        description:
          'Garantit la confidentialité en transit (TLS) et l’authenticité des échanges.',
        keywords: ['HTTPS', 'TLS', 'Hachage'],
        example: 'Toutes les requêtes Open Library passent en HTTPS chiffré.',
      },
      {
        id: 'sec-node-auth',
        title: 'Contrôle d’accès & Secrets',
        role: 'Moindre privilège',
        description:
          'Protège clés API via variables d’environnement locales et limite les permissions.',
        keywords: ['.env.local', 'Least Privilege', 'Tokens'],
        example: 'Ne jamais écrire ni afficher une clé API dans le code source.',
      },
      {
        id: 'sec-node-audit',
        title: 'Audit & Résilience',
        role: 'Vérification continue',
        description:
          'Détecte comportements anormaux, erreurs silencieuses et vulnérabilités connues.',
        keywords: ['OWASP', 'Code Review', 'Robustesse'],
        example: 'Vérifier les bornes numériques et schémas localStorage au chargement.',
      },
    ],
    relatedTopics: ['Computer networks', 'Operating systems', 'Web development', 'Computer science'],
    searchQuery: 'computer security',
    fallbackQuery: 'security',
  },

  compilers: {
    slug: 'compilers',
    displayTitle: 'Compilateurs & Interpréteurs',
    subtitle: 'Analyse lexicale, grammaires, AST, optimisation et génération de code',
    domainLabel: 'Langages & Compilation',
    axisId: 'algo',
    level: 'Avancé',
    estimatedDuration: '8–12 h',
    summary:
      'Un compilateur traduit un langage source humain vers un format exécutable optimisé en enchaînant analyse lexicale, syntaxique, vérification de types, représentations intermédiaires et génération de code.',
    keyConcepts: [
      {
        id: 'comp-lex',
        term: 'Lexer & Automates finis',
        summary:
          'Transformer une suite de caractères en flux structuré de jetons typés.',
      },
      {
        id: 'comp-parse',
        term: 'Parser & Arbre syntaxique (AST)',
        summary:
          'Appliquer une grammaire hors-contexte pour bâtir la hiérarchie des expressions.',
      },
      {
        id: 'comp-ir',
        term: 'Analyse sémantique & IR',
        summary:
          'Contrôler les types et produire une représentation intermédiaire indépendante de la cible.',
      },
      {
        id: 'comp-opt',
        term: 'Optimisations & Code cible',
        summary:
          'Élimination de code mort, pliage de constantes et allocation des registres.',
      },
    ],
    studySteps: [
      {
        id: 'comp-step-1',
        title: 'Écrire un analyseur lexical simple',
        detail:
          'Reconnaître nombres, identifiants, opérateurs et mots-clés avec positions.',
      },
      {
        id: 'comp-step-2',
        title: 'Implémenter un parser récursif descendant',
        detail:
          'Gérer la priorité des opérateurs et construire un AST propre.',
      },
      {
        id: 'comp-step-3',
        title: 'Ajouter un évaluateur ou vérificateur de types',
        detail:
          'Parcourir l’AST pour détecter erreurs de portée et incompatibilités.',
      },
      {
        id: 'comp-step-4',
        title: 'Appliquer une passe d’optimisation simple',
        detail:
          'Constant folding (2 + 3 → 5) avant génération ou exécution.',
      },
    ],
    pitfalls: [
      'Autoriser une récursion à gauche directe dans un parser descendant naïf.',
      'Mélanger logique d’analyse syntaxique et exécution directe sans AST intermédiaire.',
      'Produire des messages d’erreur cryptiques sans numéro de ligne ni colonne.',
    ],
    diagramNodes: [
      {
        id: 'comp-node-lex',
        title: '1. Lexer',
        role: 'Caractères → Tokens',
        description: 'Regroupe les caractères en jetons identifiés (mots-clés, littéraux).',
        keywords: ['Regex', 'DFA', 'Tokens'],
        example: '"let x = 42" → [LET, IDENT(x), EQ, INT(42)].',
      },
      {
        id: 'comp-node-parse',
        title: '2. Parser',
        role: 'Tokens → AST',
        description: 'Vérifie la grammaire et construit l’arbre syntaxique abstrait.',
        keywords: ['LL(k)', 'AST', 'Priorité'],
        example: 'Respecter la priorité de * sur + dans l’arbre.',
      },
      {
        id: 'comp-node-sem',
        title: '3. Sémantique & IR',
        role: 'Contrôle & Simplification',
        description: 'Valide les types, résout les portées et abaisse vers une IR.',
        keywords: ['Table des symboles', 'Types', 'IR'],
        example: 'Signaler une variable utilisée avant déclaration.',
      },
      {
        id: 'comp-node-gen',
        title: '4. Optimisation & Émission',
        role: 'Code machine / Bytecode',
        description: 'Optimise l’IR puis génère des instructions rapides pour la cible.',
        keywords: ['Constant Folding', 'Registres', 'Bytecode'],
        example: 'Simplifier 10 * 60 en 600 dès la compilation.',
      },
    ],
    relatedTopics: ['Programming Languages', 'Algorithms', 'Computer science', 'Operating systems'],
    searchQuery: 'compilers',
    fallbackQuery: 'programming languages',
  },
}

export const CURATED_SUBJECTS = Object.fromEntries(
  Object.entries(BASE_CURATED_SUBJECTS).map(([slug, base]) => [
    slug,
    { ...base, ...(CURATED_SUBJECT_COURSES[slug] || {}) },
  ]),
)

// Table d'alias O(1) associant les descripteurs Open Library / LCSH et variantes courantes
// aux clés canoniques de CURATED_SUBJECTS (clés strictement en minuscules ASCII sans accents).
const ALIAS_ENTRIES = [
  // Computer science & Général
  ['computer science', 'computer-science'],
  ['computer sciences', 'computer-science'],
  ['informatique', 'computer-science'],
  ['science informatique', 'computer-science'],
  ['computing', 'computer-science'],
  ['electronic data processing', 'computer-science'],
  ['computer science study and teaching', 'computer-science'],
  ['general', 'computer-science'],
  ['informatique generale', 'computer-science'],
  ['informatique & generalites', 'computer-science'],

  // JavaScript (y compris forme LCSH exacte de la capture utilisateur)
  ['javascript', 'javascript'],
  ['js', 'javascript'],
  ['ecmascript', 'javascript'],
  ['javascript (computer program language)', 'javascript'],
  ['javascript (langage de programmation)', 'javascript'],
  ['javascript computer program language', 'javascript'],
  ['client-side scripting', 'javascript'],
  ['node.js', 'javascript'],
  ['nodejs', 'javascript'],
  ['javascript & web', 'javascript'],

  // Programming Languages
  ['programming languages', 'programming-languages'],
  ['programming language', 'programming-languages'],
  ['langages de programmation', 'programming-languages'],
  ['langage de programmation', 'programming-languages'],
  ['programming languages (electronic computers)', 'programming-languages'],
  ['computer languages', 'programming-languages'],
  ['functional programming', 'programming-languages'],

  // Programming
  ['programming', 'programming'],
  ['computer programming', 'programming'],
  ['programmation', 'programming'],
  ['programmation logicielle', 'programming'],
  ['coding', 'programming'],
  ['structured programming', 'programming'],
  ['object-oriented programming', 'programming'],
  ['object-oriented programming (computer science)', 'programming'],
  ['computer programming (electronic computers)', 'programming'],

  // Web development
  ['web development', 'web-development'],
  ['web site development', 'web-development'],
  ['web programming', 'web-development'],
  ['web design', 'web-development'],
  ['web sites design', 'web-development'],
  ['developpement web', 'web-development'],
  ['internet programming', 'web-development'],
  ['web', 'web-development'],
  ['web & interfaces', 'web-development'],
  ['html', 'web-development'],
  ['html5', 'web-development'],
  ['css', 'web-development'],
  ['css3', 'web-development'],
  ['front-end', 'web-development'],
  ['frontend', 'web-development'],

  // Databases
  ['databases', 'databases'],
  ['database', 'databases'],
  ['database management', 'databases'],
  ['database design', 'databases'],
  ['relational databases', 'databases'],
  ['bases de donnees', 'databases'],
  ['base de donnees', 'databases'],
  ['bdd', 'databases'],
  ['donnees & modelisation', 'databases'],
  ['sql', 'databases'],
  ['sql (computer program language)', 'databases'],
  ['nosql', 'databases'],
  ['mysql', 'databases'],
  ['postgresql', 'databases'],

  // Computer networks
  ['computer networks', 'computer-networks'],
  ['computer network', 'computer-networks'],
  ['networking', 'computer-networks'],
  ['reseaux informatiques', 'computer-networks'],
  ['reseaux', 'computer-networks'],
  ['reseaux & secu', 'computer-networks'],
  ['reseaux & securite', 'computer-networks'],
  ['internet', 'computer-networks'],
  ['tcp/ip', 'computer-networks'],
  ['network protocols', 'computer-networks'],
  ['data transmission systems', 'computer-networks'],

  // Artificial intelligence
  ['artificial intelligence', 'artificial-intelligence'],
  ['intelligence artificielle', 'artificial-intelligence'],
  ['ia', 'artificial-intelligence'],
  ['ia & data', 'artificial-intelligence'],
  ['ia/data', 'artificial-intelligence'],
  ['ia-data', 'artificial-intelligence'],
  ['ia, data & mathematiques', 'artificial-intelligence'],
  ['machine learning', 'artificial-intelligence'],
  ['deep learning', 'artificial-intelligence'],
  ['neural networks', 'artificial-intelligence'],
  ['neural networks (computer science)', 'artificial-intelligence'],
  ['natural language processing', 'artificial-intelligence'],
  ['data science', 'artificial-intelligence'],

  // Mathematics
  ['mathematics', 'mathematics'],
  ['mathematiques', 'mathematics'],
  ['mathematiques appliquees', 'mathematics'],
  ['discrete mathematics', 'mathematics'],
  ['applied mathematics', 'mathematics'],
  ['linear algebra', 'mathematics'],
  ['probability', 'mathematics'],
  ['statistics', 'mathematics'],

  // Algorithms
  ['algorithms', 'algorithms'],
  ['algorithm', 'algorithms'],
  ['computer algorithms', 'algorithms'],
  ['algorithmique', 'algorithms'],
  ['algorithmique & structures de donnees', 'algorithms'],
  ['algorithmes', 'algorithms'],
  ['algo', 'algorithms'],
  ['algo & code', 'algorithms'],
  ['data structures', 'algorithms'],
  ['data structures (computer science)', 'algorithms'],
  ['graph theory', 'algorithms'],

  // Python
  ['python', 'python'],
  ['python (computer program language)', 'python'],
  ['python programming', 'python'],
  ['programmation python', 'python'],

  // React
  ['react', 'react'],
  ['reactjs', 'react'],
  ['react.js', 'react'],
  ['react (javascript library)', 'react'],
  ['react & interfaces modernes', 'react'],
  ['web & react', 'react'],

  // Operating systems
  ['operating systems', 'operating-systems'],
  ['operating system', 'operating-systems'],
  ['operating systems (computers)', 'operating-systems'],
  ['systemes d exploitation', 'operating-systems'],
  ["systemes d'exploitation", 'operating-systems'],
  ['systemes & git', 'operating-systems'],
  ['systemes', 'operating-systems'],
  ['systemes & os', 'operating-systems'],
  ['linux', 'operating-systems'],
  ['unix', 'operating-systems'],

  // Software engineering
  ['software engineering', 'software-engineering'],
  ['software development', 'software-engineering'],
  ['software architecture', 'software-engineering'],
  ['genie logiciel', 'software-engineering'],
  ['computer software development', 'software-engineering'],
  ['agile software development', 'software-engineering'],
  ['git', 'software-engineering'],

  // Cybersecurity
  ['cybersecurity', 'cybersecurity'],
  ['computer security', 'cybersecurity'],
  ['network security', 'cybersecurity'],
  ['information security', 'cybersecurity'],
  ['cryptography', 'cybersecurity'],
  ['securite informatique', 'cybersecurity'],
  ['cybersecurite', 'cybersecurity'],

  // Compilers
  ['compilers', 'compilers'],
  ['compilers (computer programs)', 'compilers'],
  ['compilateurs & interpreteurs', 'compilers'],
  ['interpreters', 'compilers'],
  ['parsing', 'compilers'],
]

export const SUBJECT_ALIAS_MAP = new Map(ALIAS_ENTRIES)
