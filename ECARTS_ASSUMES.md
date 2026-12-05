# SkillUp — Écarts assumés par rapport au cahier des charges

Le cahier des charges (`CAHIER_DES_CHARGES.md`) demande de ne développer que ce qui figure dans l'annexe A (règle en tête du document, checklist §14 : « Aucune fonctionnalité absente de l'annexe A »).
Le binôme a choisi de conserver plusieurs éléments qui sortent de ce cadre. Ce document explique lesquels, pourquoi, et comment ils restent isolés du reste du projet.

## 1. Traduction de l'interface (FR / EN / عربي)

**Ce qui existe :** un sélecteur de langue dans la barre de navigation. Le choix est enregistré dans le localStorage (`skillup_language`). L'arabe s'affiche de droite à gauche (`dir="rtl"`).

**Pourquoi le garder :** l'application s'adresse à des étudiants de l'IIT, qui travaillent couramment en français, en anglais et en arabe. La traduction ne crée aucune nouvelle page ni donnée métier : elle change seulement l'affichage des libellés.

**Comment c'est isolé :**

- Tout le code est dans `src/i18n/` : la fonction de traduction `translations.js`, les dictionnaires `dictionaries/en.js` et `dictionaries/ar.js`, le contexte de langue et le HOC `withLocalization`.
- **Chargement à la demande :** les deux dictionnaires (≈ 160 et 200 kB dans le site construit) sont chargés par import dynamique, seulement quand l'étudiant choisit l'anglais ou l'arabe. En français, aucun n'est téléchargé : le fichier commun `helpers` est passé de 413 kB à 59 kB. Au démarrage dans une autre langue, `main.jsx` attend le dictionnaire avant le premier affichage (pas de flash en français) ; le sélecteur ne change de langue qu'une fois le dictionnaire arrivé, et garde la langue actuelle si le chargement échoue.
- Les données métier (favoris, tâches, conversations) ne sont jamais traduites ni modifiées.
- En français, la langue source, le HOC renvoie le JSX tel quel, sans aucun traitement.
- On peut retirer la fonctionnalité en supprimant `src/i18n/`, le sélecteur de la Navbar et les appels `withLocalization(...)`.

**Le Context API :** le §3 interdit le Context API *pour les données métier*. Ici, il ne transporte que la langue choisie, qui est une préférence d'affichage. Les favoris et les tâches restent gérés comme demandé : état dans `App.jsx`, passés en props et enregistrés avec `useLocalStorage`.

**Pourquoi un HOC (`withLocalization`) :** les textes de l'interface sont écrits en français directement dans le JSX, comme le reste du projet. Le HOC traduit le JSX produit par un composant, sans toucher à son code : un composant devient traduisible en une ligne (`export default withLocalization(Composant)`), et le retirer ne change rien d'autre. L'autre solution, appeler `t('clé')` sur chaque texte, aurait demandé de réécrire les centaines de libellés de tous les composants et de rendre le JSX plus difficile à lire. Le HOC est un motif React classique (composant d'ordre supérieur) : une fonction qui prend un composant et renvoie un composant enrichi.

**Limite connue :** `withLocalization` appelle le composant comme une fonction de rendu, `Component(props)`, pour traduire son JSX. Les hooks du composant s'exécutent donc dans le HOC. C'est valable parce que le composant enveloppé ne change jamais, mais seuls les textes écrits directement dans le JSX de ce composant sont traduits. Le fonctionnement est expliqué en commentaire dans `src/i18n/withLocalization.jsx`.

## 2. Mode clair

**Ce qui existe :** un bouton soleil / lune dans la barre de navigation. Le mode sombre reste le mode par défaut. Le choix est enregistré dans le localStorage (`skillup_theme`) et appliqué avant l'affichage par un petit script dans `index.html`, pour éviter un flash de couleur au chargement.

**Pourquoi le garder :** confort de lecture en plein jour et accessibilité (certaines personnes lisent mal un texte clair sur fond sombre).

**Comment c'est isolé :** le thème est un seul attribut, `data-theme`, posé sur `<html>`. Les règles du mode clair sont regroupées sous `[data-theme='light']` dans `global.css`. Aucun composant ne change de comportement selon le thème.

