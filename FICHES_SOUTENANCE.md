# SkillUp — Fiches d'explication pour la soutenance

Une fiche par fichier difficile : à quoi il sert, les points à savoir expliquer, puis 5 questions de jury avec la réponse attendue.
Les numéros de ligne peuvent bouger : cherchez plutôt le nom de la fonction.

---

## 1. `src/i18n/withLocalization.jsx` (E-09)

**Rôle :** un HOC (composant d'ordre supérieur) qui traduit les textes écrits dans le JSX d'un composant, en anglais ou en arabe. Il enveloppe 54 composants : `export default withLocalization(MonComposant)`.

**Comment il marche :**

1. `LocalizedComponent` lit la langue avec `useLanguage()`.
2. Il appelle le composant **comme une fonction** : `const tree = Component(props)`. Il récupère ainsi l'arbre JSX déjà construit.
3. En français (langue source), il renvoie l'arbre tel quel.
4. Sinon, `translateTree` parcourt l'arbre. Il traduit les chaînes, ainsi que les attributs `aria-label`, `alt`, `placeholder` et `title`, et la valeur des boutons `<input>`. Il recopie seulement les éléments modifiés avec `cloneElement`.
5. `translate="no"` sur un élément bloque la traduction de son contenu : on l'utilise pour les données de l'utilisateur.

**Ce que `Component(props)` implique pour les hooks :** les hooks du composant s'exécutent *dans* `LocalizedComponent`, comme s'ils étaient écrits dedans. C'est correct seulement si l'ordre des hooks ne change jamais, donc si `Component` est toujours le même. C'est le cas : `withLocalization` est appelé une fois, au chargement du module, pas pendant un rendu.

**Ce qui casserait :**

- Appeler `withLocalization(...)` **dans** un rendu : un nouveau composant serait créé à chaque rendu, donc React démonterait et remonterait tout, et l'état serait perdu.
- Envelopper un composant `memo`, `forwardRef` ou une classe : ce ne sont pas des fonctions simples. Le HOC le détecte et renvoie le composant tel quel, sans traduction.
- Changer le composant enveloppé pendant l'exécution (rechargement à chaud en développement) : React signale « change in the order of Hooks ». Cela n'arrive pas en production.

**Coût :** en anglais et en arabe, chaque rendu parcourt tout le JSX du composant. C'est linéaire en nombre d'éléments, donc négligeable pour nos composants. En français, le coût est nul.

### Questions du jury

1. **Pourquoi `Component(props)` et pas `<Component {...props} />` ?**
   Avec `<Component />`, React rend le composant plus tard, et on n'a jamais accès à son JSX pour le traduire. Appeler la fonction donne l'arbre tout de suite. En échange, ses hooks s'exécutent dans le HOC.

2. **Est-ce que cela respecte les règles des hooks ?**
   Oui, à une condition : les hooks sont toujours appelés dans le même ordre, parce que le composant enveloppé est fixe. C'est écrit en commentaire dans le fichier et dans l'écart 1.

3. **Pourquoi pas plus simple, avec une fonction `t('clé')` dans chaque composant ?**
   C'est l'approche classique (comme i18next). Elle aurait obligé à réécrire chaque texte de 54 composants. Le HOC garde le français lisible dans le code, et on peut retirer la traduction sans toucher aux composants. Limite : les textes des composants enfants ne sont pas traduits, sauf si eux aussi sont enveloppés.

4. **Le Context API n'est-il pas interdit ?**
   Le §3 l'interdit pour les données métier. Ici, le contexte ne porte que la langue, une préférence d'affichage. Les favoris et les tâches restent dans `App.jsx`, passés en props (écart 1). Sa `value` est mémorisée avec `useMemo` : les composants ne se re-rendent que si la langue change.

5. **Une donnée de l'utilisateur peut-elle être traduite par erreur ?**
   Non, si elle est marquée `translate="no"`. Le dictionnaire ne contient que les libellés de l'interface. Une chaîne absente du dictionnaire reste telle quelle.

---

## 2. `src/hooks/useLocalStorage.js`

**Rôle :** il fonctionne comme `useState`, mais la valeur est enregistrée dans le localStorage (§7.4). Il est utilisé pour les favoris, les tâches, les conversations, la langue, etc.

**Points à savoir expliquer :**

- **Lecture paresseuse :** `useState(() => …)` lit le localStorage **une seule fois**, au premier rendu. Avec `useState(lireLocalStorage())`, la lecture et le `JSON.parse` auraient lieu à chaque rendu, pour rien.
- **sanitize :** une fonction qui valide la donnée lue (`sanitizeTaches`, `sanitizeFavoris`…). Une valeur corrompue ou d'un mauvais type est remplacée par la valeur initiale, au lieu de faire planter la page. `resolveSanitizer` choisit automatiquement le bon pour les favoris et les tâches.
- **Écriture :** un `useEffect` sur `[cle, valeur]` écrit à chaque changement. Si le stockage est plein, l'erreur est attrapée et un événement `skillup:storage-quota-error` prévient l'interface.
- **Synchronisation entre onglets :** l'événement `storage` se déclenche quand un **autre** onglet modifie le localStorage. On relit et on valide la nouvelle valeur.
- **`skipNextWriteRef` :** quand la valeur vient d'un autre onglet, il ne faut pas la réécrire (ce serait inutile, et cela peut créer des allers-retours). Le ref est un drapeau : « la prochaine écriture est à sauter ». C'est un ref et pas un état parce que le changer ne doit pas provoquer de rendu.
- **`initialRef` :** il garde la valeur initiale à jour sans réabonner l'écouteur `storage` à chaque rendu.

### Questions du jury

1. **Pourquoi une fonction dans `useState` ?**
   Pour lire le localStorage une seule fois. Sans fonction, l'expression serait évaluée à chaque rendu, même si React ignore le résultat.

2. **Que se passe-t-il si quelqu'un écrit `{"abc"` dans `skillup_taches` ?**
   `JSON.parse` lève une erreur, attrapée par le `try/catch` : on garde la valeur initiale (`[]`). Si le JSON est valide mais mal formé, `sanitizeTaches` filtre les éléments invalides. La page s'affiche normalement.

3. **Pourquoi `[cle, valeur]` dans l'effet d'écriture ?**
   Ce sont les deux seules choses utilisées dans l'effet. Avec un tableau vide, on n'écrirait qu'au montage : les changements seraient perdus après F5. Sans tableau, on écrirait à chaque rendu, même sans changement.

4. **Pourquoi pas plus simple, sans synchronisation entre onglets ?**
   Sans elle, deux onglets ouverts s'écrasent : l'onglet A ajoute une tâche, l'onglet B (qui ne la connaît pas) enregistre sa propre liste, et la tâche disparaît. La synchronisation évite cette perte de données.

5. **Pourquoi `skipNextWriteRef` est un `useRef` et pas un `useState` ?**
   Il sert seulement de drapeau interne. Le changer ne doit pas relancer de rendu, et sa valeur doit être lue tout de suite dans l'effet suivant.

---

## 3. `src/pages/Revisions.jsx` — l'effet de focus sur `filteredIdsKey` (E-12)

**Rôle de l'effet :** accessibilité au clavier. Quand on coche ou supprime une tâche, elle peut disparaître de la liste filtrée, et le focus clavier serait perdu (il retournerait en haut de la page). L'effet place le focus sur un endroit logique.

**Déroulé :**

1. Avant de supprimer ou de basculer une tâche, `handleDeleteTask` ou `handleToggleStatus` note dans `pendingFocusIdRef` où le focus doit aller : la tâche voisine, ou une valeur spéciale.
2. La liste change, donc `filteredIdsKey` (les ids visibles collés avec `|`) change, et l'effet s'exécute.
3. L'effet lit la cible, la remet à `null`, puis :
   - si c'est une tâche encore visible : focus sur sa case à cocher ;
   - si c'est `'__FALLBACK_FILTER__'` : focus sur le bouton du filtre actif ;
   - sinon (`'__FALLBACK_FORM__'`, ou si rien ne marche) : focus sur le champ « Titre », puis sur la section.

**Les valeurs « sentinelles » :** `'__FALLBACK_FILTER__'` veut dire « il n'y a plus de voisine, va sur le filtre ». `'__FALLBACK_FORM__'` veut dire « la liste est vide, va sur le formulaire ». Ce ne sont pas des ids de tâche : un id est un `Date.now()` en chiffres, donc pas de confusion possible.

**Pourquoi les refs ne sont pas dans les dépendances :** un ref (`pendingFocusIdRef`, `checkboxRefs`, `listSectionRef`) est une boîte dont le contenu change sans provoquer de rendu. React ne peut pas le surveiller, donc le mettre dans les dépendances ne servirait à rien. L'effet doit réagir à **un seul** événement : la liste visible a changé. C'est exactement `filteredIdsKey`.

### Questions du jury

1. **Pourquoi une chaîne `filteredIdsKey` et pas le tableau `filteredTaches` ?**
   `filteredTaches` est un nouveau tableau à chaque rendu (calculé avec `filter`). L'effet se relancerait à chaque rendu. La chaîne d'ids ne change que si la liste visible change vraiment.

2. **Que se passerait-il avec un tableau de dépendances vide ?**
   L'effet ne s'exécuterait qu'au montage. Après une suppression, le focus ne serait jamais replacé.

3. **Pourquoi pas plus simple, sans gérer le focus ?**
   Pour un utilisateur au clavier ou avec un lecteur d'écran, le focus partirait en haut de la page après chaque action. Il devrait tout reparcourir. C'est une exigence d'accessibilité.

4. **Pourquoi des chaînes sentinelles plutôt qu'un objet `{ type, id }` ?**
   C'est plus court, et les deux cas sont rares. Un objet serait plus explicite ; c'est une piste d'amélioration acceptable à citer.

5. **Pourquoi remettre `pendingFocusIdRef.current` à `null` tout de suite ?**
   Pour que le focus ne soit déplacé qu'une fois, juste après l'action. Sinon, un changement de filtre plus tard déplacerait le focus sans raison.

---

## 4. `src/pages/Resources.jsx` — l'effet de recherche

**Rôle :** charger les ouvrages Open Library quand le mot-clé (`motCleSoumis`), le domaine, le tri ou `retryCount` change.

**Points à savoir expliquer :**

- **AbortController :** chaque exécution de l'effet crée un `controller`. La fonction de nettoyage appelle `controller.abort()`. Si l'utilisateur lance une deuxième recherche, la première requête est annulée et son résultat ne peut pas écraser le nouveau (pas de « course » entre requêtes). Une annulation n'est pas affichée comme une erreur (`axios.isCancel`).
- **Résultats de secours :** `getSavedSearch` (résultats gardés 7 jours), sinon `searchOfflineCatalog` (59 livres). Ils s'affichent tout de suite si une panne est connue, ou après 4 s sans réponse (`SLOW_FALLBACK_MS`). Le minuteur est annulé dès que la réponse arrive, et dans le nettoyage.
- **`retryCount` :** un nombre qui ne sert qu'à relancer l'effet. Le bouton « Réessayer », et la nouvelle tentative automatique toutes les 60 s pendant une panne, font `setRetryCount(c => c + 1)`.
- **`settledKey` :** la dernière recherche terminée (`mot|domaine|tri`). Si elle diffère de la recherche affichée, on montre le spinner. Cela évite d'afficher un instant les anciens résultats sous la nouvelle recherche.

### Questions du jury

1. **Pourquoi ces 4 dépendances exactement ?**
   Ce sont les 4 valeurs lues pour faire la requête : le mot-clé, le domaine, le tri, et `retryCount` pour pouvoir relancer. Les setters d'état sont stables, React ne demande pas de les ajouter.

2. **Que se passe-t-il sans le `return () => controller.abort()` ?**
   Si on tape vite « react » puis « java », la réponse de « react » peut arriver en dernier et remplacer les résultats de « java ». L'annulation l'empêche.

3. **Pourquoi pas plus simple : une requête dans un `onClick` ?**
   La recherche dépend aussi de l'URL (`?q=`, `?subject=`, `?tri=`) : un lien partagé ou le bouton « précédent » doivent relancer la recherche. L'effet réagit à ces valeurs, d'où qu'elles viennent.

4. **Pourquoi un compteur `retryCount` et pas une fonction `recharger()` ?**
   La requête vit dans l'effet, avec son `AbortController` et son nettoyage. Incrémenter le compteur relance le même effet, avec la même protection, au lieu de dupliquer la logique.

5. **Hors ligne, pourquoi je ne vois pas l'`ErrorMessage` ?**
   Si des ouvrages de secours correspondent, on les montre avec un bandeau : l'utilisateur a quand même des résultats (écart 11). L'`ErrorMessage` s'affiche quand aucun ouvrage ne correspond, par exemple pour « jardinage ».

---

## 5. `src/services/aiService.js` — nouvelle tentative et messages d'erreur

**Nouvelle tentative avec budget de temps (`postGenerateContentWithRetry`) :**

- 2 essais au plus (`MAX_ATTEMPTS`), seulement sur une erreur **temporaire** : 500, 502, 503 ou 504.
- Les essais partagent un **budget** : `deadline = maintenant + 30 s`. Chaque essai reçoit seulement le temps restant (`timeout: remainingMs`). L'attente totale ne dépasse donc jamais 30 s, le délai de l'instance Axios prévu au §8.4.1 (`timeout: 30000`).
- Pas de nouvelle tentative s'il reste moins de 6 s (1 s de pause + 5 s pour l'essai).
- La pause d'1 s (`waitWithAbort`) s'arrête tout de suite si l'utilisateur annule.

