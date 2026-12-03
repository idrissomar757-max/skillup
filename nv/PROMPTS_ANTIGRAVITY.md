# PROMPTS ANTIGRAVITY — SkillUp

**Version 3**

> À utiliser avec `PLAN_SPRINTS.md` et `CAHIER_DES_CHARGES.md` (les 3 fichiers à la racine du projet).

## 1. Configuration d'Antigravity (une seule fois, sur chaque PC)

### 1.1 Fichiers à placer dans le projet (fournis avec ce document)
```
skillup/
└─ .agents/
   ├─ rules/
   │  └─ skillup-regles.md        ← Prompt 00, chargé automatiquement dans chaque conversation
   └─ workflows/
      ├─ revue.md                 ← commande /revue
      ├─ correction.md            ← commande /correction
      ├─ expliquer.md             ← commande /expliquer
      └─ verification-finale.md   ← commande /verification-finale
```
- Ces fichiers sont **commités** : B les récupère automatiquement en clonant le dépôt.
- **Vérification** : ouvrir le panneau **Customizations** d'Antigravity → la règle apparaît dans *Rules* et les 4 workflows dans *Workflows*. Taper `/` dans le chat doit proposer `/revue`, `/correction`, etc.
- **Si rien n'apparaît** : selon la version d'Antigravity, le dossier attendu est `.agents` ou `.agent` (sans « s »). Renommer le dossier, puis recharger la fenêtre. En dernier recours, coller le Prompt 00 au début de chaque conversation.
- Les dossiers commençant par un point sont masqués par défaut dans l'explorateur Windows : les créer depuis l'explorateur de fichiers d'Antigravity.

### 1.2 Réglages de l'agent (Settings → Agent ; à faire par **chaque** membre)
| Réglage | Valeur | Pourquoi |
|---|---|---|
| Exécution des commandes terminal | **Request Review** | L'agent demande avant chaque commande : aucune commande git ou suppression ne passe sans vous |
| Liste autorisée (allowlist) du terminal | `npm run dev`, `npm run build`, `npm run lint`, `git status`, `git diff` | Commandes sans risque, exécutées sans vous interrompre |
| Revue du plan / des artifacts | **Request Review** (toujours) | Correspond à la règle « plan validé avant le code » |
| Exécution JavaScript dans le navigateur | **Request Review** | Vous gardez le contrôle des tests faits par l'agent dans le navigateur |
| URL autorisées du navigateur | `localhost`, `openlibrary.org`, `covers.openlibrary.org`, `aistudio.google.com` | Le navigateur de l'agent ne sort pas du périmètre du projet |
| Mode de conversation | **Planning** pour toutes les étapes ; **Fast** seulement pour une très petite correction | Le mode Planning produit plan, liste de tâches et walkthrough |
| Modèle | Le plus performant proposé pour les étapes 3, 4, 6, 7 ; un modèle rapide suffit pour `/expliquer` | Les étapes avec API et états asynchrones demandent plus de rigueur |

### 1.3 Outils Antigravity utilisés dans ce projet
| Outil | Utilisation | Où |
|---|---|---|
| **Rules** | Règles permanentes du projet (Prompt 00) | `.agents/rules/skillup-regles.md` |
| **Workflows** | Commandes répétées à chaque étape | `/revue`, `/correction`, `/expliquer`, `/verification-finale` |
| **Mode Planning + Artifacts** | Plan d'implémentation commenté avant le code, liste de tâches, walkthrough en fin d'étape | Chaque étape |
| **Commentaires sur le plan** | Corriger le plan directement dans l'artifact avant de valider | Chaque étape |
| **Navigateur intégré (browser subagent)** | Captures d'écran et enregistrements comme preuves ; captures 375 / 768 / 1280 px à l'étape 9 ; vidéo du scénario de démo pour le plan B | Étapes 1, 3, 9 et Sprint 3 |
| **Revue des diffs** | Accepter ou refuser chaque fichier modifié | Chaque étape |

**Outils volontairement non utilisés** : serveurs MCP, skills, plugins, hooks, sous-agents personnalisés. Ils n'apportent rien à l'énoncé et ajoutent des risques (dépendances, actions automatiques). La règle 12 l'interdit à l'agent.

## 2. Mode d'emploi d'une étape

1. **Une nouvelle conversation par étape**, en mode **Planning**. La règle du projet est chargée automatiquement.
2. Coller le **prompt de l'étape** (sections suivantes).
3. L'agent produit un **plan** (artifact) : le commenter si besoin, puis le valider (« Plan validé, tu peux coder »).
4. Relire les **diffs** proposés, puis tester les « Critères de validation » **vous-mêmes**.
5. **Commit local** sur la branche (`git add .` puis `git commit`).
6. Taper **`/revue <N>`** dans la même conversation.
7. Si besoin : **`/correction`** + description du problème, retest, nouveau commit.
8. **`/expliquer <fichier>`** sur les fichiers clés, pour préparer la soutenance.
9. `git pull origin main`, retest, push et Pull Request (voir `PLAN_SPRINTS.md`, section 4).

Remplacez les éléments `<entre chevrons>` avant d'envoyer.

