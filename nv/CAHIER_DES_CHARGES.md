# CAHIER DES CHARGES — SkillUp (Projet React.js, IIT GLSI3)

**Version 3**

> **Document de référence unique du projet.**
> Il traduit l'énoncé officiel « Énoncé de Projet : Application Web React d'Apprentissage SkillUp »
> (Module Frameworks Web, DS 30%) en spécifications techniques précises.
>
> **Règle d'or : l'énoncé est la base du travail.**
> - Ce document ne fait que **préciser comment** réaliser ce que l'énoncé demande.
> - Toute fonctionnalité doit être reliée à une exigence de l'énoncé (voir l'annexe A, « Traçabilité »).
> - Ce qui n'apparaît pas dans l'annexe A **ne doit pas être développé**.
> - En cas de doute ou de contradiction, **l'énoncé officiel prime**.

---

## 1. Contexte et objectif

SkillUp est une application web React permettant aux étudiants de :
1. rechercher des ressources pédagogiques (API publique Open Library) ;
2. gérer leurs ressources favorites ;
3. planifier et suivre leurs tâches de révision ;
4. obtenir des explications grâce à un assistant IA (questions / réponses) ;
5. naviguer dans une application cohérente, avec un accueil qui donne un aperçu de l'activité.

**Application 100 % frontend** : aucun backend, aucune base de données.
- Persistance : `localStorage` du navigateur uniquement.
- Appels réseau externes : uniquement l'API Open Library et l'API Google Gemini.

## 2. Périmètre retenu

**Option A — Binôme (périmètre complet).** Les 5 modules sont obligatoires, y compris :
- la page de détail `/ressources/:id` (Module 1) ;
- la barre de progression des tâches (Module 3) ;
- l'aperçu statistique de l'activité sur l'Accueil (Module 5).

Les deux membres du binôme doivent maîtriser l'intégralité du code (voir la section 13).

## 3. Stack technique (imposée et figée)

| Élément | Choix | Exigence de l'énoncé |
|---|---|---|
| Outil de build | **Vite** (template `react`, JavaScript) | §5 Environnement |
| Bibliothèque UI | **React 18+** (la version installée par Vite convient) | §5 Environnement |
| Composants | **Fonctionnels uniquement** | §5 Composants |
| Navigation | **react-router-dom** (`BrowserRouter`, `Routes`, `Route`, `NavLink`, `Link`, `useParams`, `useNavigate`) | §2 Routing, Module 5 |
| Style | **Bootstrap 5** + **bootstrap-icons** + un fichier CSS global | Module 5 : « Bootstrap ou bibliothèque CSS moderne autorisée et encouragée » |
| Requêtes HTTP | **Axios** | §2 : « fetch() ou Axios » |
| Persistance | **localStorage** | §2 Persistance locale |
| IA | **Google Gemini API** (clé gratuite via Google AI Studio) | Module 4 : service recommandé |

**Pourquoi Axios plutôt que `fetch()`** (choix « le plus fiable et flexible »), argument pour la soutenance :
- Axios lève automatiquement une erreur pour les statuts HTTP 4xx/5xx. `fetch()` ne rejette que sur une coupure réseau : il faut tester `response.ok` à la main.
- Il gère nativement un délai maximal (`timeout`) : si l'API ne répond pas, une erreur est affichée au lieu d'un chargement infini.
- La conversion JSON est automatique et les paramètres d'URL sont encodés proprement (`params: { q, subject }`).
- Il accepte un `AbortController` (`signal`) pour annuler une requête devenue inutile.

**Interdits** : TypeScript, composants classe, autre bibliothèque UI (MUI, Tailwind…), gestionnaire d'état externe (Redux, Zustand, Context API pour les données métier), backend ou serveur, et toute dépendance non listée dans ce tableau.

## 4. Contraintes techniques obligatoires (§5 de l'énoncé)

- [ ] Projet initialisé avec **Vite** et **React 18+**.
- [ ] **Composants fonctionnels** exclusivement.
- [ ] **`useState` et `useEffect`** utilisés, avec des **tableaux de dépendances rigoureux** : aucune dépendance manquante, aucune boucle infinie.
- [ ] **Immutabilité** : aucune mutation directe d'un état.
  - Interdit : `push`, `splice`, `sort` / `reverse` en place, `etat.champ = valeur`.
  - Autorisé : `[...tableau, element]`, `filter`, `map`, `{ ...objet, champ: valeur }`.
- [ ] **Flux de données** : données et callbacks transmis par **props**, du parent vers les enfants.
- [ ] **Listes** : `key` unique et **stable** à chaque `map()`, jamais l'index du tableau.
- [ ] **Modularité** : arborescence `/src/components`, `/src/pages`, `/src/services`, `/src/styles` (voir section 5).
- [ ] **Clé API** jamais écrite en dur : elle est stockée dans `.env.local` (`VITE_AI_API_KEY=...`) et lue via `import.meta.env.VITE_AI_API_KEY` (Module 4).

## 5. Arborescence cible

