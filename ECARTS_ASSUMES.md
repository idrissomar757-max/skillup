# SkillUp — Écarts assumés par rapport au cahier des charges

Le cahier des charges (`CAHIER_DES_CHARGES.md`) demande de ne développer que ce qui figure dans l'annexe A (règle en tête du document, checklist §14 : « Aucune fonctionnalité absente de l'annexe A »).
Le binôme a choisi de conserver plusieurs éléments qui sortent de ce cadre. Ce document explique lesquels, pourquoi, et comment ils restent isolés du reste du projet.

## 1. Traduction de l'interface (FR / EN / عربي)

**Ce qui existe :** un sélecteur de langue dans la barre de navigation. Le choix est enregistré dans le localStorage (`skillup_language`). L'arabe s'affiche de droite à gauche (`dir="rtl"`).

**Pourquoi le garder :** l'application s'adresse à des étudiants de l'IIT, qui travaillent couramment en français, en anglais et en arabe. La traduction ne crée aucune nouvelle page ni donnée métier : elle change seulement l'affichage des libellés.

**Comment c'est isolé :**

- Tout le code est dans `src/i18n/` : le dictionnaire `translations.js`, le contexte de langue et le HOC `withLocalization`.
- Les données métier (favoris, tâches, conversations) ne sont jamais traduites ni modifiées.
- En français, la langue source, le HOC renvoie le JSX tel quel, sans aucun traitement.
- On peut retirer la fonctionnalité en supprimant `src/i18n/`, le sélecteur de la Navbar et les appels `withLocalization(...)`.

**Le Context API :** le §3 interdit le Context API *pour les données métier*. Ici, il ne transporte que la langue choisie, qui est une préférence d'affichage. Les favoris et les tâches restent gérés comme demandé : état dans `App.jsx`, passés en props et enregistrés avec `useLocalStorage`.

**Limite connue :** `withLocalization` appelle le composant comme une fonction de rendu, `Component(props)`, pour traduire son JSX. Les hooks du composant s'exécutent donc dans le HOC. C'est valable parce que le composant enveloppé ne change jamais, mais seuls les textes écrits directement dans le JSX de ce composant sont traduits. Le fonctionnement est expliqué en commentaire dans `src/i18n/withLocalization.jsx`.

## 2. Mode clair

**Ce qui existe :** un bouton soleil / lune dans la barre de navigation. Le mode sombre reste le mode par défaut. Le choix est enregistré dans le localStorage (`skillup_theme`) et appliqué avant l'affichage par un petit script dans `index.html`, pour éviter un flash de couleur au chargement.

**Pourquoi le garder :** confort de lecture en plein jour et accessibilité (certaines personnes lisent mal un texte clair sur fond sombre).

**Comment c'est isolé :** le thème est un seul attribut, `data-theme`, posé sur `<html>`. Les règles du mode clair sont regroupées sous `[data-theme='light']` dans `global.css`. Aucun composant ne change de comportement selon le thème.

## 3. Couleurs de la charte

Le §9 du cahier indique une couleur primaire violette (`#6C5CE7`). L'application utilise l'identité visuelle orange sur fond sombre définie dans les maquettes du dossier `nv/` (« SkillUp Brand Identity — Orange · Dark & Light »). La structure est la même (Bootstrap 5, bootstrap-icons, variables CSS dans `global.css`) ; seules les valeurs des couleurs changent.

## 4. Studio de l'assistant (fiches, quiz, cartes mentales…)

**Ce qui existe :** dans `/assistant`, un bouton « Studio » ouvre un panneau qui transforme une réponse en fiche, quiz, flashcards, carte mentale, infographie, image ou audio (`src/components/assistant/Studio*.jsx`). Ces formats demandent au modèle une réponse JSON, qui est ensuite analysée.

**Écart :** le Module 4 demande d'afficher le **texte brut** de la réponse, sans parsing JSON ni rendu Markdown.

**Comment c'est isolé :** le parcours exigé reste le parcours par défaut. Une question posée sans ouvrir le Studio affiche le texte brut dans l'encadré stylisé, avec le bouton désactivé si le champ est vide, l'indicateur de chargement et les 5 cas d'erreur. Le Studio n'apparaît que si l'utilisateur clique sur son bouton. La langue des formats suit la langue choisie dans l'interface.

## 5. Fiches de cours par sujet

**Ce qui existe :** un lien depuis une ressource ouvre une fiche de cours sur son sujet (chapitres, quiz, progression). Les sujets les plus courants ont une fiche rédigée à la main (`src/utils/subjectCatalog.js`, `subjectCourses.js`). Les autres ont une fiche construite automatiquement à partir du sujet Open Library (`src/utils/subjectBuilder.js`).

