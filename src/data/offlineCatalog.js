// Catalogue de secours affiché quand Open Library ne répond pas (panne, réseau bloqué).
// Ce sont de vrais ouvrages : chaque identifiant /works/ est celui d'Open Library, relevé sur
// Wikidata (propriété P648 « Open Library ID ») ou déjà vérifié dans l'application.
// Les documents ont la même forme que ceux de l'API (key, title, author_name, …), ce qui permet
// de les passer à normalizeResource sans traitement particulier.
// `subject` contient les valeurs de domaine (DOMAINS) puis quelques mots-clés pour la recherche.
// `description` est un court résumé en français, affiché sur la fiche détaillée pendant une panne.

function book(id, title, authors, year, subject, description, coverId) {
  return {
    key: `/works/${id}`,
    title,
    author_name: authors,
    first_publish_year: year,
    ...(coverId ? { cover_i: coverId } : {}),
    subject,
    description,
  }
}

const OFFLINE_DOCS = [
  // ── Programmation ──────────────────────────────────────────────────────────
  book('OL4617640W', 'The C Programming Language', ['Brian W. Kernighan', 'Dennis M. Ritchie'], 1978,
    ['programming', 'C', 'langage C'],
    'La référence du langage C écrite par ses créateurs : types, pointeurs, structures et bibliothèque standard.',
    6684943),
  book('OL3267304W', 'Structure and Interpretation of Computer Programs', ['Harold Abelson', 'Gerald Jay Sussman'], 1984,
    ['programming', 'Lisp', 'Scheme', 'abstraction'],
    'Cours du MIT qui enseigne la programmation par l’abstraction, avec le langage Scheme.'),
  book('OL4781294W', 'Introduction to Algorithms', ['Thomas H. Cormen', 'Charles E. Leiserson', 'Ronald L. Rivest', 'Clifford Stein'], 1990,
    ['programming', 'mathematics', 'algorithmes', 'structures de données'],
    'Le manuel de référence en algorithmique : tri, graphes, programmation dynamique et analyse de complexité.'),
  book('OL2677499W', 'The Algorithm Design Manual', ['Steven S. Skiena'], 1997,
    ['programming', 'algorithmes'],
    'Guide pratique pour concevoir des algorithmes, avec un catalogue de problèmes classiques et de solutions.'),
  book('OL2589587W', 'Algorithms + Data Structures = Programs', ['Niklaus Wirth'], 1976,
    ['programming', 'algorithmes', 'structures de données', 'Pascal'],
    'Classique du créateur de Pascal sur le lien entre structures de données et algorithmes.'),
  book('OL8021453W', 'Programming Pearls', ['Jon Bentley'], 1986,
    ['programming', 'algorithmes'],
    'Courts essais sur la résolution de problèmes de programmation, l’efficacité et la clarté du code.'),
  book('OL17618370W', 'Clean Code', ['Robert C. Martin'], 2008,
    ['programming', 'génie logiciel', 'qualité du code'],
    'Règles et exemples pour écrire un code lisible : nommage, fonctions courtes, tests et refactorisation.'),
  book('OL19809141W', 'Clean Architecture', ['Robert C. Martin'], 2017,
    ['programming', 'génie logiciel', 'architecture'],
    'Principes pour organiser une application en couches indépendantes, faciles à tester et à faire évoluer.'),
  book('OL5748544W', 'The Pragmatic Programmer', ['Andrew Hunt', 'David Thomas'], 1999,
    ['programming', 'génie logiciel'],
    'Conseils concrets pour progresser comme développeur : automatiser, tester, éviter la duplication.'),
  book('OL2722063W', 'Code Complete', ['Steve McConnell'], 1993,
    ['programming', 'génie logiciel'],
    'Guide complet de la construction du logiciel, de la conception d’une routine jusqu’au débogage.'),
  book('OL18031766W', 'Design Patterns', ['Erich Gamma', 'Richard Helm', 'Ralph Johnson', 'John Vlissides'], 1994,
    ['programming', 'patrons de conception', 'objet'],
    'Le catalogue des 23 patrons de conception orientée objet, comme Observateur, Fabrique ou Stratégie.'),
  book('OL3510570W', 'The Mythical Man-Month', ['Frederick P. Brooks'], 1975,
    ['programming', 'gestion de projet', 'génie logiciel'],
    'Essais sur la gestion des projets logiciels, dont la célèbre loi de Brooks sur les retards.'),
  book('OL16420058W', 'Continuous Delivery', ['Jez Humble', 'David Farley'], 2010,
    ['programming', 'génie logiciel', 'DevOps', 'déploiement'],
    'Comment livrer un logiciel de façon fiable et fréquente grâce à l’automatisation des tests et du déploiement.'),
  book('OL25800047W', 'Modern Software Engineering', ['David Farley'], 2021,
    ['programming', 'génie logiciel'],
    'Une approche du génie logiciel fondée sur l’expérimentation, le retour rapide et la gestion de la complexité.'),
  book('OL20665262W', 'The Art of Computer Programming', ['Donald E. Knuth'], 1968,
    ['programming', 'mathematics', 'algorithmes'],
    'L’œuvre monumentale de Knuth sur les algorithmes fondamentaux, le tri et la recherche, avec leur analyse mathématique.'),
  book('OL3509433W', 'Compilers: Principles, Techniques, and Tools', ['Alfred V. Aho', 'Monica S. Lam', 'Ravi Sethi', 'Jeffrey D. Ullman'], 1986,
    ['programming', 'compilation', 'compilateurs'],
    'Le « livre du dragon » : analyse lexicale et syntaxique, génération et optimisation du code.'),
  book('OL2705899W', 'Advanced Programming in the UNIX Environment', ['W. Richard Stevens'], 1992,
    ['programming', 'Unix', 'système'],
    'Programmation système sous Unix : fichiers, processus, signaux et communication entre processus.'),
  book('OL15106070W', 'How to Design Programs', ['Matthias Felleisen', 'Robert Bruce Findler', 'Matthew Flatt', 'Shriram Krishnamurthi'], 2001,
    ['programming', 'conception', 'Racket'],
    'Méthode pas à pas pour concevoir des programmes à partir des données, pensée pour débuter.'),
  book('OL16923212W', 'Concepts, Techniques, and Models of Computer Programming', ['Peter Van Roy', 'Seif Haridi'], 2004,
    ['programming', 'paradigmes'],
    'Tour d’horizon des paradigmes de programmation : fonctionnel, objet, concurrent et logique.'),
  book('OL2784132W', 'Learning Python', ['Mark Lutz'], 1999,
    ['programming', 'Python'],
    'Apprentissage détaillé du langage Python : types, fonctions, modules, classes et exceptions.'),

  // ── Développement web et JavaScript ───────────────────────────────────────
  book('OL15444205W', 'Eloquent JavaScript', ['Marijn Haverbeke'], 2011,
    ['javascript', 'web development', 'programming'],
    'Introduction moderne à JavaScript : fonctions, objets, programmation asynchrone et manipulation du DOM.',
    7082166),
  book('OL15710580W', 'Introducing HTML5', ['Bruce Lawson', 'Remy Sharp'], 2010,
    ['web development', 'javascript', 'HTML'],
    'Les nouveautés de HTML5 : sémantique, formulaires, vidéo, canvas et API JavaScript associées.'),
  book('OL16927648W', 'HTML, XHTML and CSS All-in-One For Dummies', ['Andy Harris'], 2008,
    ['web development', 'javascript', 'HTML', 'CSS'],
    'Ouvrage d’initiation qui couvre la création de pages web avec HTML, CSS et JavaScript.'),
  book('OL5860914W', 'The Zen of CSS Design', ['Dave Shea', 'Molly E. Holzschlag'], 2005,
    ['web development', 'CSS', 'design'],
    'Leçons de mise en page CSS tirées du projet CSS Zen Garden : typographie, couleurs et grilles.'),
  book('OL17921384W', 'Raggett on HTML 4', ['Dave Raggett'], 1998,
    ['web development', 'HTML'],
    'Présentation de HTML 4 par l’un des auteurs de la spécification du W3C.'),
  book('OL8578577W', "Don't Make Me Think", ['Steve Krug'], 2000,
    ['web development', 'ergonomie', 'UX'],
    'Guide d’ergonomie web : rendre un site évident à utiliser, avec des tests utilisateurs simples.'),
  book('OL1879177W', 'The Design of Everyday Things', ['Donald A. Norman'], 1988,
    ['web development', 'ergonomie', 'UX', 'conception'],
    'Les principes de conception centrée sur l’utilisateur, illustrés par les objets du quotidien.'),
  book('OL3523452W', 'Weaving the Web', ['Tim Berners-Lee', 'Mark Fischetti'], 1999,
    ['web development', 'histoire du web'],
    'L’inventeur du World Wide Web raconte sa création et sa vision d’un web ouvert.'),
  book('OL15932987W', 'Semantic Web for the Working Ontologist', ['Dean Allemang', 'James Hendler'], 2008,
    ['web development', 'web sémantique', 'RDF'],
    'Modéliser des données pour le web sémantique avec RDF, RDFS et OWL.'),

  // ── Bases de données ──────────────────────────────────────────────────────
  book('OL19293745W', 'Designing Data-Intensive Applications', ['Martin Kleppmann'], 2017,
    ['databases', 'systèmes distribués', 'SQL'],
    'Modèles de données, stockage et index, transactions, réplication et partitionnement.',
    8434671),
  book('OL1840931W', 'An Introduction to Database Systems', ['C. J. Date'], 1975,
    ['databases', 'modèle relationnel', 'SQL'],
    'Manuel classique sur le modèle relationnel, l’algèbre relationnelle et la conception des bases de données.'),
  book('OL16178433W', 'SQL Antipatterns', ['Bill Karwin'], 2010,
    ['databases', 'SQL'],
    'Les erreurs courantes de conception et de requêtes SQL, et comment les éviter.'),
  book('OL3171099W', 'Information Modeling and Relational Databases', ['Terry Halpin', 'Tony Morgan'], 2008,
    ['databases', 'modélisation', 'modèle relationnel'],
    'Modéliser l’information d’un domaine puis la traduire en schéma de base de données relationnelle.'),
  book('OL4643967W', 'Conceptual Schema and Relational Database Design', ['G. M. Nijssen', 'Terry Halpin'], 1989,
    ['databases', 'modélisation', 'modèle relationnel'],
    'Conception de schémas conceptuels et passage au modèle relationnel.'),

  // ── Réseaux informatiques ─────────────────────────────────────────────────
  book('OL1970691W', 'Computer Networks', ['Andrew S. Tanenbaum'], 1981,
    ['computer networks', 'réseaux', 'TCP/IP'],
    'Manuel de référence sur les réseaux, couche par couche : physique, liaison, réseau, transport et application.'),
  book('OL56272W', 'Computer Networking: A Top-Down Approach', ['James F. Kurose', 'Keith W. Ross'], 2000,
    ['computer networks', 'réseaux', 'Internet', 'TCP/IP'],
    'Les réseaux expliqués à partir des applications (web, courriel, DNS) en descendant vers les couches basses.'),
  book('OL2705895W', 'UNIX Network Programming', ['W. Richard Stevens'], 1990,
    ['computer networks', 'programming', 'sockets', 'TCP/IP'],
    'Programmation réseau avec l’API des sockets : clients et serveurs TCP et UDP.'),
  book('OL16480201W', 'The Elements of Networking Style', ['Michael A. Padlipsky'], 1985,
    ['computer networks', 'réseaux', 'protocoles'],
    'Essais sur la conception des protocoles réseau, écrits par un pionnier d’ARPANET.'),

  // ── Intelligence artificielle ─────────────────────────────────────────────
  book('OL2896994W', 'Artificial Intelligence: A Modern Approach', ['Stuart J. Russell', 'Peter Norvig'], 1995,
    ['artificial intelligence', 'IA', 'machine learning'],
    'Le manuel de référence de l’IA : recherche, logique, probabilités, apprentissage et agents intelligents.',
    92018),
  book('OL16571885W', 'Machine Learning: A Probabilistic Perspective', ['Kevin P. Murphy'], 2012,
    ['artificial intelligence', 'machine learning', 'probabilités'],
    'L’apprentissage automatique présenté sous l’angle des probabilités et de la statistique bayésienne.'),
  book('OL4147338W', 'The Elements of Statistical Learning', ['Trevor Hastie', 'Robert Tibshirani', 'Jerome Friedman'], 2001,
    ['artificial intelligence', 'machine learning', 'statistiques', 'mathematics'],
    'Méthodes statistiques d’apprentissage : régression, classification, arbres, boosting et SVM.'),
  book('OL14940051W', 'Natural Language Processing with Python', ['Steven Bird', 'Ewan Klein', 'Edward Loper'], 2009,
    ['artificial intelligence', 'programming', 'Python', 'NLP'],
    'Traitement automatique du langage avec Python et la bibliothèque NLTK.'),
  book('OL19663805W', 'The Master Algorithm', ['Pedro Domingos'], 2015,
    ['artificial intelligence', 'machine learning'],
    'Vulgarisation des grandes familles de l’apprentissage automatique et de leur quête d’un algorithme universel.'),
  book('OL17758246W', 'Superintelligence', ['Nick Bostrom'], 2014,
    ['artificial intelligence', 'éthique'],
    'Réflexion sur les risques d’une IA plus intelligente que l’humain et sur les moyens de la contrôler.'),
  book('OL19717530W', 'Life 3.0', ['Max Tegmark'], 2017,
    ['artificial intelligence', 'société'],
    'Les effets possibles de l’IA sur le travail, la société et l’avenir de l’humanité.'),
  book('OL20781447W', 'The Alignment Problem', ['Brian Christian'], 2020,
    ['artificial intelligence', 'machine learning', 'éthique'],
    'Comment faire en sorte que les systèmes d’apprentissage automatique respectent les intentions humaines.'),
  book('OL3474169W', "The Emperor's New Mind", ['Roger Penrose'], 1989,
    ['artificial intelligence', 'mathematics', 'conscience'],
    'Un physicien interroge la possibilité d’une intelligence artificielle forte, à partir de la logique et de la physique.'),
  book('OL716850W', 'Gödel, Escher, Bach', ['Douglas R. Hofstadter'], 1979,
    ['mathematics', 'artificial intelligence', 'logique'],
    'Exploration de la logique, de l’autoréférence et de la conscience à travers Gödel, Escher et Bach.'),

  // ── Mathématiques ─────────────────────────────────────────────────────────
  book('OL3951639W', 'Concrete Mathematics', ['Ronald L. Graham', 'Donald E. Knuth', 'Oren Patashnik'], 1989,
    ['mathematics', 'mathématiques discrètes'],
    'Les mathématiques utiles en informatique : sommes, récurrences, coefficients binomiaux et fonctions génératrices.'),
  book('OL19859284W', 'Introduction to the Theory of Computation', ['Michael Sipser'], 1997,
    ['mathematics', 'calculabilité', 'automates'],
    'Automates, langages formels, calculabilité et complexité, avec des démonstrations claires.'),
  book('OL44132166W', 'Introduction to Automata Theory, Languages, and Computation', ['John E. Hopcroft', 'Jeffrey D. Ullman'], 1979,
    ['mathematics', 'automates', 'langages formels'],
    'Manuel classique sur les automates finis, les grammaires et les machines de Turing.'),
  book('OL6801337W', 'Computers and Intractability', ['Michael R. Garey', 'David S. Johnson'], 1979,
    ['mathematics', 'programming', 'complexité', 'NP-complétude'],
    'La référence sur la NP-complétude, avec un catalogue de problèmes difficiles.'),
  book('OL21019098W', 'Numerical Recipes', ['William H. Press', 'Saul A. Teukolsky', 'William T. Vetterling', 'Brian P. Flannery'], 1986,
    ['mathematics', 'programming', 'calcul numérique'],
    'Méthodes de calcul numérique expliquées et accompagnées de leur code.'),
  book('OL4569830W', 'How to Solve It', ['George Pólya'], 1945,
    ['mathematics', 'résolution de problèmes'],
    'Méthode en quatre étapes pour résoudre un problème mathématique : comprendre, planifier, exécuter, vérifier.'),
  book('OL811195W', 'What Is Mathematics?', ['Richard Courant', 'Herbert Robbins'], 1941,
    ['mathematics'],
    'Panorama des grandes idées mathématiques : nombres, géométrie, topologie et analyse.'),
  book('OL821135W', 'Proofs from THE BOOK', ['Martin Aigner', 'Günter M. Ziegler'], 1998,
    ['mathematics', 'démonstrations'],
    'Recueil de démonstrations particulièrement élégantes en théorie des nombres, géométrie et combinatoire.'),
  book('OL1385759W', 'The Theory of Graphs', ['Claude Berge'], 1962,
    ['mathematics', 'théorie des graphes'],
    'Ouvrage fondateur de la théorie des graphes, par le mathématicien français Claude Berge.'),
  book('OL65841W', 'Linear Algebra', ['Serge Lang'], 1966,
    ['mathematics', 'algèbre linéaire'],
    'Espaces vectoriels, applications linéaires, matrices, déterminants et valeurs propres.'),
  book('OL608737W', 'The Foundations of Arithmetic', ['Gottlob Frege'], 1884,
    ['mathematics', 'logique', 'arithmétique'],
    'Texte fondateur de la logique moderne sur la nature du nombre.'),
]