| Prompt | Étape | Qui | Sprint |
|---|---|---|---|
| 00 | Contexte (copie de secours de la règle `.agents/rules`) | — | — |
| 0 | Initialisation | A + B | 0 |
| 1 | Layout et routing | A | 1 |
| 2 | Fondations | B | 1 |
| 3 | Catalogue | A | 1 |
| 6 | Révisions | B | 1 |
| 4 | Page détail | A | 2 |
| 5 | Favoris | A | 2 |
| 7 | Assistant IA | B | 2 |
| 8 | Accueil | B | 2 |
| 9 | Finitions | A + B | 3 |
| 10 | Vérifications automatiques (ou `/verification-finale`) | A + B | 3 |
| R / C / E | Revue, correction, explication (copies de secours de `/revue`, `/correction`, `/expliquer`) | Tous | Tous |

---

## Prompt 00 — Contexte (copie de secours)

> Ce texte est identique à `.agents/rules/skillup-regles.md`. Ne le coller que si la règle n'est pas chargée.

~~~text
Tu travailles sur SkillUp, une application React 100 % frontend réalisée pour un projet universitaire noté (IIT, module Frameworks Web).
Le fichier CAHIER_DES_CHARGES.md à la racine est la référence unique. Lis-le en entier avant toute action.

Règles non négociables :
1. L'énoncé est la base : ne développe que ce qui figure dans l'annexe A du cahier des charges. Si une idée n'y est pas, ne la code pas et signale-la.
2. Réalise uniquement l'étape demandée dans mon message. N'anticipe pas les étapes suivantes, sauf ce que le prompt de l'étape demande explicitement (par exemple les classes CSS de la charte à l'étape 2).
3. Commence par un plan d'implémentation : fichiers créés ou modifiés, logique prévue, sections du cahier couvertes. Attends mon accord avant d'écrire du code.
4. Stack figée (section 3) : Vite, React, JavaScript, react-router-dom, Bootstrap 5, bootstrap-icons, Axios. Aucune autre dépendance. Pas de TypeScript, de Redux, de Context API ni de Tailwind.
5. Contraintes (section 4) : composants fonctionnels uniquement ; useState et useEffect avec des tableaux de dépendances exacts ; aucune mutation d'état (push, splice, sort, reverse interdits sur un état) ; key stable dans chaque map (jamais l'index) ; données et callbacks transmis par props.
6. Respecte l'arborescence de la section 5. Ne modifie un fichier partagé que si le prompt de l'étape le demande (voir PLAN_SPRINTS.md, section 2, « Propriétaire de chaque fichier »).
7. Code simple et lisible, noms explicites, commentaires courts en français : nous devons pouvoir l'expliquer en soutenance.
8. N'écris jamais de clé API dans le code et n'affiche jamais le contenu de .env.local.
9. Ne fais aucune commande git qui modifie l'historique (commit, merge, push, reset, checkout) : nous les faisons nous-mêmes. Tu peux utiliser git status et git diff en lecture.
10. Ne supprime ni ne modifie jamais CAHIER_DES_CHARGES.md, PLAN_SPRINTS.md, PROMPTS_ANTIGRAVITY.md ni le dossier .agents.
11. Tu peux utiliser le navigateur intégré sur http://localhost:5173 pour vérifier ton travail et joindre des captures d'écran ou un enregistrement. Ce sont des preuves pour nous aider : la validation finale de chaque test (F5, fermeture d'onglet, téléphone, rendu) reste faite par nous. Ne déclare jamais un test « validé » à notre place.
12. N'ajoute aucun serveur MCP, skill, plugin ou hook, et n'installe aucune extension.
13. À la fin de chaque étape, produis un walkthrough : fichiers créés ou modifiés, procédure de test pas à pas, points de la checklist (section 14) couverts, et ce qui reste à tester par nous.
14. Charte : thème sombre uniquement, orange comme seule couleur de marque, cartes .glass (cahier § 9). Ne code jamais le thème clair, les écrans concept (splash, connexion, inscription) ni un élément de la liste § 9.8, même s'ils apparaissent dans les maquettes.
~~~

---

## Prompt 0 — Initialisation (Sprint 0 · A + B, sur le PC de A)

> **Avant ce prompt** (à faire vous-mêmes, voir `PLAN_SPRINTS.md`, Sprint 0) :
> 1. dans un terminal ouvert dans le dossier parent : `npm create vite@latest skillup -- --template react` (répondre **No** à « Install with npm and start now? ») ;
> 2. copier les 3 fichiers `.md` **et le dossier `.agents`** dans `skillup` ;
> 3. ouvrir `skillup` dans Antigravity, faire les réglages de la section 1.2 et vérifier que la règle et les workflows sont chargés (section 1.1).

~~~text
ÉTAPE 0 — Initialisation (cahier des charges : sections 3, 5, 10 et 12)

Le projet Vite + React (JavaScript) vient d'être créé dans ce dossier avec la commande officielle. Ne relance pas npm create vite.