```
skillup/
├─ public/
├─ src/
│  ├─ components/          # Composants réutilisables
│  │  ├─ Navbar.jsx
│  │  ├─ Spinner.jsx
│  │  ├─ ErrorMessage.jsx
│  │  ├─ EmptyState.jsx
│  │  ├─ SearchBar.jsx
│  │  ├─ CategoryFilter.jsx
│  │  ├─ ResourceCard.jsx
│  │  ├─ FavoriteButton.jsx
│  │  ├─ TaskForm.jsx
│  │  ├─ TaskItem.jsx
│  │  ├─ TaskFilter.jsx
│  │  ├─ ProgressBar.jsx
│  │  └─ StatCard.jsx
│  ├─ pages/               # Une page par route
│  │  ├─ Home.jsx
│  │  ├─ Resources.jsx
│  │  ├─ ResourceDetail.jsx
│  │  ├─ Favorites.jsx
│  │  ├─ Revisions.jsx
│  │  └─ Assistant.jsx
│  ├─ services/            # Accès aux API externes
│  │  ├─ openLibraryService.js
│  │  └─ aiService.js
│  ├─ hooks/
│  │  └─ useLocalStorage.js
│  ├─ utils/
│  │  ├─ constants.js      # Domaines, clés localStorage, URL, modèle IA
│  │  └─ helpers.js        # Normalisation des ressources, dates
│  ├─ styles/
│  │  └─ global.css
│  ├─ App.jsx              # Routeur + états partagés (favoris, tâches)
│  └─ main.jsx             # Point d'entrée, imports Bootstrap
├─ .env.example            # Modèle sans clé (livré)
├─ .env.local              # Clé réelle (NON livrée, ignorée par git)
├─ .gitignore
├─ index.html
├─ package.json
├─ vite.config.js
└─ README.txt              # Obligatoire à la racine du livrable (§6)
```

## 6. Routes (Module 5)

| Route | Page | Source dans l'énoncé |
|---|---|---|
| `/` | Accueil, avec aperçu statistique de l'activité | Module 5, Option A |
| `/ressources` | Catalogue : recherche, filtre, cartes | Module 1, Module 5 |
| `/ressources/:id` | Détail d'une ressource | Module 1, Option A |
| `/favoris` | Liste des favoris | Module 2, Module 5 |
| `/revisions` | Gestion des tâches de révision | Module 3, Module 5 |
| `/assistant` | Assistant IA questions / réponses | Module 4, Module 5 |

- **Navbar persistante** sur toutes les pages, construite avec **`NavLink`**, la page active étant mise en valeur.
- Navigation **sans rechargement** de page.
- Aucune autre route n'est créée.

## 7. Modèle de données et persistance

### 7.1 Ressource (normalisée depuis Open Library)
```js
{
  id: "OL45883W",          // clé Open Library sans le préfixe "/works/"
  title: "…",
  author: "…",             // author_name[0], ou "Auteur inconnu"
  category: "…",           // voir la règle 8.1.4
  year: 2008,              // first_publish_year, ou null
  coverId: 1234567         // cover_i, ou null
}
```
La normalisation est faite par une seule fonction, `normalizeResource(doc, domaineChoisi)`, dans `utils/helpers.js`.

### 7.2 Tâche de révision
```js
{
  id: "1732112345678",     // Date.now().toString() — simple, fonctionne partout (localhost ou IP)
  title: "…",              // obligatoire
  description: "…",        // facultatif (chaîne vide autorisée)
  dueDate: "2026-12-01",   // échéance, format "YYYY-MM-DD" (valeur de l'input date)
  status: "en_cours"       // "en_cours" | "terminee"
}
```

### 7.3 Clés localStorage (définies dans `utils/constants.js`)
| Clé | Contenu |
|---|---|
| `skillup_favoris` | Tableau de ressources (7.1) |
| `skillup_taches` | Tableau de tâches (7.2) |

### 7.4 Gestion de l'état
- Un hook personnalisé **`useLocalStorage(cle, valeurInitiale)`** :
  - lecture initiale paresseuse : `useState(() => { … JSON.parse(localStorage.getItem(cle)) … })`, protégée par `try/catch`, avec retour à `valeurInitiale` si la donnée est absente ou corrompue ;
  - écriture : `useEffect(() => { localStorage.setItem(cle, JSON.stringify(valeur)) }, [cle, valeur])`.
- Les états **favoris** et **tâches** sont **remontés dans `App.jsx`**, car ils servent sur plusieurs pages (Ressources, Détail, Favoris, Révisions, Accueil).
- Ils sont transmis aux pages **par props**, avec leurs callbacks :

| Callback (défini dans `App.jsx`) | Implémentation immuable |
|---|---|
| `toggleFavorite(ressource)` | déjà présente → `favoris.filter(f => f.id !== r.id)` ; sinon → `[...favoris, r]` |
| `isFavorite(id)` | `favoris.some(f => f.id === id)` |
| `addTask(tache)` | `[...taches, tache]` |
| `toggleTaskStatus(id)` | `taches.map(t => t.id === id ? { ...t, status: … } : t)` |
| `deleteTask(id)` | `taches.filter(t => t.id !== id)` |

## 8. Spécifications fonctionnelles par module

### Module 1 — Catalogue de ressources (`/ressources`, `/ressources/:id`)

#### 8.1.1 API Open Library
| Usage | Requête |
|---|---|
| Recherche | `GET https://openlibrary.org/search.json` avec les paramètres `q`, `subject`, `limit=20`, `fields=key,title,author_name,subject,first_publish_year,cover_i` |
| Détail d'une œuvre | `GET https://openlibrary.org/works/{id}.json` |
| Nom d'un auteur | `GET https://openlibrary.org{authorKey}.json` (ex. `/authors/OL23919A.json`) → champ `name` |
| Couverture | `https://covers.openlibrary.org/b/id/{coverId}-M.jpg` (`-L` pour le détail) |

- Une instance Axios dédiée (`axios.create({ baseURL, timeout: 10000 })`) dans `openLibraryService.js`.
- Si `coverId` est absent : afficher un bloc de remplacement (icône de livre sur fond coloré), pas une image cassée.

#### 8.1.2 Recherche et filtre
- [ ] **Cartes** (`ResourceCard`) : titre, auteur, domaine/catégorie, plus couverture et année.
- [ ] **Recherche textuelle** dans un **formulaire contrôlé** (`SearchBar`) : un `<input>` relié à un état et un bouton « Rechercher ». La recherche se lance à la **soumission du formulaire** (bouton ou touche Entrée, avec `e.preventDefault()`). L'affichage se met à jour **dynamiquement**, par l'état React et sans rechargement de page.
- [ ] **Filtre par domaine** (`CategoryFilter`, `<select>` contrôlé) relié au paramètre `subject`. Un changement de domaine relance la recherche. La liste est définie dans `utils/constants.js` :