**Correspondance avec le §8.4.2 (`getAIErrorMessage`) :**

| Cas du cahier | Ce que fait le code |
|---|---|
| Clé absente | `code === 'MISSING_KEY'` → « Clé API non configurée… » |
| 400 / 403 | « Clé API invalide… », avec deux précisions quand Gemini les donne : région non prise en charge (`FAILED_PRECONDITION`) ou demande trop longue (`INVALID_ARGUMENT`) |
| 429 | « Trop de requêtes… » |
| 5xx, timeout, réseau | message par défaut « Le service est momentanément indisponible… » |
| Réponse sans texte | `code === 'EMPTY_RESPONSE'` → « L'assistant n'a pas pu répondre… » |

Les messages en plus (404 « Modèle IA introuvable », `INVALID_RESPONSE` et `MISSING_SOURCE` pour le Studio) couvrent des cas que le cahier ne prévoit pas.

### Questions du jury

1. **Pourquoi ne pas réessayer sur une erreur 429 ou 403 ?**
   Ce ne sont pas des erreurs passagères. Une clé invalide le restera, et réessayer après un 429 aggrave le dépassement de quota. On réessaie seulement les erreurs serveur temporaires.

2. **Pourquoi un budget commun et pas 30 s par essai ?**
   Avec 30 s par essai, l'utilisateur pourrait attendre plus d'une minute. Le budget garantit la limite de 30 s du cahier.

