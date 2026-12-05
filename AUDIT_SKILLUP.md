# AUDIT SkillUp — erreurs, points faibles et plan de correction

Étude réalisée le 4 décembre 2026 sur une copie du dossier `D:\Skillup` : 94 fichiers de `src/`, configuration et `ECARTS_ASSUMES.md`.

**Ce qui a été fait :**
- `npm run lint`, `npm test` et `npm run build` ;
- une seconde passe de lint plus stricte ;
- une relecture des services, des hooks, de `App.jsx` et des pages ;
- des tests dans un vrai navigateur (Chrome sans interface) : les 6 routes plus une URL inconnue, à 375 px et 1280 px.

**Limites de l'étude :**
- Open Library et Gemini n'étaient pas joignables depuis l'environnement de test. Le catalogue en ligne et les erreurs IA 400 / 403 / 429 / 5xx / réponse vide n'ont donc **pas** été testés en conditions réelles.
- La largeur 768 px n'a pas été testée.
- Des fichiers étaient en cours de modification pendant l'étude. Refaites `npm run check` avant de commencer.

---

## 1. Bilan rapide

| Vérification | Résultat |
|---|---|
| `npm run lint` (configuration du projet) | ✅ 0 erreur |
| `npm test` | ❌ **1 test échoue sur 62** (`subjectBuilder.test.js`). `npm run check` s'arrête donc avant le build |
| `npm run build` | ✅ OK, mais 813 kB de JS chargés dès l'accueil |
| Console du navigateur (6 routes) | ✅ aucun avertissement React. Seul avertissement : « No routes matched » sur une URL inconnue |
| Débordement horizontal à 375 et 1280 px | ✅ aucun |
| localStorage corrompu (favoris, tâches, conversations) | ✅ aucune page ne plante |
| Formulaire de tâche | ✅ messages exacts du cahier (« Le titre est obligatoire. », « L'échéance est obligatoire. ») |
| Progression | ✅ 0 % → 33 % après une tâche terminée, conservée après F5 |
| Favoris | ✅ ajout, retrait, pas de doublon, page /favoris |
| Assistant | ✅ bouton désactivé si vide, message exact « Clé API non configurée… » |
| Recherches §4 (`push`, `splice`, `sort`, `reverse`, `AIza`) | ✅ rien qui touche un état React |
| `key` construites avec l'index | ❌ **9 cas déguisés** (voir E-02) |

**Points forts à mettre en avant en soutenance :**
- Gestion des erreurs réseau très complète : AbortController, délai maximal, nouvelle tentative limitée.
- `useLocalStorage` avec validation des données.
- Immutabilité respectée partout.
- Tests automatiques et accessibilité soignée (aria, focus).

---

## 2. Problèmes détectés

Gravité :
- **Bloquant** : empêche une exigence ou le livrable.
- **Majeur** : bug visible, non-conformité ou gros risque en soutenance.
- **Mineur** : qualité, performance ou confort.

| ID | Gravité | Problème | Preuve |
|---|---|---|---|
| E-01 | **Bloquant** | Un test échoue, donc `npm run check` est KO. Le test vérifie le contraste (WCAG) des pastilles « flow » en thème clair, mais son expression régulière impose `width="108"`, alors que le code calcule maintenant une largeur variable. C'est le **test** qui est obsolète, pas forcément le code. | `src/utils/subjectBuilder.test.js:488` (regex) vs `src/utils/subjectBuilder.js:1155` (`width="${stepBadgeW}"`) |
| E-02 | **Majeur** (§4) | 9 `key` construites avec la position dans le tableau, sous un autre nom de variable (`pos`, `idx`, `pointPos`…). La recherche `key={index` de la checklist §14 ne les trouve pas, mais un jury attentif, oui. | `StudioMindMapViewer.jsx:126`, `StudioSlidesViewer.jsx:108`, `StudioInfographicViewer.jsx:116` et `:131`, `StudioVideoViewer.jsx:302`, `SubjectDetailView.jsx:665`, `SubjectCourseChapters.jsx:359`, `SubjectMemoCard.jsx:89`, `focus/FocusQuizTab.jsx:117` |
| E-03 | **Majeur** (démo) | Hors ligne, la recherche par défaut affiche le **catalogue de secours** au lieu de l'`ErrorMessage`. La checklist M exige de montrer « l'erreur hors ligne ». Comportement voulu (écart 11), mais il faut savoir provoquer l'erreur : un mot-clé absent du catalogue de secours. | `pages/Resources.jsx:222-236` (`showFallback`) et `:286-293` |
| E-04 | **Majeur** (UX) | Une URL inconnue (ex. `/abc`) affiche une page **vide** sous la barre de navigation, avec un avertissement dans la console. | Test navigateur : `main` vide, « No routes matched location "/abc-inconnue" ». Aucune route `*` dans `App.jsx` |
| E-05 | **Majeur** (crédibilité) | `ECARTS_ASSUMES.md` contredit le code. Voir le détail sous le tableau. | `Resources.jsx:340`, `:398`, `ResourceDetail.jsx:280`, `:380` ; `services/openLibraryService.js:412-489` ; `utils/helpers.js:526` |
| E-06 | **Majeur** (§14 « aucune fonctionnalité hors annexe A ») | Fonctionnalités **non documentées** dans `ECARTS_ASSUMES.md` : saisie vocale (SpeechRecognition), import de fichier envoyé à Gemini, lecture audio/vidéo du Studio (speechSynthesis), export des conversations (`mediaExport.js`), tri et « Charger plus » dans le catalogue, épinglage et renommage des conversations. | `pages/Assistant.jsx` (SpeechRecognition, FileReader), `StudioAudioViewer.jsx`, `StudioVideoViewer.jsx`, `Resources.jsx:100` |
| E-07 | **Majeur** (performance) | Le dictionnaire de traduction EN + AR (`translations.js`, 430 Ko) est inclus dans le fichier commun `helpers-*.js` (409 kB, 130 kB gzip), **chargé sur chaque page, même en français**. Au total : 813 kB de JS et 429 kB de CSS dès l'accueil. | `dist/assets/helpers-*.js` contient les traductions. Mesure réseau : `/` = 813 kB JS |
| E-08 | **Majeur** (soutenance) | Fichiers très longs, difficiles à expliquer en 10 minutes : `helpers.js` (1 356 lignes), `subjectBuilder.js` (1 313), `Home.jsx` (1 053), `Assistant.jsx` (980), `HomeFocusAnalytics.jsx` (876), `openLibraryService.js` (864). La règle 7 exige un code explicable. | `wc -l` |
| E-09 | Mineur (soutenance) | `withLocalization` appelle chaque composant comme une fonction, ce qui fait exécuter ses hooks dans le HOC. Il est appliqué à 54 composants et parcourt tout leur JSX à chaque rendu. Pattern inhabituel : question piège probable. | `src/i18n/withLocalization.jsx` ; 54 appels `withLocalization(` |
| E-10 | Mineur | 18 props avec une valeur par défaut `= []` : un nouveau tableau à chaque rendu, ce qui peut relancer des `useMemo` ou `useEffect`. | `Home.jsx:208-209`, `Assistant.jsx:37`, `Revisions.jsx:53`, `Favorites.jsx:11`, `SubjectDetailView.jsx:45`, `:47`, `HomeFocusAnalytics.jsx:37-38`, `SubjectCourseChapters.jsx:9`, `:11`, `StudioPanel.jsx:22`, `AssistantSidebar.jsx:15`, `SubjectMiniQuiz.jsx:11`, `focus/*Chart.jsx` |
| E-11 | Mineur | La `value` du `LanguageContext` est recréée à chaque rendu, donc tous les composants traduits se re-rendent. | `src/i18n/LanguageContext.jsx:24` |
| E-12 | Mineur (soutenance) | Effet de gestion du focus difficile à expliquer : chaînes « sentinelles » `'__FALLBACK_FILTER__'` / `'__FALLBACK_FORM__'`, dépendances partielles signalées par le lint strict. | `pages/Revisions.jsx` (effet sur `filteredIdsKey`) |
| E-13 | Mineur | Pas de longueur maximale sur le titre et la description d'une tâche : un texte très long peut déformer la carte. | `components/TaskForm.jsx` (aucun `maxLength`) |
| E-14 | Mineur | Sur /favoris, les sujets bruts d'Open Library (« programming », « C ») s'affichent en anglais à côté de la catégorie traduite. | Test navigateur /favoris |
| E-15 | Info (sécurité) | Avec le préfixe `VITE_`, la clé Gemini est **intégrée au JavaScript** envoyé au navigateur. C'est imposé par l'énoncé, mais il faut le dire en soutenance, restreindre la clé dans Google AI Studio et ne jamais publier le site. | Section 10 du cahier ; `aiService.js:243` |
| E-16 | Info | Le lint du projet n'active que 3 règles. Le lint strict trouve E-02, E-10 et E-11 : il manque des règles pour éviter que ces erreurs reviennent. | `.oxlintrc.json` |

**Détail de E-05 (contradictions dans `ECARTS_ASSUMES.md`) :**
1. Le document dit que les boutons « Réessayer » ont été retirés, alors qu'il en existe 4.
2. Il annonce « 19 ouvrages » de secours, alors que le catalogue en affiche 59.
3. Il affirme que les « dix clés » sont « toutes lues avec useLocalStorage ». Or `skillup_ol_saved_v1` (localStorage) est écrite directement par `openLibraryService.js`, sans compter le cache de session `skillup_ol_cache_v1:*` et `skillup_ol_outage_until` (sessionStorage). Et `helpers.js` lit `skillup_conversations` sans passer par le hook.
4. Il cite `src/utils/subjectCatalog.js`, alors que le fichier est dans `src/data/`.

---

## 2 bis. Analyse détaillée de la page Ressources (`/ressources`)

**Méthode :**
- Relecture de `pages/Resources.jsx`, `services/openLibraryService.js`, `SearchBar`, `CategoryFilter` et `ResourceCard`.
- Tests dans Chrome avec une **fausse API Open Library**, pour simuler les réponses normales, vides, en erreur (400, 500), lentes (6 s), hors délai (12 s), arrivant dans le désordre, en double ou mal formées.
- Affichage vérifié à 375 et 768 px.

**Ce qui fonctionne (vérifié) :**
- Les 4 cas du §8.1.3 envoient les bons paramètres : `q` seul, `q` + `subject`, `subject` seul, et `q=programming` par défaut.
- « Charger plus » envoie bien `page=2` (20 → 40 cartes).
- Le tri est conservé dans l'URL (`?tri=new`), et un `?subject=` inconnu est retiré de l'URL.
- Course entre deux recherches : seule la dernière s'affiche (AbortController efficace). Les doublons et les ouvrages sans `key` sont filtrés.
- Délai de 10 s : message « La requête vers Open Library a expiré ». Erreur 500 : carte d'erreur et bouton « Réessayer ».
- Aucun débordement à 375 ou 768 px, aucune erreur React dans la console.

| ID | Gravité | Problème constaté | Cause (fichier:ligne) | Solution proposée |
|---|---|---|---|---|
| R-01 | **Majeur** | Une erreur **400 ou 404** (requête refusée par Open Library) affiche « Vérifiez votre connexion ». Pire : elle **active la mémoire de panne pendant 2 minutes**. Constaté pendant le test : `skillup_ol_outage_until` est écrit après la 400. Les recherches suivantes non mises en cache affichent alors directement le catalogue de secours avec « Open Library ne répond pas », alors que le service fonctionne. | `openLibraryService.js`, `classifyOpenLibraryError` : tout statut qui n'est ni 429 ni 5xx retombe dans `'network'`, et `OUTAGE_CATEGORIES` contient `'network'` | Ajouter une catégorie `'client'` pour les statuts 400 à 499 (sauf 429), **hors** `OUTAGE_CATEGORIES`, avec le message « Open Library n'a pas pu traiter cette recherche. Modifiez les mots-clés. ». Ajouter un test Vitest (voir le code sous le tableau). |
| R-02 | **Majeur** | La carte d'erreur affiche **toujours** le titre « Open Library ne répond pas », même pour un délai dépassé, un 429 ou une requête refusée. Le titre contredit le message. | `Resources.jsx:351` (titre écrit en dur) | Choisir le titre selon la catégorie : délai → « Open Library met trop de temps », 429 → « Trop de requêtes », client → « Recherche impossible », réseau ou serveur → « Open Library ne répond pas ». Exporter un `getOpenLibraryErrorTitle(err)` à côté de `getOpenLibraryErrorMessage`. |
| R-03 | **Majeur** (démo) | Hors ligne, la recherche par défaut affiche le catalogue de secours, pas l'`ErrorMessage` exigé par la checklist M. | Écart 11, voulu | Pas de code à changer : **préparer la démo**. Le mode panne du projet (`?panne=1`, actif seulement avec `npm run dev`) combiné à un mot-clé absent du catalogue de secours affiche l'erreur. Testé : `/ressources?panne=1&q=qqzzx` affiche la carte d'erreur, `?panne=0` arrête la panne. Variante sans ce mode : DevTools > Network > Offline et le même mot-clé. |
| R-04 | Mineur (UX) | Si Open Library met plus de 4 s (fréquent), **3 ouvrages de secours apparaissent puis sont remplacés** par 20 autres résultats : la page saute, et un clic sur une carte de secours peut tomber pendant le remplacement. Constaté avec une réponse en 6 s sur « javascript ». | `Resources.jsx:31` (`SLOW_FALLBACK_MS = 4000`) et `:255-259` | Solution simple : passer `SLOW_FALLBACK_MS` à 8 000 (le délai maximal est de 10 s) et, à partir de 4 s, garder le spinner avec le message « Open Library met du temps à répondre… ». Le secours ne s'affiche ainsi qu'en cas de vraie panne. |
| R-05 | Mineur (UX) | Le compteur affiche le nombre **chargé** (« 20 résultats ») et non le total trouvé par Open Library (`numFound`, souvent des milliers). « Charger plus » reste affiché quand il ne reste rien (calcul sur les documents bruts, y compris les documents invalides). | `Resources.jsx:278` et `:425` ; `searchResources` ne renvoie que `docs` | Faire renvoyer aussi `numFound` (ex. une nouvelle fonction `searchResourcesPage` qui renvoie `{ docs, total }`, pour ne pas casser les autres appels). Afficher « 20 sur 1 234 résultats » et calculer `hasMore = resources.length < total`. |
| R-06 | Mineur (comportement) | Retirer la pastille du domaine **lance aussi la recherche du texte tapé mais pas validé**. Constaté : brouillon « texte non validé » + clic sur × du domaine donne `?q=texte+non+validé`. | `Resources.jsx:462` : `updateUrlFilters(motCle, '')` utilise le brouillon | Utiliser `motCleSoumis` : `updateUrlFilters(motCleSoumis, '')`. Changer de domaine dans la liste (`handleDomainChange`) garde volontairement le brouillon (commentaire ligne 159) : à savoir justifier. |
| R-07 | **Majeur** (préventif) | Le stockage des « résultats enregistrés » (`skillup_ol_saved_v1`) peut atteindre **≈ 1,1 Mo** (120 entrées × ≈ 9,6 Ko, mesuré sur des recherches de 20 ouvrages). Il est entièrement relu à chaque recherche et réécrit à chaque réponse. Ce volume partage le quota de 5 Mo avec les favoris, les tâches et les conversations : si le quota est atteint, **les tâches ne sont plus enregistrées** (seul un avertissement s'affiche). | `openLibraryService.js` : `SAVED_MAX_ENTRIES = 120`, `readSavedStore` / `saveEntry` | Réduire `SAVED_MAX_ENTRIES` (ex. 30) et n'enregistrer que les recherches de page 1 et les œuvres consultées. Mesurer la taille avant / après (`localStorage.getItem('skillup_ol_saved_v1').length`). |
| R-08 | Mineur (soutenance) | Écriture `tableau[tableau.length] = valeur` au lieu de `push`. Ce sont des tableaux **locaux**, où `push` est autorisé, mais un jury peut y voir un **contournement de la recherche `push(`** de la checklist. | `openLibraryService.js:372` et `:533` | Écrire `entries.push(...)`, ou construire le tableau avec `map` / `filter`. Préparer la phrase : « l'immutabilité concerne l'état React, pas les variables locales ». |
| R-09 | Mineur | `isOutageSimulated()` est appelé **pendant le rendu** (`Resources.jsx:396`) et **écrit** dans le sessionStorage : un effet de bord dans le rendu. | `openLibraryService.js:55-70` | Séparer en deux : une lecture pure pour le rendu, et l'écriture du paramètre `?panne` une seule fois (dans le service au premier appel réseau, ou dans un `useEffect`). |
| R-10 | Mineur (UI) | Sur mobile, chaque carte mesure ≈ 300 px à cause de 2 pastilles de sujets en anglais (« Computer programming »…), donc 20 cartes font un long défilement. Les titres tronqués à 2 lignes n'ont pas d'infobulle. | `ResourceCard.jsx:73` (`slice(0, 2)`) et lignes 160-183 ; voir aussi E-14 | Une seule pastille sous 576 px, ou les sujets uniquement sur la page détail. Ajouter `title={safeTitle}` sur le lien du titre. |

**Code proposé pour R-01 (à faire valider dans le prompt R.1) :**
```js
// openLibraryService.js — classifyOpenLibraryError
const status = err.response?.status
if (status === 429) return 'rate_limit'
if (typeof status === 'number' && status >= 500) return 'server'
if (typeof status === 'number' && status >= 400) return 'client' // requête refusée : pas une panne
// … (timeout / network inchangés)

// getOpenLibraryErrorMessage
if (category === 'client') {
  return "Open Library n'a pas pu traiter cette recherche. Modifiez les mots-clés."
}
```
Attention :
- `getWorkDetails` utilise déjà un faux statut 404 pour « ressource introuvable » (`buildNotFoundError`). `ResourceDetail.jsx:223` teste le 404 **avant** d'appeler le message : la page détail continuera d'afficher « Ressource introuvable ».
- **Ouvrir un identifiant inexistant (`/ressources/OL000W`) active aujourd'hui la mémoire de panne**, car un vrai 404 d'Open Library est classé `'network'`. R-01 corrige aussi ce cas.
- Pour le contexte `'subject'` (`SubjectDetailView`), garder un message adapté aux sujets.

---

## 3. Règles communes (à respecter dans CHAQUE prompt)

> Chaque prompt demande à l'agent de relire cette section. Ne la modifiez pas sans vous mettre d'accord.

1. Lire `CAHIER_DES_CHARGES.md`, `ECARTS_ASSUMES.md`, `.agents/rules/skillup-regles.md` et ce fichier avant d'agir.
2. **Mode Planning** : présenter le plan (fichiers, lignes, logique) et **attendre notre accord** avant de modifier le code.
3. **Stack figée** : aucune nouvelle dépendance, `package.json` inchangé. Pas de TypeScript, Tailwind, Redux ni nouvelle bibliothèque.
4. **§4 du cahier** : composants fonctionnels, dépendances exactes des `useEffect`, aucune mutation d'état, `key` stable (jamais la position), données et callbacks par props.
5. **Charte** : variables de `global.css`, cartes `.glass`, Bootstrap 5 et bootstrap-icons.
6. **Plus petit changement possible.** Ne corriger que les ID demandés. Un autre problème repéré est ajouté en bas de ce fichier, section « Nouveaux constats ».
7. Après chaque modification : `npm run lint`, `npm test` et `npm run build` doivent passer. Vérifier ensuite dans le navigateur (localhost:5173) avec la console ouverte.
8. Aucune commande git qui modifie l'historique : nous faisons les commits nous-mêmes. Ne jamais toucher `CAHIER_DES_CHARGES.md`, `PLAN_SPRINTS.md`, `PROMPTS_ANTIGRAVITY.md` ni `.agents/`. Ne jamais afficher `.env.local`.
9. Code simple, commentaires courts en français.
10. Fin de prompt : walkthrough (fichiers modifiés, comment retester pas à pas, sortie lint / test / build), puis mise à jour du statut des ID dans la section 5 de ce fichier.

---

## 4. Plan de correction (9 phases, chaque phase = des prompts prêts à coller)

**Ordre recommandé :** une nouvelle conversation par prompt. Fais un commit à la fin de chaque phase validée.

| Phase | Objectif | ID | Prompts | Risque | Durée indicative |
|---|---|---|---|---|---|
| 0 | Préparation | — | commandes | — | 5 min |
| 1 | Remettre `npm run check` au vert | E-01 | 1.1 | Faible | 15 min |
| 2 | Conformité §4 : keys et règles de lint | E-02, E-16 | 2.1, 2.2 | Faible | 45 min |
| 2 bis | Page Ressources | R-01 à R-10 | R.1 à R.5 | Faible à moyen | 1 h 30 |
| 3 | Route inconnue | E-04 | 3.1 | Faible | 20 min |
| 4 | Performance | E-07, E-10, E-11 | 4.1, 4.2 | Moyen | 1 h |
| 5 | Petites corrections UX | E-13, E-14 | 5.1 | Faible | 20 min |
| 6 | Périmètre et documentation | E-05, E-06 | 6.1, 6.2 | Faible (doc) | 45 min |
| 7 | Préparation de la soutenance | E-03, E-08, E-09, E-12, E-15 | 7.1, 7.2, 7.3 | Aucun (lecture) | 1 h |
| 8 | *Optionnel* : découper `helpers.js` | E-08 | 8.1 | Moyen | 1 h |
| 9 | Vérification finale et livrable | tous | 9.1 + tests manuels | — | 45 min |

### Phase 0 — Préparation (dans ton terminal, pas dans l'agent)

```
git status
git switch -c fix/audit-skillup
npm install
npm run check
npm run dev
```

Note le résultat de `npm run check` : il doit montrer le même test en échec que E-01. Laisse `npm run dev` tourner dans un terminal à part.

---

### Phase 1 — Remettre `npm run check` au vert

**Prompt 1.1 — Test de contraste obsolète (E-01)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.

Problème E-01 : `npm test` échoue sur src/utils/subjectBuilder.test.js (test « respecte le contraste WCAG 2.1 AA … en thème clair », vers la ligne 488).
L'expression régulière impose width="108" pour les pastilles « flow », alors que src/utils/subjectBuilder.js (vers la ligne 1155) génère maintenant width="${stepBadgeW}" (largeur variable).

1. Lance `npm test` et confirme la cause exacte (affiche ce que la regex attend et ce que le SVG contient vraiment).
2. Détermine si c'est le test qui est obsolète ou le code qui a régressé. Le test doit continuer à vérifier le CONTRASTE (≥ 4.5:1) et l'absence des couleurs « leakyAccents ». Seule la contrainte sur la largeur doit tomber.
3. Propose la correction minimale (probablement : accepter une largeur numérique quelconque dans la regex) et attends mon accord.
4. Après accord : corrige, puis lance `npm run check` (lint + test + build), qui doit être entièrement vert.
5. Ne modifie pas subjectBuilder.js, sauf si tu prouves une vraie régression de contraste.
```

---

### Phase 2 — Conformité §4 : keys et règles de lint

**Prompt 2.1 — Remplacer les `key` basées sur la position (E-02)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.

Problème E-02 : le §4 du cahier interdit l'index du tableau dans une key, mais 9 keys utilisent la position sous un autre nom :
- src/components/assistant/StudioMindMapViewer.jsx:126
- src/components/assistant/StudioSlidesViewer.jsx:108
- src/components/assistant/StudioInfographicViewer.jsx:116 et :131
- src/components/assistant/StudioVideoViewer.jsx:302
- src/components/SubjectDetailView.jsx:665
- src/components/SubjectCourseChapters.jsx:359
- src/components/SubjectMemoCard.jsx:89
- src/components/focus/FocusQuizTab.jsx:117

1. Pour chaque cas, dis d'où vient la liste (données statiques, réponse de l'IA, état) et si deux éléments peuvent avoir le même texte.
2. Propose une key stable SANS la position :
   - un identifiant existant (id, uid) ;
   - sinon, le texte lui-même s'il est unique dans la liste ;
   - sinon, un identifiant ajouté UNE fois au moment où les données sont créées ou normalisées (jamais pendant le rendu, jamais Math.random dans le JSX).
3. Attends mon accord, puis applique.
4. Vérifie avec `npx oxlint -A react/react-in-jsx-scope -D react/no-array-index-key src` : 0 résultat attendu.
5. Ouvre dans le navigateur l'Assistant > Studio (carte mentale, diapos, infographie, vidéo), une fiche de cours et le quiz éclair de l'accueil. Aucun avertissement « key » dans la console.
6. Pour chaque cas, prépare une phrase pour la soutenance : « pourquoi cette key est stable ».
```

**Prompt 2.2 — Empêcher que ces erreurs reviennent (E-16)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.

Problème E-16 : .oxlintrc.json n'active que 3 règles, donc les erreurs E-02, E-10 et E-11 passent le lint.
1. Propose d'ajouter à .oxlintrc.json (sans nouvelle dépendance) :
   - "react/no-array-index-key": "error"
   - "react/no-object-type-as-default-prop": "warn"
   - "react/jsx-no-constructed-context-values": "warn"
2. Lance `npm run lint` avec cette configuration et liste ce qui apparaît.
3. Ne corrige rien d'autre : E-10 et E-11 seront corrigés en phase 4. Seules les erreurs de niveau "error" doivent être à zéro (E-02 déjà corrigé en 2.1).
4. Attends mon accord avant d'enregistrer le fichier.
```

---

### Phase 2 bis — Page Ressources

**Prompt R.1 — Classification et titres des erreurs (R-01, R-02)**
```
Lis la section 3 « Règles communes » et la section 2 bis d'AUDIT_SKILLUP.md, et applique-les.

Problèmes R-01 et R-02 de la page /ressources :
- R-01 : dans src/services/openLibraryService.js, classifyOpenLibraryError classe toute erreur HTTP 4xx (sauf 429) en 'network'. Conséquences :
  - un 400 affiche « Vérifiez votre connexion » ;
  - markOpenLibraryOutage active la mémoire de panne pendant 2 minutes (sessionStorage skillup_ol_outage_until), et les recherches suivantes affichent le catalogue de secours alors qu'Open Library fonctionne ;
  - un vrai 404 sur /works/… (identifiant inexistant) déclenche aussi cette fausse panne.
- R-02 : src/pages/Resources.jsx (vers la ligne 351) affiche toujours le titre « Open Library ne répond pas », même pour un délai dépassé, un 429 ou une requête refusée.

1. Écris d'abord des tests Vitest dans src/services/openLibraryService.test.js qui échouent aujourd'hui :
   - classifyOpenLibraryError({ response: { status: 400 } }) === 'client' (idem 404) ;
   - 429 → 'rate_limit', 503 → 'server', délai → 'timeout', aucune réponse → 'network' (inchangés) ;
   - après un échec 400 simulé, isOpenLibraryLikelyDown() reste false.
2. Propose la correction minimale :
   - catégorie 'client', absente de OUTAGE_CATEGORIES ;
   - message selon le contexte : catalog → « Open Library n'a pas pu traiter cette recherche. Modifiez les mots-clés. » ; subject et detail → message adapté ;
   - une fonction getOpenLibraryErrorTitle(err) utilisée par Resources.jsx.
   Attends mon accord.
3. Vérifie que ResourceDetail.jsx affiche toujours « Ressource introuvable » pour un 404 (il teste le statut 404 avant le message).
4. `npm run check`, puis dans le navigateur : la panne simulée (/ressources?panne=1&q=qqzzx) affiche toujours la carte d'erreur réseau ; /ressources/OL000W affiche « Ressource introuvable », puis une recherche normale n'affiche PAS de bandeau de panne.
```

**Prompt R.2 — Petits bugs de comportement et de lisibilité (R-06, R-08, R-09)**
```
Lis la section 3 « Règles communes » et la section 2 bis d'AUDIT_SKILLUP.md, et applique-les.

- R-06 : src/pages/Resources.jsx (vers la ligne 462). Retirer la pastille du domaine appelle updateUrlFilters(motCle, '') avec le BROUILLON du champ : un texte tapé mais pas validé est lancé comme recherche. Remplace par motCleSoumis. Ne change pas handleDomainChange (choix volontaire, commenté ligne 159), mais explique-moi en 2 phrases comment le justifier en soutenance.
- R-08 : src/services/openLibraryService.js (vers les lignes 372 et 533). `entries[entries.length] = …` et `keysToDelete[keysToDelete.length] = …` sont des tableaux locaux. Remplace par .push(…) (autorisé hors état React) ou par map/filter, sans changer le comportement.
- R-09 : isOutageSimulated() est appelé pendant le rendu (Resources.jsx, vers la ligne 396) et écrit dans le sessionStorage. Sépare une lecture pure (utilisée dans le rendu) de l'enregistrement du paramètre ?panne= (fait une seule fois, hors rendu). Le mode panne doit rester réservé à `npm run dev`.
Plan d'abord, puis attends mon accord. Ensuite `npm run check`, et teste : pastille domaine avec brouillon, ?panne=1, puis ?panne=0.
```

**Prompt R.3 — Pas de saut d'affichage quand Open Library est lent (R-04)**
```
Lis la section 3 « Règles communes » et la section 2 bis d'AUDIT_SKILLUP.md, et applique-les.

R-04 : avec SLOW_FALLBACK_MS = 4000 (src/pages/Resources.jsx, ligne 31), une réponse d'Open Library en 4 à 10 s affiche d'abord 3 ouvrages de secours, puis les remplace par 20 autres : la page saute.
Propose la solution la plus simple, sans dépendance :
- le secours ne s'affiche qu'en cas d'échec ou après 8 s ;
- entre 4 s et 8 s, le spinner reste affiché avec le message « Open Library met du temps à répondre… » (le composant Spinner accepte déjà un message) ;
- la panne déjà connue (isOpenLibraryLikelyDown) affiche toujours le secours tout de suite.
Attends mon accord, applique, puis vérifie que les tests de src/pages/Resources.test.jsx passent : adapte-les seulement si leur attente porte sur l'ancien délai, et explique pourquoi.
Teste dans le navigateur avec DevTools > Network > Slow 3G.
```

**Prompt R.4 — Vrai nombre de résultats et « Charger plus » fiable (R-05)**
```
Lis la section 3 « Règles communes » et la section 2 bis d'AUDIT_SKILLUP.md, et applique-les.

R-05 : la page affiche le nombre de résultats chargés (« 20 résultats ») au lieu du total trouvé par Open Library (numFound). hasMore est calculé sur docs.length >= 20, documents invalides compris (Resources.jsx, vers les lignes 278 et 193).
1. Liste tous les appelants de searchResources (Resources, SubjectDetailView, Home…). Ne casse aucun d'eux.
2. Propose une fonction searchResourcesPage({ … }) qui renvoie { docs, total } en réutilisant le même cache et la même déduplication. Attention : le cache actuel ne contient que docs, il faut donc enregistrer aussi le total pour cette fonction.
3. Dans Resources.jsx :
   - afficher « 20 sur 1 234 résultats » (adapté en EN et AR dans formatResultsSummarySuffix) ;
   - calculer hasMore = resources.length < total ;
   - pour le catalogue de secours, garder le nombre affiché sans « sur ».
4. Ajoute un test Vitest pour le calcul de hasMore et pour le texte du compteur.
Attends mon accord avant de coder. Si le changement touche plus de 4 fichiers, propose une version plus petite.
```

**Prompt R.5 — Alléger le stockage et les cartes (R-07, R-10)**
```
Lis la section 3 « Règles communes » et la section 2 bis d'AUDIT_SKILLUP.md, et applique-les.

- R-07 : skillup_ol_saved_v1 (src/services/openLibraryService.js : SAVED_MAX_ENTRIES = 120, readSavedStore, saveEntry) peut atteindre ≈ 1,1 Mo. Il est relu entièrement à chaque recherche et réécrit à chaque réponse, et il partage le quota de 5 Mo avec les tâches et les favoris.
  1. Mesure dans le navigateur la taille actuelle après 10 recherches : localStorage.getItem('skillup_ol_saved_v1').length.
  2. Propose : SAVED_MAX_ENTRIES à 30, et n'enregistrer que les recherches de page 1 et les œuvres effectivement consultées. Le catalogue de secours doit continuer à fonctionner (getSavedSearch, getSavedWork).
  3. Donne la mesure avant / après.
- R-10 : src/components/ResourceCard.jsx. Sous 576 px, chaque carte fait ≈ 300 px à cause de 2 pastilles de sujets en anglais.
  Propose : 1 seule pastille sur mobile (CSS dans components.css, pas de JavaScript), et title={safeTitle} sur le lien du titre tronqué.
Plan d'abord, attends mon accord, puis `npm run check` et vérification à 375, 768 et 1280 px.
```

---

### Phase 3 — Route inconnue

**Prompt 3.1 — Page « introuvable » (E-04)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.

Problème E-04 : une URL inconnue (ex. /abc) affiche une page vide et la console indique « No routes matched ».
Le §6 du cahier dit « Aucune autre route n'est créée ». Il faut donc choisir entre deux options. Présente-les-moi avec leurs avantages et inconvénients, puis attends mon choix :
  A. <Route path="*"> qui affiche le composant EmptyState existant (« Page introuvable » + bouton « Retour à l'accueil »). Argument : ce n'est pas une page de l'application, mais le filet de sécurité du routeur.
  B. <Route path="*" element={<Navigate to="/" replace />} /> : redirection silencieuse vers l'accueil.
Après mon choix :
1. Modifie App.jsx avec le plus petit changement, en réutilisant les composants existants. Aucune nouvelle page dans src/pages/.
2. Teste /abc, /ressources/abc/def et /favoris/xyz : plus de page vide, plus d'avertissement.
3. Rédige le paragraphe à ajouter dans ECARTS_ASSUMES.md (sans l'écrire toi-même : je le valide d'abord).
```

---

### Phase 4 — Performance

**Prompt 4.1 — Ne charger les traductions qu'en anglais ou en arabe (E-07)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.

Problème E-07 : src/i18n/translations.js (≈430 Ko, EN + AR) se retrouve dans le fichier commun dist/assets/helpers-*.js (409 kB), chargé sur toutes les pages, même en français (langue source, qui n'a besoin d'aucune traduction).

1. Lance `npm run build` et note la taille de chaque fichier JS. Trouve pourquoi translations.js est fusionné avec helpers (qui importe quoi).
2. Propose une solution SANS dépendance : charger le dictionnaire avec import() dynamique uniquement quand la langue choisie est 'en' ou 'ar'. Pendant le chargement, afficher le français, puis basculer.
   Contraintes :
   - la langue choisie reste dans skillup_language ;
   - le passage FR → EN → AR → FR fonctionne sans recharger la page ;
   - en arabe, dir="rtl" est toujours appliqué ;
   - en français, aucune requête vers le dictionnaire.
3. Attends mon accord, puis applique.
4. Mesure AVANT / APRÈS (taille des fichiers JS chargés sur « / » en français) et mets le tableau dans ton walkthrough.
5. Teste les 6 routes dans les 3 langues, console ouverte.
6. Si la solution touche plus de 3 fichiers ou que c'est risqué, dis-le et propose une version plus petite.
```

**Prompt 4.2 — Références stables (E-10, E-11)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.

Problèmes :
- E-10 : 18 props ont une valeur par défaut `= []` (nouveau tableau à chaque rendu). Liste avec `npx oxlint -A react/react-in-jsx-scope -W react/no-object-type-as-default-prop src`.
- E-11 : la value de LanguageContext (src/i18n/LanguageContext.jsx:24) est recréée à chaque rendu.

1. E-10 : remplace chaque `= []` par une constante de module (ex. `const EMPTY_LIST = []`, ou une constante partagée si elle existe déjà, comme EMPTY_TACHES dans App.jsx). Ne change aucun comportement.
2. E-11 : entoure la value du contexte avec useMemo, avec les dépendances exactes.
3. Attends mon accord, puis applique.
4. Lance le lint de l'étape 1 : 0 résultat attendu. Puis `npm run check`.
5. Explique en 3 phrases, pour la soutenance, pourquoi une nouvelle référence à chaque rendu peut relancer un useEffect.
```

---

### Phase 5 — Petites corrections UX

**Prompt 5.1 — Limites de saisie et sujets bruts (E-13, E-14)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.

- E-13 : src/components/TaskForm.jsx et le mode édition de TaskItem.jsx n'ont pas de maxLength. Propose des limites raisonnables (ex. titre 120, description 500), un petit compteur de caractères discret, et vérifie qu'un titre de 120 caractères sans espace ne déborde pas de la carte (CSS : overflow-wrap). Les messages d'erreur du cahier restent identiques.
- E-14 : sur /favoris, les sujets bruts d'Open Library (« programming », « C ») s'affichent en anglais à côté de la catégorie traduite. Trouve quel composant les affiche, puis propose de les masquer ou de n'afficher que la catégorie (règle §8.1.4). Choisis le changement le plus simple.
Attends mon accord, applique, puis teste à 375, 768 et 1280 px.
```

---

### Phase 6 — Périmètre et documentation

**Prompt 6.1 — Inventaire du hors-périmètre (E-06), sans rien modifier**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la. Ne modifie AUCUN fichier.

Le §14 exige « aucune fonctionnalité absente de l'annexe A ». ECARTS_ASSUMES.md documente 11 écarts. Fonctionnalités trouvées mais non documentées (E-06) : saisie vocale (SpeechRecognition dans pages/Assistant.jsx), import de fichier envoyé à Gemini (FileReader), lecture audio/vidéo du Studio (speechSynthesis), export des conversations (utils/mediaExport.js), tri et « Charger plus » dans /ressources, épinglage et renommage des conversations.

1. Vérifie cette liste dans le code et complète-la avec tout autre élément absent de l'annexe A ET de ECARTS_ASSUMES.md.
2. Pour chaque élément : fichiers concernés, nombre de lignes, risque en démonstration (navigateur non compatible, permission micro, quota Gemini…), et 3 options :
   - garder et documenter ;
   - masquer derrière un seul point d'entrée facile à retirer ;
   - retirer.
3. Recommande une option par élément, avec une phrase de justification pour le jury.
4. Présente un tableau récapitulatif. Nous décidons ensemble, puis nous lancerons le prompt 6.2.
```

**Prompt 6.2 — Mettre `ECARTS_ASSUMES.md` en accord avec le code (E-05, après 6.1)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.
Nos décisions sur le hors-périmètre (prompt 6.1) sont : [COLLE ICI LE TABLEAU DES DÉCISIONS].

Problème E-05 : ECARTS_ASSUMES.md contredit le code :
- il dit que les boutons « Réessayer » ont été retirés, alors qu'ils existent (Resources.jsx:340 et :398, ResourceDetail.jsx:280 et :380) ;
- il annonce « 19 ouvrages » de secours, alors que src/data/offlineCatalog.js en contient 59 (vérifie le compte au moment de la correction) ;
- il affirme que toutes les clés sont lues avec useLocalStorage, alors que skillup_ol_saved_v1 (localStorage) est écrite directement par services/openLibraryService.js (fonctions readSavedStore / saveEntry), que le service utilise aussi le sessionStorage (skillup_ol_cache_v1:*, skillup_ol_outage_until, skillup_simulate_outage) et que utils/helpers.js:526 lit skillup_conversations directement ;
- il cite src/utils/subjectCatalog.js et subjectCourses.js, qui sont dans src/data/.

1. Pour chaque contradiction, vérifie dans le code et cite fichier:ligne.
2. Propose les corrections du TEXTE uniquement (pas du code), y compris de nouvelles sections pour les éléments « gardés » en 6.1, au même format que les sections existantes : Ce qui existe / Pourquoi / Comment c'est isolé.
3. Pour les éléments décidés « retirer » ou « masquer » : donne seulement la liste des fichiers à toucher. Nous lancerons un prompt séparé.
4. Attends mon accord, puis modifie ECARTS_ASSUMES.md (et seulement ce fichier).
```

---

### Phase 7 — Préparation de la soutenance (lecture seule)

**Prompt 7.1 — Scénario de démonstration robuste (E-03, E-15)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md. Ne modifie AUCUN fichier du code.

Prépare un scénario de démonstration de 6 minutes (cahier §13.2), à ajouter dans un nouveau fichier DEMO_SOUTENANCE.md, qui montre CHAQUE exigence de la checklist M (PLAN_SPRINTS.md, section 7). Points à traiter :
- E-03 / R-03 : hors ligne, la recherche par défaut affiche le catalogue de secours, pas l'ErrorMessage. Pour montrer l'ErrorMessage, utilise le mode panne du projet (npm run dev uniquement) avec un mot-clé absent du catalogue de secours : /ressources?panne=1&q=qqzzx (puis ?panne=0 pour arrêter). Prévois aussi la variante DevTools > Network > Offline avec le même mot-clé. Vérifie dans src/data/offlineCatalog.js que le mot-clé ne correspond à AUCUN ouvrage, teste les deux manipulations et décris-les exactement.
- Montre aussi le catalogue de secours comme un plus (écart 11), en une phrase.
- Assistant : comment montrer le chargement et une erreur sans dépendre du quota Gemini (ex. couper le réseau pendant l'appel).
- E-15 : prépare la réponse à « Votre clé API est-elle visible ? ». Réponse attendue : oui, toute variable VITE_ est intégrée au JavaScript du navigateur ; l'énoncé l'impose ; en production il faudrait un serveur intermédiaire ; nous avons restreint la clé dans Google AI Studio et elle n'est pas dans le zip.
- Un plan B pour chaque étape qui dépend d'Internet.
Format : tableau Minute | Action | Exigence montrée | Plan B.
```

**Prompt 7.2 — Fiches d'explication des fichiers difficiles (E-08, E-09, E-12)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md. Ne modifie AUCUN fichier du code.
Utilise le workflow .agents/workflows/expliquer.md sur ces fichiers, l'un après l'autre :
1. src/i18n/withLocalization.jsx (E-09) : pourquoi Component(props) au lieu de <Component />, et ce que cela implique pour les hooks ; ce qui casserait si le composant enveloppé changeait ; le coût du parcours du JSX à chaque rendu.
2. src/hooks/useLocalStorage.js : lecture paresseuse, sanitize, synchronisation entre onglets, skipNextWriteRef.
3. src/pages/Revisions.jsx, effet de focus sur filteredIdsKey (E-12) : rôle des valeurs '__FALLBACK_FILTER__' et '__FALLBACK_FORM__', pourquoi les refs ne sont pas dans les dépendances.
4. src/pages/Resources.jsx, l'effet de recherche : AbortController, catalogue de secours, retryCount, settledKey.
5. src/services/aiService.js : nouvelle tentative avec budget de temps, correspondance des erreurs avec le §8.4.2.
Pour chaque fichier : 5 questions de professeur avec la réponse attendue, dont au moins une question « pourquoi pas plus simple ? ».
Mets tout dans un nouveau fichier FICHES_SOUTENANCE.md.
```

**Prompt 7.3 — Questions pièges (entraînement)**
```
Ne modifie AUCUN fichier. Joue le rôle d'un jury exigeant de l'IIT qui a lu CAHIER_DES_CHARGES.md et ECARTS_ASSUMES.md.
Pose-moi 12 questions, UNE PAR UNE, en attendant ma réponse avant la suivante. Après chaque réponse, note-la sur 5 et donne la réponse idéale en 3 phrases maximum.
Thèmes obligatoires :
- choix de useState / useEffect et tableaux de dépendances ;
- immutabilité (toggleFavorite, toggleTaskStatus) ;
- pourquoi l'état est remonté dans App.jsx ;
- props et callbacks ;
- key stables ;
- AbortController ;
- localStorage corrompu ;
- clé API dans .env.local ;
- les écarts au cahier (Context API pour la langue, Studio, catalogue de secours) ;
- la taille des fichiers (E-08).
```

---

### Phase 8 — *Optionnel* : découper `helpers.js` (seulement s'il reste du temps)

**Prompt 8.1 — Découpage sans changement de comportement (E-08)**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md et applique-la.

E-08 : src/utils/helpers.js fait 1 356 lignes, ce qui est difficile à présenter.
1. Classe ses fonctions par thème (tâches et dates, favoris et ressources, accueil et statistiques, assistant…), avec le nombre de lignes et les fichiers qui importent chacune.
2. Propose un découpage en 3 à 5 fichiers dans src/utils/, avec des noms explicites. Pour ne casser aucun import, helpers.js réexporte tout (export … from).
3. Attends mon accord. Déplace ensuite le code SANS modifier une seule ligne de logique : copier-coller, puis réexporter.
4. `npm run check` doit rester vert ; helpers.test.js passe sans modification.
5. Si un déplacement crée une dépendance circulaire ou touche plus de 10 fichiers, arrête-toi et dis-le.
```

---

### Phase 9 — Vérification finale et livrable

**Prompt 9.1 — Non-régression complète**
```
Lis la section 3 « Règles communes » d'AUDIT_SKILLUP.md. Ne modifie AUCUN fichier du code.

1. Lance `npm run check` et copie la sortie.
2. Refais les recherches : push(, splice(, .sort(, .reverse(, AIza, console.log dans src/ (hors tests).
   Lance aussi `npx oxlint -A react/react-in-jsx-scope -D react/no-array-index-key src`.
3. `git diff main...HEAD --stat` : vérifie qu'aucune dépendance n'a été ajoutée et qu'aucun fichier protégé n'a été modifié.
4. Dans le navigateur (localhost:5173, console ouverte) : les 6 routes plus /abc, à 375, 768 et 1280 px, dans les 3 langues ; une recherche, un favori, une tâche, une question à l'assistant.
5. Mets à jour la section 5 d'AUDIT_SKILLUP.md : statut final de chaque ID (Corrigé / Documenté / Accepté / Reporté) avec la preuve.
6. Liste ce qui reste à tester PAR NOUS : checklist M, cas d'erreur IA réels (clé invalide, 429), téléphone (`npm run dev -- --host`), zip dézippé dans un dossier neuf (sans node_modules, dist ni .env.local).
```

**Tests manuels du binôme (non délégables) :**
- Cas d'erreur IA réels : retirer la clé, mettre une clé invalide, enchaîner des questions jusqu'au 429.
- Largeur 768 px et vrai téléphone.
- Zip final : dézipper, `npm install`, `.env.local`, `npm run dev`.

---

## 5. Suivi des statuts

| ID | Statut | Phase | Preuve (rien n'est commité : les commits restent à faire par le binôme) |
|---|---|---|---|
| E-01 | Corrigé | 1 | Cause réelle : le SVG minifié écrit `"/>` sans espace, pas une largeur. Regex de `subjectBuilder.test.js` élargie (`\s*\/><text`). `npm run check` vert. |
| E-02 | Corrigé | 2 | Clés construites sur le texte après dédoublonnage (`src/utils/textList.js`, `toUniqueTextList`) dans les 4 viewers Studio, `SubjectMemoCard`, `SubjectCourseChapters`, `SubjectDetailView`, `FocusQuizTab`. Test `textList.test.js`. |
| E-03 | Documenté | 7 | `DEMO_SOUTENANCE.md` (ligne 1:45) : mot-clé « jardinage » + DevTools Offline. **Test réel à faire par le binôme.** |
| E-04 | Corrigé | 3 | Option A : route `*` dans `App.jsx` → `EmptyState` « Page introuvable » + lien « Retour à l'accueil ». Écart 14 dans `ECARTS_ASSUMES.md`. |
| E-05 | Corrigé | 6 | `ECARTS_ASSUMES.md` aligné sur le code (boutons « Réessayer », 59 ouvrages, clés de stockage, chemins `src/data/`, 10 formats Studio). |
| E-06 | Documenté | 6 | Choix « tout garder et documenter » : sections 12 (Assistant), 13 (Catalogue) et 14 (adresse inconnue) de `ECARTS_ASSUMES.md`. |
| E-07 | Reporté | 4 | Demande de modifier en profondeur `translations.js`, fichier en cours de modification par l'autre membre du binôme. À reprendre après sa fusion. |
| E-08 | Documenté | 7 (+8) | `FICHES_SOUTENANCE.md` (5 fiches + bonus). Phase 8 (découpage de `helpers.js`) optionnelle, **non faite**. |
| E-09 | Documenté | 7 | `FICHES_SOUTENANCE.md`, fiche 1 (`withLocalization`) et section « Limites assumées » du fichier. |
| E-10 | Corrigé | 4 | `EMPTY_LIST = Object.freeze([])` dans `constants.js`, utilisé dans 13 fichiers. Règle lint `react/no-object-type-as-default-prop` : 0 avertissement. |
| E-11 | Corrigé | 4 | `LanguageContext.jsx` : `useMemo(() => ({ language, setLanguage }), …)`. Règle `react/jsx-no-constructed-context-values` : 0 avertissement. |
| E-12 | Documenté | 7 | `FICHES_SOUTENANCE.md`, fiche 3 (effet de focus de Révisions). |
| E-13 | Corrigé | 5 | `TASK_TITLE_MAX = 120`, `TASK_DESCRIPTION_MAX = 500` : `maxLength`, compteurs dans `TaskForm`, `slice` à l'envoi. |
| E-14 | Corrigé | 5 | `ResourceCard` prop `showSubjects` ; `Favorites.jsx` passe `showSubjects={false}`. |
| E-15 | Documenté | 7 | Réponse en 4 phrases dans `DEMO_SOUTENANCE.md`. Restriction de la clé à vérifier dans Google AI Studio par le binôme. |
| E-16 | Corrigé | 2 | `.oxlintrc.json` : `react/no-array-index-key` (error), `no-object-type-as-default-prop` et `jsx-no-constructed-context-values` (warn). Lint : 0 erreur, 0 avertissement. |
| R-01 | Corrigé | 2 bis (R.1) | Catégorie `client` (4xx hors 429) dans `classifyOpenLibraryError` : ni mémoire de panne ni message réseau. Tests « classification des erreurs Open Library ». `/ressources/OL000W` → « Ressource introuvable », sans panne enregistrée. |
| R-02 | Corrigé | 2 bis (R.1) | `getOpenLibraryErrorTitle` : titre selon la catégorie, utilisé par `Resources.jsx`. Testé. |
| R-03 | Documenté | 7 | Démo `?panne=1&q=qqzzx` vérifiée (carte d'erreur réseau). Démo réelle hors ligne : voir E-03. |
| R-04 | Corrigé | 2 bis (R.3) | Message « Open Library met du temps à répondre… » à 4 s, catalogue de secours à 8 s (`SLOW_NOTICE_MS`, `SLOW_FALLBACK_MS`). Test `Resources.test.jsx`. |
| R-05 | Corrigé | 2 bis (R.4) | `numFound` gardé à part (`getSearchTotal`, cache de session seulement) ; `hasMoreSearchPages` compte les pages demandées. Navigateur : « 20 sur 1 417 résultats pour « react » » ; « elixir programming » : « 20 sur 34 », puis « 34 résultats » et le bouton disparaît. 5 tests ajoutés. |
| R-06 | Corrigé | 2 bis (R.2) | Pastille du domaine : `updateUrlFilters(motCleSoumis, '')`. Vérifié : brouillon non validé + × → `?q=react` (recherche validée seulement). |
| R-07 | Corrigé | 2 bis (R.5) | `SAVED_MAX_ENTRIES` 120 → 30 ; seules les pages 1 de recherche sont gardées (les œuvres ne l'étaient déjà qu'à l'ouverture d'une fiche). Mesure navigateur (10 recherches + 1 page 2) : 11 entrées, 75 863 caractères, ≈ 6,9 Ko par entrée, aucune page 2. Plafond : ≈ 830 Ko avant (120 × 6,9 Ko ; ≈ 1,1 Mo à 9,6 Ko) → ≈ 210 Ko après (30 × 6,9 Ko). 2 tests ajoutés. |
| R-08 | Corrigé | 2 bis (R.2) | `entries.push(…)` et `keysToDelete.push(key)` (tableaux locaux). |
| R-09 | Corrigé | 2 bis (R.2) | `isOutageSimulated()` devient une lecture pure ; l'écriture passe par `rememberSimulatedOutage()`, appelée seulement par le service. |
| R-10 | Corrigé | 2 bis (R.5) | CSS `components.css` : 1 pastille sous 576 px ; `title={safeTitle}` (+ `translate="no"` pour un vrai titre) sur le lien. Navigateur : 375 px → 1 pastille, cartes de 236 px (≈ 300 avant) ; 768 et 1280 px → 2 pastilles ; aucun débordement horizontal, aucune erreur console. |

### Nouveaux constats
*(ajoutés par l'agent pendant les phases)*

| ID | Constat | Statut |
|---|---|---|
| N-01 | Le test lourd de `subjectBuilder.test.js` (tous les sujets × 3 langues) dépassait le délai de 5 s quand toute la suite tourne. | Corrigé : délai de 20 s pour ce seul test. |
| N-02 | Sur /favoris à 375 px, le bouton « Planifier une révision » chevauche de 24 px le bouton d'action de la carte. Cause : `.resource-card { height: 100% }` dans une colonne qui contient aussi ce bouton. | Corrigé : colonne `favorites-card-col` en flex (`features.css`), carte en `height: auto; flex: 1`. Navigateur à 375, 768 et 1280 px : 0 chevauchement, bouton sous sa carte, aligné en bas dans chaque rangée ; le clic ouvre /revisions avec le titre pré-rempli. |
| N-03 | Le lien « Favoris » de la barre reste actif sur `/favoris/xyz` (adresse qui n'existe pas). | Ouvert (mineur). |
| N-04 | La dictée de l'assistant est toujours en `fr-FR`, même en interface EN ou AR. | Documenté dans `ECARTS_ASSUMES.md` §12. |
| N-05 | Pollution entre tests : la panne simulée (sessionStorage, `?panne=`) passait d'un test à l'autre. | Corrigé : `afterEach` vide le sessionStorage et l'adresse. |
| N-06 | `?panne=` ajouté pendant une navigation interne n'est pris en compte qu'à la requête suivante ou au rechargement. | Accepté (outil de démo, développement seulement). |
| N-07 | En panne simulée, les résultats déjà en cache depuis moins de 5 minutes s'affichent quand même (comme lors d'une vraie panne). | Accepté : choisir un mot-clé jamais cherché pour la démo (voir `DEMO_SOUTENANCE.md`). |
| N-08 | Les recherches de la fiche sujet (`SubjectDetailView`) sont aussi gardées 7 jours, alors qu'aucune page ne les relit en panne. Elles comptent dans les 30 entrées. | Ouvert (mineur). |
| N-09 | Le test « Open Library lent » de `Resources.test.jsx` a dépassé une fois le délai de 5 s pendant `npm run check` sur une machine chargée (2 serveurs de dev ouverts). Il passe seul (2 s) et au relancement. | Ouvert (instable sous charge). Piste si ça se répète : délai de 15 s pour ce seul test, comme N-01. |