## 3. Couleurs de la charte

Le §9 du cahier indique une couleur primaire violette (`#6C5CE7`). L'application utilise l'identité visuelle orange sur fond sombre définie dans les maquettes du dossier `nv/` (« SkillUp Brand Identity — Orange · Dark & Light »). La structure est la même (Bootstrap 5, bootstrap-icons, variables CSS dans `global.css`) ; seules les valeurs des couleurs changent.

## 4. Studio de l'assistant (fiches, quiz, cartes mentales…)

**Ce qui existe :** dans `/assistant`, un bouton « Studio » ouvre un panneau qui transforme une réponse dans l'un des 10 formats de `STUDIO_FORMATS` (`src/utils/constants.js`) : résumé, rapport, quiz, flashcards, diapositives, carte mentale, infographie, audio, vidéo et image (`src/components/assistant/Studio*.jsx`). Ces formats demandent au modèle une réponse JSON, qui est ensuite analysée.

- **Audio et vidéo :** la voix off est lue par la synthèse vocale du navigateur (`speechSynthesis`) ; aucun fichier audio n'est demandé à Gemini. La vidéo est un enchaînement de scènes animées, exportable en WebM quand le navigateur le permet (`src/utils/mediaExport.js`).
- **Export :** chaque format peut être téléchargé (texte, SVG ou PNG). Le fichier est créé dans le navigateur, sans serveur.

**Écart :** le Module 4 demande d'afficher le **texte brut** de la réponse, sans parsing JSON ni rendu Markdown.

**Comment c'est isolé :** le parcours exigé reste le parcours par défaut. Une question posée sans ouvrir le Studio affiche le texte brut dans l'encadré stylisé, avec le bouton désactivé si le champ est vide, l'indicateur de chargement et les 5 cas d'erreur. Le Studio n'apparaît que si l'utilisateur clique sur son bouton. La langue des formats suit la langue choisie dans l'interface.

**Limite connue :** les voix disponibles et l'export vidéo dépendent du navigateur. Si l'export WebM n'est pas pris en charge, le bouton d'export vidéo n'est simplement pas affiché.

## 5. Fiches de cours par sujet

**Ce qui existe :** un lien depuis une ressource ouvre une fiche de cours sur son sujet (chapitres, quiz, progression). Les sujets les plus courants ont une fiche rédigée à la main (`src/data/subjectCatalog.js`, `src/data/subjectCourses.js`). Les autres ont une fiche construite automatiquement à partir du sujet Open Library (`src/utils/subjectBuilder.js`).

**Choix faits pour rester honnête et dans les routes :**

- Le §6 limite l'application à six routes. La fiche s'affiche donc **dans `/ressources`**, avec le paramètre `?fiche=<sujet>` ; aucune route n'a été ajoutée. L'ancien nom `?sujet=` reste accepté pour ne pas casser les liens déjà enregistrés.
- Une fiche construite automatiquement porte l'étiquette « Fiche générée automatiquement » et invite à vérifier les notions dans les ouvrages.
- Un sujet hors informatique (par exemple « Gardening ») n'a pas de fiche : un court message le dit et propose de chercher des ouvrages sur ce thème dans le catalogue.
- La progression est enregistrée dans `skillup_subject_progress`.

## 6. Session de concentration et quiz éclair

**Ce qui existe :** sur l'accueil, un bloc de suivi propose un minuteur de concentration (type Pomodoro) et un quiz éclair (`src/components/HomeFocusAnalytics.jsx`, `src/components/focus/`). Les sessions et les scores sont enregistrés dans `skillup_focus_sessions` et `skillup_flash_quiz_stats`. La durée de chaque mode (Focus 25, Deep 50, Sprint 15, Pause 5 min par défaut) se règle avec les boutons − / + (de 5 en 5 min, de 1 en 1 pour la pause, dans des bornes fixées dans `focusUtils.js`), seulement quand le minuteur est arrêté ; elle est gardée dans `skillup_focus_durations`, et « Par défaut » la remet à sa valeur d'origine. Pendant le décompte, un tic-tac discret (généré par Web Audio, sans fichier son) marque chaque seconde, et un carillon signale la fin. Les deux sons sont **coupés par défaut** ; le bouton haut-parleur de l'accueil les active. Même activé, le tic-tac ne joue que sur l'accueil, pour ne pas gêner sur les autres pages (le carillon de fin, lui, sonne partout). Le son ne démarre qu'après un clic, car les navigateurs bloquent l'audio avant toute interaction.