**Choix faits pour rester honnête et dans les routes :**

- Le §6 limite l'application à six routes. La fiche s'affiche donc **dans `/ressources`**, avec le paramètre `?fiche=<sujet>` ; aucune route n'a été ajoutée. L'ancien nom `?sujet=` reste accepté pour ne pas casser les liens déjà enregistrés.
- Une fiche construite automatiquement porte l'étiquette « Fiche générée automatiquement » et invite à vérifier les notions dans les ouvrages.
- Un sujet hors informatique (par exemple « Gardening ») n'a pas de fiche : un court message le dit et propose de chercher des ouvrages sur ce thème dans le catalogue.
- La progression est enregistrée dans `skillup_subject_progress`.

## 6. Session de concentration et quiz éclair

**Ce qui existe :** sur l'accueil, un bloc de suivi propose un minuteur de concentration (type Pomodoro) et un quiz éclair (`src/components/HomeFocusAnalytics.jsx`, `src/components/focus/`). Les sessions et les scores sont enregistrés dans `skillup_focus_sessions` et `skillup_flash_quiz_stats`.

**Pourquoi le garder :** il complète le Module 3 (révisions) par un usage quotidien. Il ne modifie ni les favoris ni les tâches.

## 7. Barre d'onglets mobile

**Ce qui existe :** sous 576 px, une barre d'onglets fixe en bas de l'écran (`.mobile-tabbar`) donne accès aux mêmes pages que la barre de navigation. Elle ne crée aucune route ; c'est une deuxième présentation des mêmes liens, pensée pour le pouce.

## 8. Clés localStorage

Le §7.3 définit deux clés : `skillup_favoris` et `skillup_taches`. L'application en utilise dix, toutes déclarées dans `src/utils/constants.js` et lues avec `useLocalStorage` :

| Clé | Contenu | Fonctionnalité |
|---|---|---|
| `skillup_favoris` | Ressources favorites | Module 2 (exigée) |
| `skillup_taches` | Tâches de révision | Module 3 (exigée) |
| `skillup_conversations` | Historique de l'assistant | Module 4 |
| `skillup_assistant_projects` | Projets regroupant des conversations | Module 4 |
| `skillup_assistant_tools` | Outils activés dans l'assistant (ex. partager ses révisions avec l'IA) | Module 4 |
| `skillup_subject_progress` | Progression dans les fiches de cours | Écart 5 |
| `skillup_focus_sessions` | Sessions de concentration | Écart 6 |
| `skillup_flash_quiz_stats` | Scores du quiz éclair | Écart 6 |
| `skillup_language` | Langue de l'interface | Écart 1 |
| `skillup_theme` | Thème clair ou sombre | Écart 2 |

Les données lues sont validées avant usage (par exemple `sanitizeTaches`, `sanitizeFavoris`, `sanitizeConversations`) : une valeur corrompue est remplacée par la valeur initiale au lieu de casser la page.

## 9. Modification des tâches et annulation des suppressions

**Ce qui existe :** une tâche peut être modifiée sur place (titre, description, échéance), avec les mêmes règles que le formulaire d'ajout. Après la suppression d'une tâche ou le retrait d'un favori, un message « … · Rétablir » reste affiché 6 secondes et permet de remettre l'élément à sa place.

**Pourquoi :** sans cela, une faute de frappe obligeait à supprimer puis recréer la tâche, et un clic malheureux faisait perdre un élément sans retour possible. Ces deux ajouts ne changent ni la structure des données ni les clés localStorage.

## 10. Outils de test (devDependencies)

Le §3 fixe les dépendances de l'application. Le projet ajoute en plus, **en dépendances de développement seulement**, `vitest`, `jsdom`, `@testing-library/react` et `@testing-library/dom`, pour des tests automatiques (`npm test`), et `oxlint` pour la vérification du code (`npm run lint`). Ces outils ne sont pas inclus dans l'application construite (`npm run build`). La commande `npm run check` lance la vérification, les tests puis la construction.

## Ce qui n'a pas été ajouté

Pour rester dans l'esprit du cahier, les éléments suivants ont été volontairement retirés ou écartés : page de connexion, écran d'introduction, gestion des comptes, backend, boutons « Réessayer » et dépendances d'exécution non listées au §3.

## Rendu final

Conformément au §11, l'archive `.zip` ne contient ni `node_modules`, ni `dist`, ni `.env.local`. Le dossier `nv/` contient des copies de travail des documents (maquettes, anciennes versions du cahier). Il n'est pas nécessaire au fonctionnement de l'application : le binôme décide s'il doit figurer dans l'archive.