// Minuscules sans accents, pour comparer « réseaux » et « reseaux »
function foldText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

const SORTERS = {
  new: (a, b) => b.first_publish_year - a.first_publish_year,
  old: (a, b) => a.first_publish_year - b.first_publish_year,
  title: (a, b) => a.title.localeCompare(b.title),
}

// Copie d'un document, pour que l'appelant ne modifie jamais les données de référence
function copyDoc(doc) {
  return { ...doc, author_name: [...doc.author_name], subject: [...doc.subject] }
}

// Filtre le catalogue de secours comme le ferait la recherche Open Library :
// - subject : valeur exacte d'un domaine (DOMAINS), ou vide pour tous
// - query : chaque mot doit apparaître dans le titre, un auteur ou un mot-clé
// - sort : 'new', 'old', 'title' ou vide (ordre du catalogue)
export function searchOfflineCatalog({ query = '', subject = '', sort = '' } = {}) {
  const domain = foldText(subject)
  const words = foldText(query).split(/\s+/).filter(Boolean)

  const matches = OFFLINE_DOCS.filter((doc) => {
    if (domain && !doc.subject.some((entry) => foldText(entry) === domain)) {
      return false
    }
    if (words.length === 0) {
      return true
    }
    const haystack = foldText([doc.title, ...doc.author_name, ...doc.subject].join(' '))
    return words.every((word) => haystack.includes(word))
  })

  const sorter = SORTERS[sort]
  const ordered = sorter ? [...matches].sort(sorter) : matches
  return ordered.map(copyDoc)
}

export const OFFLINE_CATALOG_SIZE = OFFLINE_DOCS.length

// Document du catalogue de secours pour un identifiant d'œuvre ("OL4617640W"), ou null
export function getOfflineDoc(workId) {
  const wanted = String(workId || '').trim().toUpperCase()
  const doc = wanted
    ? OFFLINE_DOCS.find((entry) => entry.key.slice('/works/'.length) === wanted)
    : null
  return doc ? copyDoc(doc) : null
}