À faire :
1. npm install, puis installer uniquement : react-router-dom, bootstrap, bootstrap-icons, axios.
2. git init (sans commit).
3. Nettoyer le template : supprimer src/App.css, src/index.css, src/assets, README.md (le livrable utilisera README.txt à l'étape 10) et tout le contenu de démonstration de App.jsx. Supprimer aussi les fichiers de public/ qui ne servent qu'à la démo, sauf le favicon s'il est référencé dans index.html.
4. main.jsx : importer dans cet ordre bootstrap/dist/css/bootstrap.min.css, bootstrap-icons/font/bootstrap-icons.css, puis ./styles/global.css. N'importe pas le JavaScript de Bootstrap (le menu burger sera géré par un état React à l'étape 1).
5. Créer l'arborescence de la section 5 : src/components, src/pages, src/services, src/hooks, src/utils, src/styles. global.css ne contient qu'un commentaire pour l'instant. Ajouter un fichier .gitkeep dans chaque dossier vide.
6. App.jsx temporaire : affiche seulement un titre « SkillUp ».
7. index.html : titre de l'onglet « SkillUp » et lang="fr".
8. Créer .env.example contenant la ligne VITE_AI_API_KEY= (vide) et .env.local contenant la même ligne vide (nous collerons la clé nous-mêmes).
9. Vérifier que .gitignore contient node_modules, dist et *.local.

Ne crée aucun composant, page, hook ou service : ce sont les étapes suivantes.

Critères de validation :
- npm run dev affiche « SkillUp », sans erreur dans la console.
- npm run build réussit.
- git status n'affiche ni node_modules, ni dist, ni .env.local.
- README.md n'existe plus ; les 3 fichiers .md de travail et le dossier .agents sont intacts.
~~~

---

## Prompt 1 — Layout et routing (Sprint 1 · Membre A)

~~~text
ÉTAPE 1 — Layout et routing (sections 6, 8 Module 5 et 12)

Prérequis : étape 0 terminée. Mon binôme réalise l'étape 2 en parallèle : ne modifie ni global.css, ni src/utils, ni src/hooks, ni Spinner, ErrorMessage ou EmptyState.

À faire :
1. Créer les 6 pages dans src/pages : Home.jsx, Resources.jsx, ResourceDetail.jsx, Favorites.jsx, Revisions.jsx, Assistant.jsx. Chacune affiche seulement un titre h1 et la phrase « Page en construction ». ResourceDetail affiche aussi l'id lu avec useParams().
2. App.jsx : BrowserRouter et Routes avec exactement ces routes :
   "/" → Home, "/ressources" → Resources, "/ressources/:id" → ResourceDetail, "/favoris" → Favorites, "/revisions" → Revisions, "/assistant" → Assistant.
   Aucune autre route (pas de page 404).
3. src/components/Navbar.jsx : navbar Bootstrap persistante, affichée au-dessus des routes sur toutes les pages.
   - Ajoute la classe navbar-skillup sur la balise nav (son style de verre sombre est défini par mon binôme dans global.css ; tant qu'il n'est pas mergé, utilise temporairement bg-dark en plus). Utilise navbar-dark pour un texte clair. Pas de badge compteur sur le lien Favoris.
   - Marque « SkillUp » avec une icône bootstrap-icons, lien vers "/".
   - 5 liens NavLink avec une icône chacun : Accueil, Ressources, Favoris, Révisions, Assistant IA.
   - Page active mise en valeur par la classe active de NavLink. Le lien Accueil utilise la prop end.
   - Menu burger sur mobile : le bouton navbar-toggler inverse un état React isOpen ; la classe show est ajoutée à navbar-collapse quand isOpen vaut true ; le menu se referme au clic sur un lien. Le bouton porte aria-label et aria-expanded.
4. Les routes sont placées dans <main className="container py-4">.

Critères de validation :
- Chaque lien affiche la bonne page sans rechargement du document.
- Le lien de la page courante est visiblement actif, et Accueil ne reste pas actif sur les autres pages.
- /ressources/OL123W affiche « OL123W ».
- Le menu burger s'ouvre et se ferme en fenêtre étroite.
- Aucune erreur ni aucun avertissement dans la console.

Preuves : avec le navigateur intégré, ouvre http://localhost:5173, clique sur chaque lien de la navbar et joins un enregistrement de la navigation (nous confirmerons nous-mêmes).
~~~

> Après le merge de l'étape 2, retirer `bg-primary` de la navbar (petit commit sur la branche suivante).

---

## Prompt 2 — Fondations (Sprint 1 · Membre B)

~~~text
ÉTAPE 2 — Fondations (sections 4, 7, 8.1.4, 9 et 12)

Prérequis : étape 0 terminée. Mon binôme réalise l'étape 1 en parallèle : ne modifie ni App.jsx, ni main.jsx, ni Navbar.jsx, ni les pages, même temporairement.

Exception autorisée à la règle « n'anticipe pas » : les classes CSS de la charte (section 9) utilisées par les étapes suivantes (.hero-skillup, .ai-answer, badges de statut) sont créées dès maintenant dans global.css, comme le prévoit le cahier.

À faire :
1. src/utils/constants.js :
   - STORAGE_KEYS = { FAVORIS: 'skillup_favoris', TACHES: 'skillup_taches' }
   - DOMAINS : tableau d'objets { label, value } reprenant exactement le tableau 8.1.2 (« Tous les domaines » avec value vide)
   - OPEN_LIBRARY_BASE_URL = 'https://openlibrary.org' et COVERS_BASE_URL = 'https://covers.openlibrary.org/b/id'
   - TASK_STATUS = { EN_COURS: 'en_cours', TERMINEE: 'terminee' }
   - TASK_FILTERS : toutes, en cours, terminées (valeur + libellé)
   - DEFAULT_QUERY = 'programming'
   N'ajoute pas encore le modèle Gemini (étape 7).