**Minuteur global et pastille Focus :** le minuteur vit au niveau de l'application et non plus dans le bloc de l'accueil. Changer de page ne l'arrête donc plus. Sa logique est dans un hook, `useFocusTimer` (`src/hooks/useFocusTimer.js`), appelé une seule fois dans `App.jsx`. Son résultat est passé en props à `Home` (puis `HomeFocusAnalytics`) et à `FocusIsland`, comme les favoris et les tâches. Il n'y a **pas de Context** : le §3 l'interdit pour les données métier, et les sessions (`skillup_focus_sessions`) et la tâche liée en sont.

**Performance :** `App` ne garde que ce qui change rarement : le mode, le statut, l'heure de fin, les secondes restantes au moment d'une pause et la tâche liée. Le décompte affiché est calculé par `useFocusCountdown` (`src/hooks/`) dans les deux seuls composants qui le montrent : la jauge de l'accueil et le temps de la pastille. Chacun a son petit intervalle et ne se réaffiche qu'au changement de seconde. La fin de session est détectée par un seul `setTimeout` réglé sur l'heure de fin. Mesuré pendant une session : sur 5 secondes, `App`, `Home` et `Resources` ne se réaffichent plus du tout (avant : une fois par seconde, avec toutes les pages et la traduction) ; seuls la jauge ou le temps de la pastille se réaffichent, 5 fois. Hors de l'accueil, une pastille flottante (`FocusIsland.jsx`) affiche le mode, le temps restant et la tâche liée, avec les boutons Pause / Reprendre et Arrêter. Elle se place sous la barre de navigation sur ordinateur et au-dessus de la barre d'onglets sur mobile. Un clic sur la pastille ramène au minuteur de l'accueil. Une session finie hors de l'accueil reste signalée (« Session terminée ») jusqu'à ce que l'étudiant ferme la pastille. L'idée vient d'une vidéo d'inspiration (« îlot dynamique »). Aucune nouvelle clé localStorage : le décompte en cours n'est pas sauvegardé, donc recharger la page l'arrête, comme avant.

**Pourquoi le garder :** il complète le Module 3 (révisions) par un usage quotidien. Il ne modifie ni les favoris ni les tâches.

## 7. Barre d'onglets mobile

**Ce qui existe :** sous 576 px, une barre d'onglets fixe en bas de l'écran (`.mobile-tabbar`) donne accès aux mêmes pages que la barre de navigation. Elle ne crée aucune route ; c'est une deuxième présentation des mêmes liens, pensée pour le pouce.

## 8. Clés localStorage

Le §7.3 définit deux clés : `skillup_favoris` et `skillup_taches`. L'application en utilise douze dans le localStorage. Les onze premières sont déclarées dans `src/utils/constants.js` et gérées par `useLocalStorage`, avec une exception en lecture seule : l'accueil lit `skillup_conversations` directement pour afficher un résumé de l'activité de l'assistant (`getAssistantActivitySummary`, `src/utils/helpers.js`), sans jamais l'écrire. La douzième est lue et écrite directement par le service Open Library (`src/services/openLibraryService.js`), en dehors de React :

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
| `skillup_focus_durations` | Durées choisies pour les modes Focus, Deep, Sprint et Pause (boutons − / +) | Écart 6 |
| `skillup_language` | Langue de l'interface | Écart 1 |
| `skillup_theme` | Thème clair ou sombre | Écart 2 |
| `skillup_ol_saved_v1` | Résultats Open Library enregistrés 7 jours | Écart 11 |

Les données lues sont validées avant usage (par exemple `sanitizeTaches`, `sanitizeFavoris`, `sanitizeConversations`) : une valeur corrompue est remplacée par la valeur initiale au lieu de casser la page.