| Libellé affiché | Valeur `subject` |
|---|---|
| Tous les domaines | *(vide)* |
| Programmation | `programming` |
| Développement web | `web development` |
| JavaScript | `javascript` |
| Bases de données | `databases` |
| Réseaux informatiques | `computer networks` |
| Intelligence artificielle | `artificial intelligence` |
| Mathématiques | `mathematics` |

> Vérification obligatoire à l'étape 3 : tester chaque valeur dans le navigateur
> (`https://openlibrary.org/search.json?subject=web%20development&limit=5`) et remplacer
> toute valeur qui renvoie 0 résultat.

#### 8.1.3 Règles de construction de la requête
| Mot-clé | Domaine | Requête envoyée |
|---|---|---|
| rempli | aucun | `q=<mot-clé>` |
| rempli | choisi | `q=<mot-clé>&subject=<domaine>` |
| vide | choisi | `subject=<domaine>` |
| vide | aucun | recherche par défaut `q=programming` (affichée aussi au premier chargement de la page) |

- Le mot-clé est nettoyé avec `trim()` avant l'envoi.

#### 8.1.4 Règle d'affichage de la catégorie
Les sujets bruts d'Open Library contiennent souvent des valeurs non pertinentes (« Accessible book », « Protected DAISY »…). La catégorie affichée est donc déterminée ainsi, dans l'ordre :
1. si un domaine est sélectionné dans le filtre → son libellé ;
2. sinon, le premier élément de `subject` qui correspond (sans tenir compte de la casse) à une valeur de la liste des domaines → son libellé ;
3. sinon → « Général ».

#### 8.1.5 États réseau
- [ ] **Chargement** : `Spinner` affiché pendant la requête, et contenu précédent masqué.
- [ ] **Erreur** (réseau, timeout, statut HTTP en erreur) : `ErrorMessage` avec un texte convivial, par ex. « Impossible de charger les ressources. Vérifiez votre connexion. ».
- [ ] **Aucun résultat** : `EmptyState`, par ex. « Aucune ressource ne correspond à votre recherche. ».
- [ ] L'appel est fait dans un `useEffect` qui dépend des critères de recherche validés (`[motCleSoumis, domaine]`). La fonction de nettoyage annule la requête précédente avec un **`AbortController`** (`signal` passé à Axios), et une annulation n'est pas affichée comme une erreur.
- [ ] Accessibilité des états : `Spinner` porte `role="status"` (avec un texte masqué « Chargement… »), et `ErrorMessage` porte `role="alert"`. Ce sont de simples attributs HTML, pas une fonctionnalité.
- [ ] Comportement normal, à connaître : soumettre **exactement la même recherche** une deuxième fois ne relance pas l'API, car les dépendances du `useEffect` n'ont pas changé.