2. src/utils/helpers.js :
   - getCategoryLabel(subjects, selectedSubject) : règle 8.1.4 (libellé du domaine choisi ; sinon premier sujet correspondant à une valeur de DOMAINS, sans tenir compte de la casse ; sinon « Général »)
   - normalizeResource(doc, selectedSubject) : objet de la section 7.1 (id sans le préfixe "/works/", author = author_name[0] ou « Auteur inconnu », year et coverId à null s'ils sont absents, category via getCategoryLabel)
   - formatDate("YYYY-MM-DD") : renvoie "JJ/MM/AAAA" par découpage de la chaîne, sans new Date()
   - getCoverUrl(coverId, size) : URL de couverture, ou null si coverId est absent
3. src/hooks/useLocalStorage.js : conforme à 7.4 (lecture initiale paresseuse protégée par try/catch avec retour à la valeur initiale ; écriture dans un useEffect dépendant de [cle, valeur]). Retourne [valeur, setValeur], comme useState. Ne crée aucun composant de test : le hook sera validé à l'étape 6 (tâches conservées après F5).
4. Composants réutilisables dans src/components :
   - Spinner.jsx : spinner Bootstrap, prop facultative message, role="status", texte masqué « Chargement… » (visually-hidden)
   - ErrorMessage.jsx : alerte Bootstrap danger avec icône, prop message, role="alert"
   - EmptyState.jsx : icône, prop message, prop facultative children (pour un lien)
   Pas de bouton « Réessayer ».
5. src/styles/global.css, charte de la section 9 uniquement (thème sombre, aucun thème clair) :
   - import de la police Urbanist (Google Fonts) dans index.html ; variables CSS de 9.2 dans :root ; body : fond var(--canvas), texte var(--text), font-family Urbanist
   - fond de page : 2 halos orange fixes (.page-aura::before / ::after, position fixed, blur 110px, opacité ≈ 0,3)
   - .glass (carte de verre teinté, sans flou) et .glass--float (même chose + backdrop-filter, réservé à la navbar et à la barre d'onglets mobile)
   - .navbar-skillup : pilule .glass--float ; .nav-link.active = pilule orange, texte noir (classe posée sur la navbar par mon binôme)
   - .btn-skillup (orange, texte noir), .btn-glass, .btn-snow ; flèche après le libellé
   - .badge-en-cours (ambre), .badge-terminee (menthe), .badge-categorie (orange clair)
   - .ai-answer : carte .glass avec white-space: pre-wrap (utilisé à l'étape 7)
   - :focus-visible global de 9.7 et @media (prefers-reduced-motion: reduce)

Critères de validation :
- npm run dev et npm run build sans erreur.
- Montre-moi l'entrée et la sortie de normalizeResource sur un vrai document Open Library (appel réalisé dans le terminal avec node ou curl, pas dans l'application).
- formatDate("2026-12-01") renvoie "01/12/2026" (vérifié dans le terminal avec node).
- Liste-moi les fichiers modifiés : App.jsx, main.jsx, Navbar.jsx et les pages ne doivent pas y figurer.
~~~

> Les composants Spinner, ErrorMessage et EmptyState seront vus pour la première fois à l'étape 3 ; ils sont relus dans la Pull Request.

---

## Prompt 3 — Catalogue (Sprint 1 · Membre A)

~~~text
ÉTAPE 3 — Catalogue de ressources (section 8, Module 1 : 8.1.1 à 8.1.5)

Prérequis : étapes 1 et 2 mergées. Réutilise Spinner, ErrorMessage, EmptyState, constants.js et helpers.js. Retire la classe temporaire bg-primary de la navbar.

À faire :
1. src/services/openLibraryService.js :
   - instance axios.create({ baseURL: OPEN_LIBRARY_BASE_URL, timeout: 10000 })
   - searchResources({ query, subject, signal }) : applique le tableau 8.1.3 (mot-clé nettoyé avec trim ; mot-clé et domaine vides → DEFAULT_QUERY), avec les paramètres limit=20 et fields de la section 8.1.1, et transmet signal à Axios. Retourne les docs bruts.
2. src/components/SearchBar.jsx : formulaire contrôlé (label, input, bouton « Rechercher »). Props : value, onChange, onSubmit. e.preventDefault() à la soumission.
3. src/components/CategoryFilter.jsx : <select> contrôlé construit depuis DOMAINS, avec un label et key = label. Props : value, onChange.
4. src/components/ResourceCard.jsx : prop resource uniquement. Carte .card-skillup avec couverture (getCoverUrl, taille M, attribut alt) ou bloc de remplacement (icône de livre sur fond coloré) si coverId est null ; titre ; auteur ; badge de catégorie ; année si elle existe.
   Pas encore de bouton favori (étape 5) ni de lien « Voir les détails » (étape 4). Ne déclare pas de props inutilisées.
5. src/pages/Resources.jsx :
   - états : motCle (saisie), motCleSoumis (critère validé), domaine, resources, isLoading, error
   - la soumission copie motCle dans motCleSoumis ; changer de domaine relance la recherche
   - useEffect dépendant de [motCleSoumis, domaine] : AbortController, appel de searchResources, normalisation avec normalizeResource(doc, domaine), gestion de isLoading et error ; controller.abort() dans la fonction de nettoyage. Une annulation (axios.isCancel) n'est pas affichée comme une erreur.
   - au premier chargement, la recherche par défaut s'affiche
   - affichage : Spinner pendant le chargement ; ErrorMessage « Impossible de charger les ressources. Vérifiez votre connexion. » ; EmptyState « Aucune ressource ne correspond à votre recherche. » ; sinon grille responsive (1 colonne mobile, 2 tablette, 3 desktop) de ResourceCard avec key = resource.id
6. Vérification obligatoire des domaines : teste chaque valeur de DOMAINS avec https://openlibrary.org/search.json?subject=<valeur>&limit=5 et donne-moi le numFound de chacune. Si une valeur renvoie 0, propose une valeur de remplacement, mais ne modifie constants.js qu'après mon accord.

Critères de validation (à tester par nous) :
- Les 4 cas du tableau 8.1.3 fonctionnent.
- Le spinner apparaît pendant le chargement.
- L'erreur apparaît en mode hors ligne (DevTools > Réseau > Hors ligne).
- L'état vide apparaît avec un mot-clé absurde (ex. « zzqxw »).
- Les catégories affichées sont cohérentes (règle 8.1.4).
- Aucune erreur dans la console, aucun key={index}, npm run lint sans erreur.

Preuves : avec le navigateur intégré, joins une capture de chaque cas (recherche par mot-clé, filtre seul, état vide).
~~~

---

## Prompt 4 — Page détail (Sprint 2 · Membre A)

~~~text
ÉTAPE 4 — Page détail /ressources/:id (section 8.1.6)

Prérequis : étape 3 mergée.

À faire :
1. openLibraryService.js : ajouter getWorkDetails(id, signal) → GET /works/{id}.json, et getAuthorName(authorKey, signal) → GET {authorKey}.json, qui renvoie le champ name.
2. ResourceCard.jsx : ajouter le lien « Voir les détails » : <Link to={`/ressources/${resource.id}`} state={{ resource }}>.
3. src/pages/ResourceDetail.jsx :
   - id via useParams() ; ressource de base via useLocation().state?.resource
   - useEffect dépendant de [id], avec AbortController : charge getWorkDetails ; si l'auteur n'a pas été reçu via state, charge le nom du premier auteur (authors[0].author.key) avec getAuthorName
   - affiche : couverture grande taille (covers[0] de l'œuvre, sinon coverId reçu, sinon bloc de remplacement), titre, auteur, description (chaîne OU objet { value } ; sinon « Aucune description disponible »), sujets en badges (8 au maximum, key = sujet), date de première publication si disponible
   - bouton « Retour » : navigate(-1) avec useNavigate()
   - Spinner pendant le chargement ; ErrorMessage en cas d'erreur ; « Ressource introuvable » si l'API répond 404
   - ne crée pas le bouton favori (étape 5)

Critères de validation (à tester par nous) :
- Depuis une carte : le détail s'affiche et l'auteur apparaît immédiatement.
- En collant l'URL dans un nouvel onglet, ou après F5 : l'auteur est chargé via /authors.
- /ressources/OL0000000W affiche « Ressource introuvable ».
- Le bouton Retour fonctionne.
- Aucune erreur dans la console.
~~~

---

## Prompt 5 — Favoris (Sprint 2 · Membre A)

~~~text
ÉTAPE 5 — Favoris (section 7.4, Module 2)

Prérequis : étape 4 mergée, et main récupéré dans la branche (git pull origin main), car l'étape 6 a déjà modifié App.jsx.

À faire :
1. App.jsx : état favoris avec useLocalStorage(STORAGE_KEYS.FAVORIS, []) ; fonctions toggleFavorite(resource) et isFavorite(id) exactement comme le tableau 7.4 (immuables, doublon impossible). Les passer en props à Resources, ResourceDetail et Favorites. Ne modifie pas l'état des tâches déjà présent.
2. src/components/FavoriteButton.jsx : bouton avec l'icône bi-heart ou bi-heart-fill selon isFavorite, aria-label « Ajouter aux favoris » / « Retirer des favoris ». Props : isFavorite, onToggle.
3. ResourceCard.jsx : ajouter les props isFavorite et onToggleFavorite, et afficher FavoriteButton.
4. Resources.jsx : passer isFavorite(resource.id) et une fonction qui appelle onToggleFavorite(resource) à chaque carte.
5. ResourceDetail.jsx : afficher FavoriteButton. La ressource enregistrée doit respecter la structure 7.1 : utilise celle reçue via state si elle existe, sinon construis l'objet 7.1 à partir des données chargées (même id, donc pas de doublon).
6. src/pages/Favorites.jsx : titre, grille de ResourceCard réutilisée (key = id) ; EmptyState « Vous n'avez encore aucun favori. » avec un Link vers /ressources.

Critères de validation (à tester par nous) :
- Ajout et retrait depuis le catalogue, le détail et la page Favoris.
- Aucun doublon possible (clics rapides répétés, ajout depuis le détail d'une ressource déjà en favori).
- Retirer un favori sur /favoris fait disparaître la carte immédiatement.
- Favoris conservés après F5 et après fermeture de l'onglet (DevTools > Application > Local Storage > skillup_favoris).
- Aucune mutation d'état, aucune erreur dans la console.
~~~

---

## Prompt 6 — Révisions (Sprint 1 · Membre B)

~~~text
ÉTAPE 6 — Révisions (sections 7.2, 7.4, Module 3)

Prérequis : étapes 1 et 2 mergées.

À faire :
1. App.jsx : état taches avec useLocalStorage(STORAGE_KEYS.TACHES, []) ; fonctions addTask, toggleTaskStatus et deleteTask exactement comme le tableau 7.4 (immuables). Les passer en props à Revisions. Ne modifie rien d'autre dans App.jsx.
2. helpers.js : ajouter getProgress(taches) → { terminees, total, pourcentage } avec pourcentage = total === 0 ? 0 : Math.round(terminees / total * 100). (L'Accueil la réutilisera à l'étape 8.)
3. src/components/TaskForm.jsx : formulaire contrôlé (titre, description, échéance), avec un <label> par champ, selon le tableau du Module 3.
   - validation à la soumission : titre vide ou uniquement des espaces → « Le titre est obligatoire. » ; échéance vide → « L'échéance est obligatoire. » ; messages sous les champs (is-invalid + invalid-feedback). Aucune autre règle (pas de refus des dates passées).
   - tâche créée : { id: Date.now().toString(), title: titre.trim(), description: description.trim(), dueDate, status: TASK_STATUS.EN_COURS }, transmise par la prop onAddTask
   - formulaire et erreurs réinitialisés après un ajout réussi
4. src/components/TaskItem.jsx : titre, description si elle n'est pas vide, échéance via formatDate, badge de statut (« En cours » / « Terminée », classes de global.css), bouton de bascule du statut, bouton de suppression avec aria-label. Props : task, onToggleStatus, onDelete.
5. src/components/TaskFilter.jsx : 3 boutons construits depuis TASK_FILTERS (Toutes / En cours / Terminées), filtre actif mis en valeur. Props : value, onChange.
6. src/components/ProgressBar.jsx : barre Bootstrap progress avec aria-valuenow, aria-valuemin et aria-valuemax ; texte « X / Y tâches terminées (Z %) ». Props : terminees, total, pourcentage.
7. src/pages/Revisions.jsx : état filter (affichage seulement) ; liste filtrée calculée avec filter() sans modifier taches ; ProgressBar calculée sur toutes les tâches avec getProgress ; liste de TaskItem (key = task.id) ; états vides « Aucune tâche de révision pour le moment. » (aucune tâche) et « Aucune tâche dans cette catégorie. » (filtre vide).

Critères de validation (à tester par nous) :
- Titre vide → message d'erreur, aucune tâche ajoutée ; échéance vide → message d'erreur.
- Ajout, bascule du statut et suppression fonctionnent.
- Les 3 filtres fonctionnent.
- Progression exacte, et 0 % sans tâche.
- Tâches conservées après F5 (cela valide aussi le hook useLocalStorage de l'étape 2).
- Date affichée en JJ/MM/AAAA sans décalage d'un jour.
- Aucune mutation d'état, aucune erreur dans la console.
~~~

---

## Prompt 7 — Assistant IA (Sprint 2 · Membre B)

> Avant d'envoyer : remplacer `<NOM_DU_MODELE>` par le nom exact vu dans Google AI Studio, et vérifier que votre clé est dans `.env.local` (puis relancer `npm run dev`).

~~~text
ÉTAPE 7 — Assistant IA (sections 8.4 et 10)

Prérequis : étapes 1 et 2 mergées. La clé Gemini est déjà dans .env.local : ne l'affiche jamais. Modèle à utiliser : <NOM_DU_MODELE>.

À faire :
1. constants.js : ajouter AI_MODEL = '<NOM_DU_MODELE>', AI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta' et la consigne pédagogique de la section 8.4.1.
2. src/services/aiService.js :
   - instance axios.create({ baseURL: AI_BASE_URL, timeout: 30000 })
   - askAssistant(question) : si import.meta.env.VITE_AI_API_KEY est vide, lève une erreur « clé absente » sans appeler l'API ; sinon POST /models/{AI_MODEL}:generateContent avec l'en-tête x-goog-api-key et le corps de la section 8.4.1 (consigne + question)
   - lecture sécurisée du texte : candidates?.[0]?.content?.parts?.[0]?.text ; s'il est absent, erreur « réponse vide »
   - getAIErrorMessage(error) : renvoie le message exact correspondant à chacun des 5 cas du tableau 8.4.2
3. src/pages/Assistant.jsx :
   - états : question, askedQuestion, answer, isLoading, error
   - <textarea> contrôlé avec son <label>
   - bouton « Poser la question » désactivé si question.trim() === '' ou pendant le chargement
   - pendant l'appel : Spinner avec le message « L'assistant réfléchit… »
   - en cas d'erreur : ErrorMessage avec le message de getAIErrorMessage
   - résultat : la question posée au-dessus, puis la réponse en texte brut dans l'encadré .ai-answer, sans rendu Markdown ni parsing JSON
   - pas d'exemples de questions cliquables, pas d'historique

Critères de validation (à tester par nous) :
- Bouton désactivé si le champ est vide ou ne contient que des espaces.
- « L'assistant réfléchit… » s'affiche pendant l'appel, puis la réponse apparaît dans l'encadré.
- Clé vidée dans .env.local + redémarrage de npm run dev → « Clé API non configurée… » (remettre la clé ensuite et relancer).
- Mode hors ligne → « Le service est momentanément indisponible… ».
- Recherche de « AIza » dans src/ : aucun résultat.
~~~

---

## Prompt 8 — Accueil (Sprint 2 · Membre B)

~~~text
ÉTAPE 8 — Accueil avec aperçu statistique (Module 5)

Prérequis : étapes 5 et 6 mergées (favoris et taches existent dans App.jsx), et main récupéré dans la branche.

À faire :
1. App.jsx : passer favoris et taches en props à Home. Ne modifie rien d'autre.
2. src/components/StatCard.jsx : carte .card-skillup avec une icône, une valeur et un libellé. Props : icon, value, label.
3. src/pages/Home.jsx :
   - bandeau .hero-skillup avec le nom SkillUp et une courte phrase de présentation
   - 4 StatCard calculées depuis les props : Favoris (favoris.length), Tâches au total, Tâches terminées, Progression (%) — réutilise getProgress de helpers.js
   - aucune donnée inventée, aucun autre bloc

Critères de validation (à tester par nous) :
- Sans données, les 4 cartes affichent 0.
- Après ajout de favoris et de tâches, les valeurs se mettent à jour.
- Grille responsive (empilée sur mobile).
- Aucune erreur dans la console.
~~~

---

## Prompt 9 — Finitions (Sprint 3 · A + B)

> **Membre A** : pages Ressources, Détail, Favoris — **ne modifie pas `global.css`**, transmet ses besoins de style à B.
> **Membre B** : Navbar, Accueil, Révisions, Assistant **+ toutes les modifications de `global.css`**.
> Remplacer `<liste des pages>` et `<autorisé / interdit>` avant d'envoyer.

~~~text
ÉTAPE 9 — Finitions : responsive, charte, accessibilité (section 9). Pages concernées : <liste des pages>. Modification de global.css : <autorisé / interdit>.

Aucune nouvelle fonctionnalité, aucun nouveau composant, aucune nouvelle dépendance : uniquement l'apparence et l'accessibilité.

À faire :
1. Avec le navigateur intégré, ouvre chaque page concernée sur http://localhost:5173 et fais une capture à 375 px, 768 px et 1280 px de large. Analyse les captures : débordements, espacements, grilles (1 / 2 / 3 colonnes).
2. Vérifier la charte de la section 9 en comparant chaque page à la maquette correspondante du canvas « SkillUp — Écrans », page « Sombre · à coder » (je te fournis les captures) : couleurs uniquement via les variables CSS, cartes .glass, un seul accent orange, chiffres blancs, badges de statut, barre d'onglets mobile < 576 px, grille 1/2/3/4 colonnes. Aucun thème clair, aucun écran concept (splash, connexion), rien de la liste 9.8.
   Accueil : vérifier que chaque nombre et chaque date viennent d'un calcul (9.6), aucun texte en dur.
3. Accessibilité : alt sur toutes les images, label sur tous les champs, aria-label sur les boutons à icône seule (cœur, ↗, corbeille), contraste suffisant, role="status" et role="alert" présents, focus orange visible au clavier (Tab) sur chaque élément interactif.
4. Harmoniser les titres de page et les espacements.
Si global.css est interdit pour moi : liste les changements CSS nécessaires dans un message à transmettre à mon binôme, sans les appliquer.

Présente d'abord la liste des problèmes trouvés, page par page, puis corrige seulement après mon accord.

Critères de validation (à tester par nous dans le navigateur) :
- Rendu correct sur mobile, tablette et desktop ; menu burger fonctionnel.
- Aucune régression : le scénario de démonstration de la section 13.2 fonctionne toujours.
~~~

---

## Prompt 10 — Vérifications automatiques et README (Sprint 3 · A + B)

> Raccourci : taper **`/verification-finale`** (même contenu). Ce prompt sert de copie de secours.

> Les **tests manuels** (F5, onglets, téléphone, rendu, zip) sont faits par vous avec la checklist M (`PLAN_SPRINTS.md`, section 7). Ce prompt ne couvre que ce que l'agent peut vérifier.

~~~text
ÉTAPE 10 — Vérifications automatiques et livrable (sections 11 et 14)

À faire, dans l'ordre :
1. Lance ces recherches dans src/ : push(, splice(, .sort(, .reverse(, key={index, key={i, AIza. Pour chaque résultat, indique le fichier et la ligne, et dis s'il concerne un état React (problème) ou non.
2. Relis chaque useEffect du projet : pour chacun, donne le fichier, les dépendances déclarées et confirme qu'aucune dépendance ne manque.
3. Vérifie que tous les composants sont fonctionnels et qu'aucune dépendance hors section 3 n'apparaît dans package.json.
4. Compare l'application à l'annexe A : signale toute fonctionnalité qui n'y figure pas.
5. Lance npm run lint puis npm run build et liste les erreurs éventuelles.
6. Crée README.txt à la racine selon le modèle de la section 11, en laissant « Prénom NOM » pour les membres (nous les remplirons). Vérifie que README.md n'existe pas.
7. Donne-moi un tableau : vérification / OK ou KO / preuve. N'y mets aucun test manuel.

Ne corrige aucun KO sans mon accord. Ne crée pas l'archive zip (nous la créerons avec git archive).
~~~

---

## Prompt R — Revue avant merge (à chaque étape, après le commit local)

> Raccourci : **`/revue <N>`**. Ce prompt sert de copie de secours.

~~~text
REVUE DE L'ÉTAPE <N> avant merge. Ne modifie aucun fichier.
1. Lance git status : s'il reste des changements non committés, signale-les en premier.
2. Analyse le code de la branche avec git diff main...HEAD (et git diff pour d'éventuels changements non committés), puis compare-le au prompt de l'étape <N> et au cahier des charges.
Réponds avec un tableau :
- Conformité : chaque point demandé est-il réalisé ? (OK / manquant)
- Hors périmètre : y a-t-il quelque chose d'absent de l'annexe A, ou qui appartient à une autre étape ?
- Fichiers partagés : un fichier dont je ne suis pas propriétaire (PLAN_SPRINTS.md, section 2) a-t-il été modifié sans que le prompt le demande ?
- Contraintes de la section 4 : composants fonctionnels, dépendances des useEffect, immutabilité, key stables, props, clé API.
- Risques à l'exécution : erreurs ou avertissements React probables (je vérifierai la console moi-même).
- Soutenance : les 3 à 5 notions de cette étape que nous devons savoir justifier, avec une explication simple de chacune.
~~~

## Prompt C — Correction d'un problème

> Raccourci : **`/correction`** suivi de la description du problème.

~~~text
CORRECTION — Étape <N>
Problème constaté : <ce que vous voyez, comment le reproduire, message exact de la console>
Comportement attendu (cahier des charges, section <X>) : <ce qui devrait se passer>
Corrige uniquement ce problème, sans toucher au reste ni ajouter de fonctionnalité. Explique d'abord la cause et la correction proposée, puis attends mon accord.
~~~

## Prompt E — Explication pour la soutenance

> Raccourci : **`/expliquer <chemin du fichier>`**.

~~~text
EXPLICATION — Ne modifie rien.
Explique-moi le fichier <chemin du fichier> comme à un étudiant qui doit le présenter en soutenance :
- le rôle du fichier et qui l'utilise ;
- chaque état (useState) et pourquoi il existe ;
- chaque useEffect, ce qu'il fait et pourquoi son tableau de dépendances contient exactement ces valeurs ;
- les props reçues et envoyées ;
- ce qui se passe, étape par étape, quand l'utilisateur <action>.
Termine par 3 questions qu'un professeur pourrait me poser sur ce fichier, avec la réponse attendue.
~~~

---

## Annexe — Modifications de la version 2

| # | Modification |
|---|---|
| 1 | Prompt 00 enregistrable comme règle du workspace ; nouvelles règles 9 (pas de commande git qui modifie l'historique), 10 (fichiers `.md` protégés) et 11 (aucun test manuel déclaré réussi) |
| 2 | Prompt 0 : le projet est créé par vous avec la commande Vite dans un dossier neuf ; l'agent ne relance pas `npm create vite` ; suppression de `README.md` |
| 3 | Prompt 1 : `bg-primary` temporaire tant que `global.css` n'est pas mergé |
| 4 | Prompt 2 : plus de composant de test dans `App.jsx` (validation du hook à l'étape 6) ; exception explicite pour les classes de la charte ; vérifications faites dans le terminal |
| 5 | Prompt 3 : `ResourceCard` ne déclare pas de props inutilisées (ajoutées à l'étape 5) ; lint dans les critères |
| 6 | Prompt 9 : `global.css` réservé à B, A transmet ses besoins |
| 7 | Prompt 10 : limité aux vérifications automatiques ; tests manuels via la checklist M du plan |
| 8 | Prompt R : utilisé après le commit local ; vérifie `git status` et les fichiers partagés |
| 9 | Critères de validation marqués « à tester par nous » |

## Annexe — Modifications de la version 3

| # | Modification |
|---|---|
| 1 | Section 1 : configuration d'Antigravity — dossier `.agents` (règle + 4 workflows) fourni, réglages de l'agent, liste autorisée du terminal et du navigateur |
| 2 | Workflows `/revue`, `/correction`, `/expliquer`, `/verification-finale` : plus de copier-coller ; les prompts R, C, E et 10 restent en copie de secours |
| 3 | Utilisation du navigateur intégré comme **preuve** (étapes 1, 3, 9) et pour la vidéo du plan B ; la validation reste humaine (règle 11) |
| 4 | Walkthrough demandé en fin d'étape (règle 13) |
| 5 | Interdiction d'ajouter MCP, skills, plugins ou hooks (règle 12) |
| 6 | Prompt 0 : copie du dossier `.agents` et vérification du chargement avant de commencer |