Le service Open Library utilise aussi le **sessionStorage**, qui s'efface à la fermeture de l'onglet : `skillup_ol_cache_v1:*` (réponses gardées 5 minutes), `skillup_ol_outage_until` (panne retenue 2 minutes) et, en développement seulement, `skillup_simulate_outage` (mode démo de l'écart 11).

## 9. Modification des tâches et annulation des suppressions

**Ce qui existe :** une tâche peut être modifiée sur place (titre, description, échéance), avec les mêmes règles que le formulaire d'ajout. Après la suppression d'une tâche ou le retrait d'un favori, un message « … · Rétablir » reste affiché 6 secondes et permet de remettre l'élément à sa place.

**Pourquoi :** sans cela, une faute de frappe obligeait à supprimer puis recréer la tâche, et un clic malheureux faisait perdre un élément sans retour possible. Ces deux ajouts ne changent ni la structure des données ni les clés localStorage.

## 10. Outils de test (devDependencies)

Le §3 fixe les dépendances de l'application. Le projet ajoute en plus, **en dépendances de développement seulement**, `vitest`, `jsdom`, `@testing-library/react` et `@testing-library/dom`, pour des tests automatiques (`npm test`), et `oxlint` pour la vérification du code (`npm run lint`). Ces outils ne sont pas inclus dans l'application construite (`npm run build`). La commande `npm run check` lance la vérification, les tests puis la construction.

## 11. Fonctionnement quand Open Library ne répond pas

Open Library peut être en panne (c'était le cas en décembre 2026, pour tous les utilisateurs). Sans précaution, la page `/ressources` restait vide. L'application réagit maintenant ainsi :

- **Résultats enregistrés :** chaque réponse réussie d'Open Library (première page d'une recherche, fiche d'un ouvrage ouverte, nom d'auteur) est gardée 7 jours dans le localStorage (`skillup_ol_saved_v1`, 30 entrées au plus, soit ≈ 210 Ko, pour laisser de la place aux favoris et aux tâches). Pendant une panne, une recherche déjà faite affiche ces résultats, et une fiche déjà ouverte s'affiche avec sa description.
- **Catalogue de secours :** pour une recherche jamais faite, l'application montre les ouvrages correspondants parmi 59 livres de référence (`src/data/offlineCatalog.js`), avec un court résumé en français. Les livres sont réels : leurs identifiants Open Library viennent de Wikidata (propriété P648).
- **Rapidité :** l'application retient une panne pendant 2 minutes. Pendant ce temps, les résultats de secours s'affichent tout de suite au lieu d'attendre 10 secondes à chaque recherche. Lors d'une première visite, ils apparaissent après 4 secondes sans réponse, puis sont remplacés dès qu'Open Library répond.
- **Retour automatique :** pendant une panne, Open Library est revérifié toutes les 60 secondes quand l'onglet est visible ; la page se met à jour toute seule dès qu'il répond.
- **Messages justes :** un bandeau indique toujours que les résultats ne viennent pas d'Open Library, avec un bouton « Réessayer ». Une fiche inaccessible affiche « Erreur de chargement » et non plus « Ressource introuvable ». Quand Open Library refuse la recherche elle-même (« Recherche impossible », erreur 400 à 499), la renvoyer échouerait encore : la carte propose alors « Réinitialiser la recherche » au lieu de « Réessayer ».
- **Mode démo :** en développement uniquement (`npm run dev`), `?panne=1` dans l'adresse simule une panne, avec l'étiquette « Panne simulée (démo) » ; `?panne=0` l'arrête. Ce mode n'existe pas dans le site construit.

## 12. Assistant : historique, outils, dictée et fichiers

**Ce qui existe :**

- **Plusieurs conversations :** une barre latérale (`src/components/assistant/AssistantSidebar.jsx`) garde l'historique. On peut chercher, épingler, renommer, supprimer une conversation, la ranger dans un projet et l'exporter en fichier `.txt`. Clés : `skillup_conversations` et `skillup_assistant_projects`.
- **Outils :** quatre interrupteurs (`ASSISTANT_TOOLS`, `src/utils/constants.js`). « Mes révisions » ajoute au contexte envoyé à Gemini le titre et l'échéance de 8 tâches en cours au plus ; « Mes favoris » ajoute le titre, l'auteur et la catégorie de 8 favoris au plus (`buildActiveToolsContext`, `src/utils/assistantHelpers.js`) ; « Mode Tuteur » et « Mode Synthèse » changent seulement le style de la réponse. Clé : `skillup_assistant_tools`.
- **Dictée vocale :** un bouton micro remplit le champ avec la reconnaissance vocale du navigateur (`SpeechRecognition`, `src/pages/Assistant.jsx`).
- **Fichier joint :** un fichier texte ou code de 50 Ko au plus est lu dans le navigateur (`FileReader`) et ajouté à la question envoyée à Gemini.

**Pourquoi le garder :** un étudiant pose plusieurs questions sur plusieurs jours ; sans historique, il perd ses réponses en changeant de page. Les outils évitent de recopier ses révisions dans la question.

**Comment c'est isolé :**

- Le parcours exigé ne change pas : textarea contrôlé, bouton désactivé si le champ est vide, chargement, 5 cas d'erreur, texte brut.
- Les outils « Mes révisions » et « Mes favoris » sont **désactivés par défaut** : rien de personnel n'est envoyé à Gemini sans un clic de l'utilisateur.
- La dictée n'est proposée que si le navigateur la prend en charge ; sinon, un message le dit. Le micro demande toujours l'autorisation du navigateur.

**Langue de la dictée :** elle suit la langue de l'interface : `fr-FR`, `en-US` ou `ar-TN` (`SPEECH_LANGUAGES`, `src/pages/Assistant.jsx`).

## 13. Catalogue : tri, « Charger plus », « Planifier une révision » et sélection de l'accueil

**Ce qui existe :**

- **Tri et pagination** (`src/pages/Resources.jsx`) : tri par pertinence, date ou titre, gardé dans l'adresse (`?tri=`), et un bouton « Charger plus » qui ajoute la page suivante d'Open Library.
- **« Planifier une révision »** (`src/components/PlanRevisionButton.jsx`), sur un favori ou une fiche d'ouvrage : ouvre `/revisions` avec un formulaire pré-rempli. Il ne reste qu'à choisir l'échéance ; la validation du Module 3 s'applique normalement.
- **Sélection d'ouvrages sur l'accueil** (`src/components/HomeMediaCarousel.jsx`) : quelques livres de référence, avec le bouton favori, pour commencer sans recherche.

**Pourquoi le garder :** ils relient les modules entre eux (une ressource devient une tâche de révision) sans créer de route ni de donnée nouvelle : les tâches et les favoris gardent la structure du §7.

## 14. Adresse inconnue

**Ce qui existe :** une adresse qui ne correspond à aucune des six routes (par exemple `/abc`) affiche « Page introuvable » avec un bouton « Retour à l'accueil », au lieu d'une page vide.

**Pourquoi ce n'est pas une nouvelle page :** c'est la route `path="*"` de `App.jsx`, le filet de sécurité du routeur. Elle réutilise le composant `EmptyState` existant ; aucun fichier n'a été ajouté dans `src/pages/`.

## Ce qui n'a pas été ajouté

Pour rester dans l'esprit du cahier, les éléments suivants ont été volontairement retirés ou écartés : page de connexion, écran d'introduction, gestion des comptes, backend et dépendances d'exécution non listées au §3.

Les boutons « Réessayer » ont d'abord été retirés, puis remis là où une nouvelle tentative a un sens : erreur réseau du catalogue et d'une fiche d'ouvrage (`Resources.jsx`, `ResourceDetail.jsx`), ressources d'une fiche de sujet (`SubjectResourcesSection.jsx`) et erreur d'affichage d'une page (`ErrorBoundary.jsx`).

## Rendu final

Conformément au §11, l'archive `.zip` ne contient ni `node_modules`, ni `dist`, ni `.env.local`. Le dossier `nv/` contient des copies de travail des documents (maquettes, anciennes versions du cahier). Il n'est pas nécessaire au fonctionnement de l'application : le binôme décide s'il doit figurer dans l'archive.