3. **Pourquoi pas plus simple, sans nouvelle tentative ?**
   Gemini renvoie parfois un 503 passager quand il est surchargé. Une seule nouvelle tentative, 1 s plus tard, transforme souvent un échec en réponse, sans dépasser le budget.

4. **Comment le texte de la réponse est-il lu sans planter ?**
   `extractGeminiText` lit `data?.candidates?.[0]?.content?.parts` avec le chaînage optionnel, puis assemble le texte de toutes les parties (sauf les parties « réflexion » du modèle). Si une étape manque, on obtient une chaîne vide, puis l'erreur `EMPTY_RESPONSE`, au lieu d'une exception. C'est la même idée que la lecture `parts?.[0]?.text` du cahier, en plus robuste quand la réponse est découpée en plusieurs parties.

5. **La clé API est-elle visible ?**
   Oui : toute variable `VITE_` est intégrée au JavaScript du navigateur. Le cahier l'impose et l'admet (§10). En production, il faudrait un serveur intermédiaire. La clé est restreinte dans Google AI Studio et `.env.local` n'est ni dans Git ni dans le zip.

---

## Bonus : questions sur les correctifs de l'audit

- **« Une nouvelle référence à chaque rendu peut relancer un `useEffect` » (E-10, E-11) :** React compare les dépendances avec `Object.is`, donc par référence. Avec `favoris = []` en valeur par défaut, chaque rendu crée un **nouveau** tableau, différent du précédent pour React. Un `useMemo` ou un `useEffect` qui en dépend se relance alors à chaque rendu. La constante partagée `EMPTY_LIST` (`src/utils/constants.js`) est toujours la même référence.
- **Keys stables (E-02) :** les listes de textes passent par `toUniqueTextList` (`src/utils/textList.js`), qui retire les doublons. Chaque texte est donc unique dans sa liste et sert de key. La key ne dépend plus de la position : si un élément est ajouté ou retiré, React retrouve les bons éléments. Les options du quiz éclair servent aussi de key ; un test vérifie qu'elles sont uniques dans chaque question.
- **Taille des fichiers (E-08) :** `helpers.js` regroupe des fonctions pures et testées (`helpers.test.js`). Pour la présentation, montrer une fonction à la fois par son nom, pas le fichier entier.