#### 8.1.6 Page détail `/ressources/:id`
- [ ] Lien « Voir les détails » sur chaque carte, vers `/ressources/:id`.
- [ ] L'`id` est récupéré avec `useParams()`.
- [ ] **Données de base** : la carte transmet la ressource normalisée via `<Link to=… state={{ resource }}>`. La page la lit avec `useLocation().state`, si elle est présente.
- [ ] **Données complètes** : appel à `works/{id}.json`, avec affichage de :
  - la couverture grande taille (`covers[0]` de l'œuvre ou `coverId` reçu) ;
  - le titre ;
  - la description (le champ peut être une **chaîne** ou un **objet `{ value }`** : gérer les deux cas, sinon « Aucune description disponible ») ;
  - les sujets (8 au maximum, en badges) ;
  - la date de première publication si elle est disponible.
- [ ] **Auteur(s)** : `works/{id}.json` ne contient **pas** les noms, seulement des références (`authors[].author.key`).
  - Si l'auteur a été reçu via `state`, l'afficher directement.
  - Sinon (URL ouverte directement ou après un rafraîchissement), appeler `/authors/{key}.json` pour la **première** référence et afficher `name`.
- [ ] Bouton favori (même comportement que sur la carte) et bouton « Retour » (`useNavigate(-1)`).
- [ ] Spinner, message d'erreur et cas « ressource introuvable » (réponse 404) gérés ici aussi.

### Module 2 — Favoris (`/favoris`)
- [ ] **Ajout / retrait** : `FavoriteButton` sur chaque carte. C'est une icône cœur (`bi-heart` / `bi-heart-fill`) avec `aria-label` « Ajouter aux favoris » ou « Retirer des favoris ».
- [ ] **Dédoublonnage** : `toggleFavorite` vérifie l'existence par `id` avant d'ajouter (voir 7.4), donc aucun doublon n'est possible.
- [ ] **Vue dédiée** `/favoris` qui réutilise `ResourceCard`.
- [ ] **Persistance** `localStorage` (`skillup_favoris`) : les favoris restent après un rafraîchissement ou la fermeture de l'onglet.
- [ ] **Réactivité** : retirer un favori le fait disparaître immédiatement de la liste, sans rechargement.
- [ ] Liste vide : `EmptyState` (« Vous n'avez encore aucun favori. ») avec un lien vers `/ressources`.

### Module 3 — Révisions (`/revisions`)
- [ ] **Structure** : voir 7.2.
- [ ] **Formulaire contrôlé** (`TaskForm`) :

| Champ | Élément | Règle |
|---|---|---|
| Titre | `<input type="text">` | **Obligatoire** : vide ou uniquement des espaces → erreur « Le titre est obligatoire. » |
| Description | `<textarea>` | Facultatif (énoncé : « description facultative ») |
| Échéance | `<input type="date">` | **Obligatoire** → erreur « L'échéance est obligatoire. » |
| Statut | — | « En cours » par défaut à la création |

> Justification : l'énoncé qualifie explicitement la description de « facultative » et
> la liste parmi les champs de la tâche avec le titre et la date limite ; la date limite
> fait donc partie des champs attendus. Aucune autre règle (ex. refus des dates passées)
> n'est ajoutée.

- [ ] Les messages d'erreur s'affichent **sous le champ concerné** (`is-invalid` + `invalid-feedback` de Bootstrap). La tâche n'est pas ajoutée tant qu'il y a une erreur.
- [ ] Le formulaire est réinitialisé après un ajout réussi.
- [ ] **Liste dynamique** (`TaskItem`) : titre, description (si elle existe), échéance au format `JJ/MM/AAAA`, badge de statut coloré (« En cours » orange, « Terminée » vert). Les dates sont formatées **à partir de la chaîne** `YYYY-MM-DD` (découpage), sans `new Date("YYYY-MM-DD")`, pour éviter le décalage de fuseau horaire.
- [ ] **Actions** : bouton qui bascule le statut (En cours ↔ Terminée) et bouton de suppression.
- [ ] **Filtres** (`TaskFilter`) : 3 boutons, Toutes / En cours / Terminées, le filtre actif étant mis en valeur. Le filtre est un **état d'affichage**, et la liste filtrée est calculée sans modifier l'état des tâches.
- [ ] **Barre de progression** (`ProgressBar`, composant Bootstrap `progress`) :
  - `pourcentage = total === 0 ? 0 : Math.round(terminees / total * 100)` ;
  - affichage du texte « X / Y tâches terminées (Z %) ».
- [ ] **Persistance** `localStorage` (`skillup_taches`).
- [ ] Liste vide :
  - aucune tâche → « Aucune tâche de révision pour le moment. » ;
  - aucune tâche pour le filtre choisi → « Aucune tâche dans cette catégorie. ».

### Module 4 — Assistant IA (`/assistant`)

#### 8.4.1 API Gemini
- `POST https://generativelanguage.googleapis.com/v1beta/models/{MODELE}:generateContent`
- En-tête `x-goog-api-key: import.meta.env.VITE_AI_API_KEY`
- Corps : `{ contents: [{ parts: [{ text: consigne + question }] }] }`
- Réponse : `response.data.candidates[0].content.parts[0].text`
- `{MODELE}` est un modèle « flash » gratuit. **Son nom exact est à vérifier dans Google AI Studio** lors de la création de la clé, puis il est défini dans `utils/constants.js`.
- Consigne placée avant la question : « Tu es un assistant pédagogique. Réponds en français, de façon claire et concise, à un étudiant en informatique. »
- Une instance Axios dédiée dans `aiService.js`, avec `timeout: 30000`.

#### 8.4.2 Fonctionnalités
- [ ] **Formulaire contrôlé** : un `<textarea>` relié à un état React, avec son `<label>`.
- [ ] **Validation d'envoi** : le bouton **« Poser la question »** est désactivé si `question.trim() === ""`.
- [ ] **Chargement** : texte « L'assistant réfléchit… » avec un spinner. Le bouton est désactivé pendant l'appel.
- [ ] **Erreurs** : message convivial selon le cas :

| Cas | Message |
|---|---|
| Clé absente (`VITE_AI_API_KEY` vide) | « Clé API non configurée. Ajoutez-la dans le fichier .env.local, puis relancez npm run dev. » |
| 400 / 403 (clé invalide) | « Clé API invalide. Vérifiez votre configuration. » |
| 429 (quota dépassé) | « Trop de requêtes. Réessayez dans quelques instants. » |
| 5xx, timeout ou réseau | « Le service est momentanément indisponible. Réessayez plus tard. » |
| Réponse sans texte (`candidates` vide ou absent, ex. réponse bloquée par le modèle) | « L'assistant n'a pas pu répondre à cette question. Essayez de la reformuler. » |

> Le texte de la réponse est lu avec une vérification (`candidates?.[0]?.content?.parts?.[0]?.text`).
> S'il est absent, c'est le dernier cas du tableau qui s'applique, au lieu d'un plantage.

- [ ] **Résultat** : le **texte brut** renvoyé par le modèle, dans un **encadré stylisé et lisible** (carte, bordure colorée, `white-space: pre-wrap`). Pas de parsing JSON complexe ni de rendu Markdown.
- [ ] La question posée reste visible au-dessus de la réponse.
- [ ] **Clé jamais en dur** dans le code.

### Module 5 — Navigation globale et UX (`/`)
- [ ] Routeur client avec les routes de la section 6.
- [ ] **Navbar persistante** (`Navbar`) avec `NavLink` et page active mise en valeur. Elle se replie en menu burger sur mobile (composant `navbar-toggler` de Bootstrap, piloté par un état React `isOpen`).
- [ ] **Accueil** (`Home`) :
  - présentation courte de SkillUp ;
  - **aperçu statistique de l'activité** avec 4 cartes `StatCard` : Favoris, Tâches au total, Tâches terminées, Progression (%) ;
  - statistiques calculées à partir des états `favoris` et `taches` reçus par props, aucune donnée inventée.
- [ ] **Design responsive**, ergonomique et soigné (section 9 : thème sombre orange, verre, focus visible).

## 9. Charte graphique — « Orange · verre sombre »

Cette section décrit l'apparence de l'application. Elle n'ajoute aucune fonctionnalité. Références visuelles : canvas **SkillUp — Écrans**, page « Sombre · à coder » (seule page à reproduire), et **SkillUp Design System** (tokens, `bundle.css`).

### 9.1 Principes
- Base **Bootstrap 5** (grille, utilitaires) + **bootstrap-icons** ; police **Urbanist** (Google Fonts, 400 à 800).
- **Thème sombre uniquement.** Le thème clair visible dans les maquettes est une exploration : il n'est pas codé et il n'y a pas de bouton de thème.
- Une seule couleur de marque : l'**orange**. Pas de rouge, pas de violet, pas de jaune en fond.

### 9.2 Couleurs (variables CSS dans `:root`, fichier `global.css`)

| Variable | Valeur | Usage |
|---|---|---|
| `--canvas` | `#07080A` | fond de page |
| `--accent-500` | `#FF6B2C` | bouton principal, onglet actif, barre de progression, point du logo (texte noir dessus) |
| `--accent-text` | `#FF9A5E` | orange utilisé comme texte (liens, « Voir les révisions ») |
| `--text` / `--text-muted` / `--text-subtle` | `#F4F5F7` / `#A6A8AF` / `#8E9098` | texte principal / secondaire / discret (≥ 12 px) |
| `--snow` | `#F4F5F7` | bouton blanc « quitter la page » (Explorer, Retour) |
| `--mint` | `#8FE6C9` | statut « Terminée » uniquement |
| `--amber` | `#FFC970` | statut « En cours » uniquement (badge, jamais en fond de page) |
| `--error-ink` | `#FF9A5E` | messages d'erreur, toujours avec l'icône `bi-exclamation-circle` |

Contrastes vérifiés : texte 15,6:1, secondaire 7,2:1, orange texte 8,4:1, noir sur orange 6,8:1.

### 9.3 Matériau « verre » et fond
- **Une seule classe de carte : `.glass`** — fond `rgba(12,13,16,.58)` + léger dégradé blanc, bordure `rgba(255,255,255,.13)`, reflet haut `inset 0 1px 0 rgba(255,255,255,.16)`, coins `24px`.
- `backdrop-filter: blur(24px)` **uniquement** sur la navbar et la barre d'onglets mobile (classe `.glass--float`). Les cartes n'ont pas de flou (performance).
- Fond de page : **2 halos orange fixes** (`position: fixed`, `filter: blur(110px)`, opacité ≈ 0,3), jamais un halo par carte.
- Motif « marches » du logo : SVG en fond du coin haut-droit, opacité 5–7 %, jamais derrière du texte.

### 9.4 Composants
- **Navbar** : pilule de verre flottante, logo à gauche ; `NavLink` actif = pilule orange (texte noir), `aria-current="page"`. Pas de badge compteur.
- **Boutons** : principal orange · secondaire verre · blanc pour quitter la page (Explorer les ressources, Retour). Flèche ↗ après le libellé.
- **Carte ressource** : couverture à gauche, badge catégorie orange clair, titre, auteur, année ; cœur en haut à droite, bouton rond ↗ en bas à droite.
- **Bouton favori** : 2 états — « Ajouter aux favoris » (verre) / « Retirer des favoris » (orange clair + cœur plein).
- **Tâche** : case à cocher, titre (barré si terminée), description, date `JJ/MM/AAAA`, badge statut, corbeille.
- **Champs** : fond verre, bordure orange au focus ; erreur affichée **à la soumission**, sous le champ.
- **Chiffres** : `font-variant-numeric: tabular-nums` ; les grands chiffres sont blancs, l'orange reste un accent (point, barre).

### 9.5 Grille et responsive
- Ressources et Favoris : 1 colonne (< 576 px), 2 (≥ 768), 3 (≥ 992), 4 (≥ 1400).
- Mobile (< 576 px) : la navbar devient une **barre d'onglets en bas** (5 onglets, icône + libellé 11 px, zone tactile ≥ 44 px) ; le formulaire Révisions passe au-dessus de la liste ; boutons pleine largeur.

### 9.6 Accueil — valeurs calculées, jamais en dur
Les blocs de l'Accueil affichent uniquement des données déjà présentes (aucune nouvelle fonctionnalité) :
- date du jour : `new Date()` formatée en français ;
- 4 `StatCard` : favoris, tâches au total, terminées, progression `% = terminées / total` (0 si aucune tâche) ;
- prochaines tâches : les 3 tâches `en_cours` triées par `dueDate` ; « dans N jours » calculé à partir d'aujourd'hui ;
- répartition : en cours / terminées, et échéances « en retard / cette semaine / plus tard » calculées sur les tâches en cours ;
- derniers favoris : les 3 derniers éléments du tableau `favoris`.

### 9.7 Accessibilité et focus
- `:focus-visible` sur tous les éléments interactifs : `outline: none; box-shadow: 0 0 0 2px var(--canvas), 0 0 0 6px var(--accent-500);`
- `alt` sur les images, `<label>` sur chaque champ, `aria-label` sur les boutons à icône seule (cœur, ↗, corbeille), `role="status"` / `role="alert"`.
- Mouvement : 120 / 200 / 320 ms, `transform` et `opacity` uniquement, désactivé par `prefers-reduced-motion`.

### 9.8 Hors périmètre (même si visible dans un canvas)
Splash, connexion, inscription (écrans « concept »), thème clair, page 404, badge compteur, bouton « Réessayer », suggestions de questions cliquables.

## 10. Sécurité et configuration

- `.env.local` contient `VITE_AI_API_KEY=...`. Il est **ignoré par git** (`*.local` dans `.gitignore`) et **non livré**.
- `.env.example` est livré, avec `VITE_AI_API_KEY=` vide.
- Si la clé est absente, l'Assistant affiche le message prévu (8.4.2) au lieu de planter.
- **Vite ne relit pas `.env.local` à chaud** : après toute modification de ce fichier, il faut arrêter puis relancer `npm run dev`. Sinon, la clé reste considérée comme absente.
- **Limite connue, à savoir expliquer en soutenance** : une variable préfixée `VITE_` est intégrée au code envoyé au navigateur, elle est donc visible dans les outils de développement. C'est acceptable dans ce projet pédagogique sans backend. En production, l'appel passerait par un serveur intermédiaire qui garde la clé.

## 11. Livrables (§6 de l'énoncé)

1. **Archive `.zip`** contenant tout le code source, **sans** `node_modules`, `dist` ni `.env.local`.
2. **`README.txt` à la racine**, selon le modèle ci-dessous.
3. **Soutenance** de 10 minutes : démonstration en direct, puis questions individuelles (voir section 13).

### Modèle de `README.txt`
```
SkillUp — Application Web React d'apprentissage
Module : Frameworks Web (React.js) — IIT 3ème Licence GLSI — 2026-2027

Membres du binôme :
- Prénom NOM
- Prénom NOM

Prérequis : Node.js 22 LTS recommandé (minimum 20.19, exigé par Vite).
Vérifier avec : node -v

1. Installer les dépendances :
   npm install

2. Configurer la clé de l'assistant IA :
   - Copier le fichier .env.example et le renommer en .env.local
   - Créer une clé gratuite sur Google AI Studio (https://aistudio.google.com)
   - Coller la clé après VITE_AI_API_KEY= dans .env.local
   - Important : si vous modifiez .env.local alors que le serveur tourne,
     arrêtez-le (Ctrl+C) puis relancez npm run dev.

3. Lancer le projet :
   npm run dev
   puis ouvrir l'adresse affichée (par défaut http://localhost:5173)
```

## 12. Plan de développement (étape par étape)

Chaque étape est réalisée **seule**, puis testée et validée par le binôme. Elle fait ensuite l'objet d'un **commit git** (ex. `etape-3 : catalogue`) avant de passer à la suivante.

| Étape | Contenu | Critère de validation |
|---|---|---|
| **0** | Initialisation : `npm create vite@latest`, installation des dépendances, `git init`, nettoyage du template, arborescence, imports Bootstrap, `.env.example` / `.env.local` | `npm run dev` affiche « SkillUp », aucune erreur console |
| **1** | Layout et routing : `App.jsx` (BrowserRouter + routes), `Navbar` (NavLink + burger), 6 pages vides | Navigation sans rechargement, lien actif mis en valeur |
| **2** | Fondations : `useLocalStorage`, `constants.js`, `helpers.js`, `Spinner`, `ErrorMessage`, `EmptyState`, `global.css` | Composants affichables, une valeur de test persiste après F5 |
| **3** | Module 1 : `openLibraryService`, `Resources`, `SearchBar`, `CategoryFilter`, `ResourceCard` (prop `resource` seule ; les props du bouton favori sont ajoutées à l'étape 5) | Recherche et filtre OK selon 8.1.3, valeurs `subject` vérifiées, spinner, erreur et état vide visibles |
| **4** | Module 1 : `ResourceDetail` (`/ressources/:id`), auteur via `state` ou `/authors` | Détail OK depuis une carte **et** en ouvrant l'URL directement |
| **5** | Module 2 : état des favoris et callbacks dans `App`, `FavoriteButton`, page `Favorites` | Ajout et retrait sans doublon, persistance après F5 |
| **6** | Module 3 : état des tâches et callbacks dans `App`, `Revisions`, `TaskForm`, `TaskItem`, `TaskFilter`, `ProgressBar` | Validation, actions, 3 filtres, progression, persistance |
| **7** | Module 4 : `aiService`, page `Assistant` | Question → réponse, bouton désactivé, chargement, 5 cas d'erreur |
| **8** | Module 5 : `Home` avec `StatCard` | Les statistiques reflètent favoris et tâches |
| **9** | Finitions : responsive, charte graphique, accessibilité | Rendu correct sur mobile, tablette et desktop |
| **10** | Recette (section 14), `npm run lint`, `npm run build`, `README.txt`, archive `.zip` | Tous les points de la checklist cochés, lint et build sans erreur |

**Avant chaque étape**, l'agent présente d'abord un **plan d'implémentation** (fichiers touchés, logique prévue). Il ne code qu'après l'accord du binôme (mode Planning d'Antigravity).

## 13. Organisation du binôme et préparation de la soutenance

Cette section concerne l'organisation du travail. Elle n'ajoute **rien** à l'application.

### 13.1 Répartition indicative
| Membre A | Membre B |
|---|---|
| Étapes 1, 3, 4, 5 (routing, catalogue, détail, favoris) | Étapes 2, 6, 7, 8 (fondations, révisions, assistant, accueil) |
| Étapes 0, 9 et 10 réalisées ensemble | |

**Règle** : chaque membre **relit et explique** à l'autre le code de ses étapes avant le commit, car les questions de la soutenance sont individuelles et portent sur tout le code.

### 13.2 Scénario de démonstration (environ 6 minutes)
Avant la démo, saisir à la main 2 ou 3 favoris et 3 ou 4 tâches, dont une terminée, pour que l'Accueil affiche de vraies statistiques.

1. **Accueil** : présentation et statistiques.
2. **Ressources** : recherche par mot-clé, filtre par domaine, recherche sans résultat (état vide), détail d'une ressource.
3. **Favoris** : ajout depuis une carte, doublon impossible, F5 montre la persistance, retrait.
4. **Révisions** : soumission avec un titre vide (erreur affichée), ajout, bascule du statut, filtres, barre de progression, F5.
5. **Assistant** : bouton désactivé quand le champ est vide, question, chargement, réponse.
6. **Responsive** : réduire la fenêtre et montrer le menu burger.

Vérifier la clé Gemini **la veille** (quota, validité).

**Plan B si internet tombe** : préparer quelques captures d'écran (ou une courte vidéo) du catalogue et de l'assistant. Elles servent **uniquement de secours** : l'énoncé exige une démonstration en direct. Les favoris et les révisions restent démontrables hors ligne grâce au `localStorage`, c'est un bon argument à donner.

### 13.2 bis Entraînement à la modification en direct
Le jury peut demander une petite modification pendant la soutenance. Chaque membre s'entraîne à faire seul, en moins de 2 minutes :
- ajouter un domaine dans `utils/constants.js` ;
- changer le nombre de résultats (`limit`) dans `openLibraryService.js` ;
- modifier le libellé d'un statut ou d'un message d'erreur ;
- changer la couleur d'un badge de statut dans `global.css`.

> Ces modifications sont des **exercices d'entraînement** : elles ne sont pas livrées et l'agent ne doit pas les appliquer.

### 13.3 Questions probables (à préparer par chaque membre)
- Pourquoi `useState` ? Pourquoi `useEffect`, et que contient chaque tableau de dépendances ?
- Que se passe-t-il avec un tableau de dépendances vide, ou sans tableau du tout ?
- Pourquoi les favoris et les tâches sont-ils dans `App.jsx` et pas dans les pages ?
- Comment les données et les callbacks circulent-ils entre les composants (props) ?
- Pourquoi ne pas utiliser `push` sur un état ? Montrer un exemple immuable.
- À quoi sert la `key` dans un `map()` et pourquoi pas l'index ?
- Comment fonctionne `useLocalStorage` (lecture initiale, écriture) ?
- Pourquoi Axios plutôt que `fetch()` ? Comment les erreurs et le chargement sont-ils gérés ?
- Pourquoi annuler la requête dans la fonction de nettoyage du `useEffect` ?
- Comment fonctionne `NavLink` ? Et `useParams` ?
- Comment la clé API est-elle protégée, et quelle est la limite de cette protection ?
- Pourquoi voit-on **deux requêtes** dans l'onglet Réseau en développement ? (Réponse : `StrictMode` monte, démonte puis remonte chaque composant ; le premier appel est annulé par l'`AbortController` de la fonction de nettoyage. Ça n'arrive pas en production.)

## 14. Checklist de recette finale (conformité à l'énoncé)

**Fonctionnel**
- [ ] Les 6 routes de la section 6 fonctionnent, et seulement celles-là ; NavLink actif.
- [ ] Catalogue : cartes, recherche (4 cas de 8.1.3), filtre par domaine, spinner, erreur, état vide.
- [ ] Détail : fonctionne depuis une carte et en ouvrant l'URL directement (auteur affiché).
- [ ] Favoris : ajout/retrait, pas de doublons, page dédiée, persistance, réactivité.
- [ ] Révisions : validation (titre, échéance), liste, bascule du statut, suppression, 3 filtres, progression, persistance.
- [ ] Assistant : textarea contrôlé, bouton désactivé si vide, chargement, 5 cas d'erreur (dont réponse vide), texte brut dans un encadré.
- [ ] Accueil avec aperçu statistique réel.
- [ ] Responsive vérifié (mobile, tablette, desktop).

**Technique**
- [ ] Composants fonctionnels uniquement.
- [ ] `useState` / `useEffect` avec des dépendances correctes, aucun avertissement dans la console.
- [ ] Aucune mutation d'état : rechercher `push(`, `splice(`, `.sort(`, `.reverse(` dans `src/`.
- [ ] Chaque `map()` a une `key` stable : rechercher `key={index` / `key={i` dans `src/` (aucun résultat).
- [ ] Clé API absente du code : rechercher `AIza` dans `src/` (aucun résultat).
- [ ] Aucune fonctionnalité absente de l'annexe A.
- [ ] `npm run lint` sans erreur.
- [ ] `npm run build` sans erreur.
- [ ] Ajout d'une tâche testé depuis un téléphone (adresse IP du PC, `npm run dev -- --host`).

**Livrable**
- [ ] Archive sans `node_modules`, `dist` ni `.env.local`.
- [ ] `README.txt` à la racine, conforme au modèle (section 11), avec les noms remplis.
- [ ] Test final : dézipper dans un nouveau dossier, puis `npm install` → `.env.local` → `npm run dev`. Tout fonctionne.

## 15. Règles pour l'agent IA d'Antigravity

1. Lire ce cahier des charges **en entier** avant chaque étape.
2. **L'énoncé est la base** : ne réaliser que ce qui figure dans l'annexe A. Si une idée n'y est pas, ne pas la coder et la signaler.
3. Avant de coder, **présenter un plan d'implémentation** de l'étape et attendre l'accord. Ensuite, ne réaliser **que l'étape demandée**, puis **s'arrêter** et attendre la validation.
4. Ne jamais ajouter de page, de route, de fonctionnalité ou de dépendance absente de ce document.
5. Respecter **strictement** la stack (section 3), les contraintes (section 4) et l'arborescence (section 5).
6. Écrire du code **simple et lisible**, avec des noms explicites et de courts commentaires en français : les étudiants doivent pouvoir l'expliquer en soutenance.
7. À la fin de chaque étape : lister les fichiers créés ou modifiés, indiquer comment tester, et confirmer les points de la checklist couverts.
8. Ne jamais écrire de clé API dans le code.

---

## Annexe A — Traçabilité énoncé → implémentation

Chaque fonctionnalité de l'application correspond à une exigence de l'énoncé. **Rien d'autre n'est développé.**

| Exigence de l'énoncé | Où elle est réalisée |
|---|---|
| M1 — Affichage en cartes (titre, auteur, domaine) | `ResourceCard`, 8.1.2 |
| M1 — Recherche textuelle via formulaire | `SearchBar`, 8.1.2, 8.1.3 |
| M1 — Filtre catégoriel | `CategoryFilter`, 8.1.2, 8.1.4 |
| M1 — Vue détaillée `/ressources/:id` (binôme) | `ResourceDetail`, 8.1.6 |
| M1 — Gestion des résultats vides | `EmptyState`, 8.1.5 |
| M1 — États réseau (spinner, erreurs) | `Spinner`, `ErrorMessage`, 8.1.5 |
| M2 — Ajout / retrait sur chaque carte | `FavoriteButton`, `toggleFavorite` |
| M2 — Dédoublonnage | `toggleFavorite` (vérification par `id`) |
| M2 — Vue dédiée `/favoris` | `Favorites` |
| M2 — Persistance localStorage | `useLocalStorage('skillup_favoris')` |
| M2 — Réactivité sans rechargement | état React dans `App` |
| M3 — Structure d'une tâche | 7.2 |
| M3 — Formulaire contrôlé avec validation et messages d'erreur | `TaskForm` |
| M3 — Liste dynamique | `TaskItem` |
| M3 — Bascule du statut et suppression | `toggleTaskStatus`, `deleteTask` |
| M3 — Filtres Toutes / En cours / Terminées | `TaskFilter` |
| M3 — Barre de progression (binôme) | `ProgressBar` |
| M3 — Persistance localStorage | `useLocalStorage('skillup_taches')` |
| M4 — Formulaire contrôlé (textarea) | `Assistant` |
| M4 — Bouton désactivé si vide | `Assistant` |
| M4 — État de chargement | `Assistant` |
| M4 — Gestion des erreurs | `Assistant`, 8.4.2 |
| M4 — Texte brut dans un encadré stylisé | `Assistant` |
| M4 — Clé dans `.env.local` via `import.meta.env` | `aiService`, section 10 |
| M5 — 5 routes minimum | `App.jsx`, section 6 |
| M5 — Navbar persistante avec NavLink | `Navbar` |
| M5 — Design responsive, Bootstrap encouragé | section 9 |
| M5 — Aperçu statistique sur l'Accueil (binôme) | `Home`, `StatCard` |
| §5 — Vite, React 18+, composants fonctionnels | sections 3 et 4 |
| §5 — useState / useEffect, dépendances rigoureuses | section 4 |
| §5 — Immutabilité, props, keys, modularité | sections 4, 5 et 7.4 |
| §6 — Zip sans node_modules + README.txt | section 11 |

## Annexe B — Modifications par rapport à la version 1

| Type | Modification |
|---|---|
| Correction | Détail : récupération du nom de l'auteur (via `state` ou `/authors/{key}.json`) |
| Correction | Règle d'affichage de la catégorie (8.1.4) au lieu de `subject[0]` |
| Correction | Retrait des ajouts hors énoncé : Footer, page 404, badge compteur, exemples de questions cliquables, bouton « Réessayer », refus des dates passées |
| Amélioration | Règles de construction de la requête selon le mot-clé et le domaine (8.1.3) |
| Amélioration | Recherche par soumission du formulaire (fidèle à « mot-clé saisi dans un formulaire ») |
| Amélioration | Dates formatées à partir de la chaîne, sans décalage de fuseau horaire |
| Amélioration | Annulation des requêtes avec `AbortController` |
| Amélioration | Ordre du plan : le bouton favori et ses props sont ajoutés à l'étape 5 |
| Amélioration | 4 cas d'erreur Gemini, dont le quota dépassé (429) |
| Ajout | Annexe A : traçabilité énoncé → implémentation |
| Ajout | Section 13 : répartition du binôme, scénario de démo, questions probables (organisation uniquement) |
| Ajout | Modèle de `README.txt`, commit git par étape, test final du zip |

## Annexe C — Modifications de la version 3

Aucune de ces modifications n'ajoute de page, de route, de fonctionnalité ou de dépendance.

| Type | Modification | Lien avec l'énoncé |
|---|---|---|
| Correction | Assistant : cas « réponse sans texte » (5ᵉ cas d'erreur), lecture sécurisée de la réponse | M4 : gestion des erreurs |
| Simplification | Identifiant des tâches : `Date.now().toString()` (fonctionne aussi hors localhost) | M3, §5 (`key` stable) |
| Correction | Redémarrage de `npm run dev` après modification de `.env.local` (README + message d'erreur + section 10) | M4, §6 (README) |
| Amélioration | `role="status"` / `role="alert"` sur le spinner et les erreurs | M5 : interface soignée |
| Amélioration | Note : même recherche relancée = pas de nouvel appel | M1 |
| Vérification | `npm run lint` et `npm run build` dans le plan et la recette, test sur téléphone | §5 bonnes pratiques, M5 responsive |
| Méthode | L'agent présente un plan avant chaque étape | Organisation (hors application) |
| Correction | Modèle de `README.txt` : Node.js 22 LTS recommandé, minimum 20.19 (exigence de Vite ; « Node 18 » empêchait le lancement) | §6 (README) |
| Soutenance | Question sur le double appel (StrictMode), entraînement à la modification en direct, plan B réseau (secours uniquement) | §6 soutenance |

## Annexe D — Modifications de la version 4 (charte)

| Type | Changement |
|---|---|
| Remplacement | Section 9 : charte « Moderne coloré » (violet → cyan) remplacée par « Orange · verre sombre », alignée sur le Design System et le canvas d'écrans |
| Décision | Thème sombre uniquement ; thème clair et écrans concept hors périmètre (9.1, 9.8) |
| Précision | Accueil : liste des valeurs calculées (9.6) ; focus clavier visible (9.7) ; grille 4 colonnes ≥ 1400 px (9.5) |
| Aucun ajout | Aucune fonctionnalité nouvelle : la section 9 ne décrit que l'apparence |
