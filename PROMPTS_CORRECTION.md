# PROMPTS DE CORRECTION — SkillUp

Pack de prompts pour **tester, détecter et corriger** les problèmes du projet, avec Antigravity ou Claude Code.
Il complète `PROMPTS_ANTIGRAVITY.md` et les workflows de `.agents/workflows/`, sans les remplacer.

## Mode d'emploi

| Ordre | Prompt | Ce que fait l'agent | Modifie le code ? |
|---|---|---|---|
| 0 | Préparation (toi, pas l'agent) | Branche Git dédiée | — |
| 1 | **P1 — Audit automatique** | Lint, tests, build, recherches, relecture du code | Non |
| 2 | **P2 — Tests fonctionnels dans le navigateur** | Parcourt chaque module sur `localhost:5173` | Non |
| 3 | **P3 — Plan de correction** | Trie, regroupe en lots, propose les corrections | Non |
| 4 | **P4 — Correction d'un lot** | Corrige uniquement les problèmes validés | **Oui** |
| 5 | **P5 — Vérification de non-régression** | Relance tout, met à jour le rapport | Non |
| — | **P6 — Bug précis** | Pour un problème que tu as déjà repéré | Oui, après accord |
| — | **P7 — Fonctionnalités hors annexe A** | Inventaire et décision (garder / isoler / retirer) | Non |

**Règles d'or**
- **Une nouvelle conversation par prompt.** L'agent repart du fichier `AUDIT.md`, pas de sa mémoire.
- **Mode Planning activé.** L'agent propose avant de modifier.
- **Tu fais toi-même les commits** (règle 9 de `.agents/rules/skillup-regles.md`). Un commit par lot corrigé, pour pouvoir revenir en arrière.
- **Tu valides toi-même les tests manuels** (règle 11). L'agent fournit des preuves (captures, console), jamais un « validé ».

### Étape 0 — Préparation (dans ton terminal)

```
git status
git switch -c fix/audit
npm install
npm run dev
```

Garde `npm run dev` lancé dans un terminal à part. P2, P4 et P5 en ont besoin.

---

## P1 — Audit automatique (lecture seule)

```
Tu es un auditeur React senior. Tu fais l'audit complet du projet SkillUp AVANT toute correction.

RÈGLES
- Ne modifie AUCUN fichier du code. Le seul fichier que tu crées est AUDIT.md à la racine.
- Lis d'abord en entier : CAHIER_DES_CHARGES.md, ECARTS_ASSUMES.md, .agents/rules/skillup-regles.md, PLAN_SPRINTS.md (section 2), package.json.
- Ne signale un problème que s'il est prouvé : fichier:ligne, sortie de commande ou extrait de code. Si tu as un doute, classe-le « À vérifier », pas « Bug ».
- Si des skills sont disponibles (react-best-practices, web-design-guidelines, review-animations, animation-performance), utilise-les comme grilles de lecture. Elles n'autorisent aucune nouvelle dépendance (règle 4).

ÉTAPES
1. Outils : lance `npm run lint`, `npm test`, `npm run build`. Copie chaque erreur et chaque avertissement.
2. Recherches dans src/ (hors fichiers *.test.*) : `push(`, `splice(`, `.sort(`, `.reverse(`, `key={index`, `key={i}`, `key={idx`, `AIza`, `console.log`, `dangerouslySetInnerHTML`, `localStorage.` (en dehors de useLocalStorage et des utilitaires de stockage), `class ` + `extends`. Pour chaque résultat, dis s'il touche un état React (problème) ou non (pas de problème).
3. useEffect : relis CHAQUE useEffect de src/. Pour chacun, donne : fichier:ligne, rôle, dépendances déclarées, dépendances manquantes ou en trop, risque de boucle infinie, nettoyage présent ou non (AbortController, removeEventListener, clearTimeout, cancelAnimationFrame).
4. États : repère les mutations cachées (modification d'un objet issu d'un état avant setState, tri d'une copie mal faite), les états dérivés stockés inutilement, les setState pendant le rendu.
5. Données et erreurs :
   - openLibraryService.js : timeout, AbortController, annulation non affichée comme erreur, 4 cas de recherche du §8.1.3, description chaîne ou objet { value } (§8.1.6), coverId absent.
   - aiService.js : les 5 cas d'erreur du §8.4.2 avec les messages exacts, lecture protégée `candidates?.[0]?.content?.parts?.[0]?.text`, timeout 30000, clé lue via import.meta.env uniquement.
   - useLocalStorage.js : JSON corrompu, valeur absente, clé qui change, écriture dans un useEffect.
   - Calculs : division par zéro dans la progression (0 tâche), dates d'échéance (fuseau horaire, date passée), statistiques de l'Accueil.
6. Routes : compare les routes déclarées dans App.jsx au §6 (6 routes, aucune autre) et vérifie le NavLink actif. Vérifie le comportement d'une URL inconnue et d'un /ressources/:id ouvert directement.
7. Conformité : compare l'application à l'annexe A. Liste chaque élément hors annexe A en distinguant ceux documentés dans ECARTS_ASSUMES.md de ceux qui ne le sont pas. Ne propose PAS de les supprimer ici (c'est le rôle de P7).
8. Accessibilité et UI : boutons-icônes sans aria-label, images sans alt, champs sans label, contraste insuffisant dans le thème sombre, focus invisible, animations sans prefers-reduced-motion, débordement horizontal à 375 px (déduit du CSS).
9. Performance : composants très longs (>400 lignes) qui se re-rendent souvent, calculs lourds à chaque rendu, canvas ou animation qui ne se met pas en pause, imports de gros fichiers de données dans des pages qui n'en ont pas besoin.

LIVRABLE : AUDIT.md
- Résumé : nombre de problèmes par gravité, et sortie de lint / test / build (OK ou KO).
- Un tableau unique avec les colonnes : ID (A-01, A-02…) | Gravité | Catégorie | Fichier:ligne | Problème | Preuve | Comportement attendu (section du cahier) | Correction proposée (une phrase) | Risque de la correction.
- Gravités :
  - Bloquant : plantage, build KO, exigence de l'énoncé non remplie, clé API exposée.
  - Majeur : bug visible, contrainte du §4 violée, avertissement React dans la console.
  - Mineur : UX, accessibilité, style, performance.
  - À vérifier : doute à confirmer en P2.
- Termine par la liste des points à tester à la main en P2.
Arrête-toi après AUDIT.md.
```

---

## P2 — Tests fonctionnels dans le navigateur (lecture seule)

```
Tu es testeur QA. L'application tourne sur http://localhost:5173 (npm run dev déjà lancé).
Lis AUDIT.md, puis teste l'application dans le navigateur intégré. Ne modifie AUCUN fichier du code.
Pour chaque scénario : action → résultat observé → résultat attendu (section du cahier) → OK / KO / Non testable, avec une capture d'écran et les erreurs ou avertissements de la console.
Ne déclare jamais un test « validé » : tu fournis des preuves, la validation finale est faite par nous.

SCÉNARIOS
Navigation (M5)
- Ouvrir les 6 routes du §6. Le NavLink actif est mis en valeur, sans rechargement de page.
- Ouvrir une URL inconnue (/abc). Appuyer sur F5 sur chaque route.

Catalogue (M1)
- Premier chargement : recherche par défaut `programming`.
- Les 4 cas du §8.1.3 : mot-clé seul, domaine seul, les deux, aucun.
- Recherche sans résultat (ex. « zzzzqqq ») : EmptyState.
- Hors ligne (DevTools > Network > Offline) : ErrorMessage convivial, pas de spinner infini.
- Taper vite plusieurs recherches de suite : pas d'erreur d'annulation affichée, le dernier résultat gagne.
- Carte sans couverture : bloc de remplacement, pas d'image cassée.

Détail (M1)
- Ouvrir depuis une carte, puis coller l'URL directement dans un nouvel onglet. L'auteur est affiché.
- Id inexistant (/ressources/OL000000W) : cas « ressource introuvable ».

Favoris (M2)
- Ajouter, retirer, et ajouter deux fois la même ressource (pas de doublon).
- F5, puis fermer et rouvrir l'onglet : les favoris sont conservés.
- Liste vide : message et lien vers /ressources.

Révisions (M3)
- Titre vide, titre fait d'espaces, échéance vide : messages sous les champs, tâche non ajoutée.
- Ajouter 3 tâches, basculer les statuts, supprimer, tester les 3 filtres.
- Progression à 0 tâche, à 0 %, à 50 % et à 100 % (pas de NaN).
- F5 : les tâches sont conservées.

Assistant (M4)
- Champ vide : bouton désactivé. Pendant l'appel : indicateur visible et bouton désactivé.
- Réponse affichée en texte brut dans un encadré, question visible au-dessus.
- Cas d'erreur testables sans toucher au code : hors ligne → message 5xx/réseau.
  Les autres cas (clé absente, clé invalide, 429, réponse vide) : vérifie-les en lisant le code et dis lesquels restent à tester par nous.

localStorage
- Dans DevTools > Application, remplacer la valeur de skillup_favoris puis de skillup_taches par `{cassé`, puis F5. L'application ne doit pas planter.

Responsive
- 375 px, 768 px, 1280 px sur chaque page : pas de défilement horizontal, Navbar utilisable, textes lisibles.

Console
- Relevé complet des erreurs et avertissements React (keys, dépendances, setState sur un composant démonté…).

Fonctionnalités en plus (hors annexe A : thème clair, langues FR/EN/AR, Studio, quiz, graphiques, pages de matière…)
- Les tester aussi rapidement : un bug dans un élément en plus coûte autant en soutenance.

LIVRABLE
Ajoute à AUDIT.md une section « Tests navigateur » :
- tableau ID (T-01…) | Scénario | Observé | Attendu | Statut | Preuve ;
- mets à jour les lignes « À vérifier » de l'audit (confirmé ou infirmé) ;
- ajoute les nouveaux problèmes avec la même grille de gravité que P1.
Arrête-toi là.
```

---

## P3 — Plan de correction (lecture seule)

```
Lis AUDIT.md (sections audit et tests navigateur), CAHIER_DES_CHARGES.md et .agents/rules/skillup-regles.md.
Ne modifie aucun fichier du code. Produis un plan de correction et ajoute-le à la fin d'AUDIT.md :

1. Dédoublonne : un problème vu dans l'audit et dans les tests = une seule ligne.
2. Pour chaque problème confirmé, donne :
   - la cause racine en une phrase ;
   - la correction la plus petite possible (fichiers et fonctions concernés) ;
   - les fichiers partagés touchés (PLAN_SPRINTS.md, section 2) ;
   - le test qui prouvera la correction : un test Vitest pour la logique (helpers, hooks, services) ou un scénario manuel pour l'UI.
3. Regroupe en lots de 3 à 6 problèmes qui touchent les mêmes fichiers, dans cet ordre :
   - Lot 1 : Bloquants
   - Lot 2 : contraintes du §4 et avertissements de la console
   - Lot 3 : Majeurs fonctionnels
   - Lot 4 : accessibilité et responsive
   - Lot 5 : Mineurs (UI, animations, performance)
4. Signale chaque correction qui changerait le comportement visible ou risquerait de casser autre chose.
5. Ne mets dans aucun lot les éléments hors annexe A : ils seront traités avec P7.
Termine par la question : « Quel lot dois-je corriger en premier ? ».
```

---

## P4 — Correction d'un lot

> Remplace `<N>` par le numéro du lot. Lance ce prompt une fois par lot, dans une nouvelle conversation.

```
Corrige UNIQUEMENT le lot <N> décrit à la fin d'AUDIT.md. Ne touche à aucun autre problème, même si tu en vois un : ajoute-le à AUDIT.md avec le statut « Nouveau ».

CONTRAINTES (non négociables)
- Stack figée : aucune nouvelle dépendance, aucune modification de package.json.
- §4 du cahier : composants fonctionnels ; dépendances exactes des useEffect ; aucune mutation d'état ; key stable (jamais l'index) ; données et callbacks par props.
- Respecte la charte : variables de global.css (couleurs, --dur-*, --ease-skillup), cartes .glass, Bootstrap 5, bootstrap-icons.
- Code simple, commentaires courts en français, explicable en soutenance.
- Aucune commande git qui modifie l'historique. Ne touche ni CAHIER_DES_CHARGES.md, ni PLAN_SPRINTS.md, ni PROMPTS_ANTIGRAVITY.md, ni .agents/.

MÉTHODE (pour chaque problème du lot)
1. Plan d'abord : cause, fichiers et lignes, diff prévu. Attends mon accord avant de coder.
2. Si c'est de la logique (helpers, hooks, services, calculs) : écris d'abord un test Vitest qui échoue et qui reproduit le bug, puis corrige jusqu'à ce qu'il passe.
3. Corrige avec le plus petit changement possible.
4. Après le lot complet : lance `npm run lint`, `npm test`, `npm run build`. Les trois doivent passer. Sinon, corrige ce que TU as cassé, ou explique pourquoi c'était déjà cassé avant.
5. Vérifie dans le navigateur (localhost:5173) les scénarios concernés, avec capture et console.

LIVRABLE
- Mets à jour AUDIT.md : statut « Corrigé (à valider) » pour chaque ID traité.
- Walkthrough : fichiers modifiés ; pour chaque ID, la cause, la correction et comment JE dois retester pas à pas ; la sortie lint / test / build.
- Pour chaque correction, 1 question qu'un professeur pourrait poser, avec la réponse.
Arrête-toi. Je teste, je fais le commit, puis je lance le lot suivant.
```

---

## P5 — Vérification de non-régression (lecture seule)

```
Tous les lots sont corrigés. Fais la vérification finale sans modifier le code.

1. Lance `npm run lint`, `npm test`, `npm run build` et copie le résultat.
2. Refais toutes les recherches de P1 (étape 2) et relis à nouveau chaque useEffect modifié depuis le début de la branche (`git diff main...HEAD`).
3. Rejoue dans le navigateur les scénarios de P2 liés aux problèmes corrigés, puis un tour rapide des 6 routes, avec la console ouverte.
4. Vérifie que le diff ne contient : aucune dépendance ajoutée, aucune fonctionnalité nouvelle, aucun console.log oublié, aucun fichier protégé modifié.
5. Dans AUDIT.md, ajoute « Bilan final » :
   - tableau ID | Statut final (Corrigé / Non reproduit / Reporté / Accepté) | Preuve ;
   - checklist §14 du cahier, partie automatique uniquement : OK / KO + preuve ;
   - liste de ce qui reste à tester par nous : checklist M, PLAN_SPRINTS.md section 7, test sur téléphone avec `npm run dev -- --host`, zip testé dans un dossier neuf.
```

---

## P6 — Bug précis (quand tu as déjà trouvé le problème)

> Équivalent enrichi de `/correction`. Remplis les crochets.

```
Bug à corriger dans SkillUp.
- Page / composant : [ex. /revisions, TaskForm]
- Étapes pour reproduire : [1… 2… 3…]
- Résultat observé : [ce qui se passe]
- Résultat attendu : [ce qui devrait se passer]
- Console : [copier l'erreur ou l'avertissement exact, ou « rien »]
- Depuis quand : [toujours / depuis tel commit ou telle modification]

Méthode :
1. Reproduis le bug (navigateur sur localhost:5173 ou test Vitest). S'il ne se reproduit pas, dis-le et arrête-toi.
2. Retrouve le comportement attendu dans CAHIER_DES_CHARGES.md (cite la section).
3. Trouve la cause racine : pas un contournement. Explique-la simplement.
4. Propose la correction minimale (fichiers et lignes) et attends mon accord.
5. Après accord : test Vitest si c'est de la logique, correction, puis `npm run lint`, `npm test`, `npm run build`.
6. Dis-moi comment retester, et vérifie qu'aucune autre page utilisant ce code n'est cassée.
Respecte la stack figée, le §4 du cahier et la charte. Aucune commande git qui modifie l'historique.
```

---

## P7 — Fonctionnalités hors annexe A (décision, lecture seule)

```
Le cahier (§14, annexe A) exige « aucune fonctionnalité absente de l'annexe A ».
ECARTS_ASSUMES.md justifie 3 écarts : traduction FR/EN/AR, mode clair et couleurs.
Ne modifie aucun fichier.

1. Inventorie TOUT ce qui sort de l'annexe A : composants, pages, données, dépendances, contextes. Par exemple Studio de l'assistant, quiz, flashcards, mind map, diagrammes et pages de matière, graphiques de l'accueil, export de médias, AnimatedBackground… Vérifie dans le code, ne te fie pas à ma liste.
2. Pour chaque élément, donne :
   - s'il est documenté dans ECARTS_ASSUMES.md (oui / non) ;
   - son poids (fichiers, lignes, taille dans le build) ;
   - les problèmes ouverts dans AUDIT.md qui le concernent ;
   - son risque en soutenance (bug en démo, question difficile, contrainte du §3 ou du §4 contournée, ex. Context API) ;
   - 3 options : garder et documenter dans ECARTS_ASSUMES.md / isoler derrière une seule entrée facile à retirer / retirer. Pour chaque option : son coût et ses risques.
3. Recommande une option par élément, sans rien appliquer. Nous décidons ensemble.
```

---

## Prompts courts utiles

**Avertissements de la console uniquement**
```
Ouvre localhost:5173 avec la console, parcours les 6 routes et fais une action dans chacune (recherche, favori, tâche, question). Liste chaque erreur ou avertissement avec le composant responsable (fichier:ligne) et la cause probable. Ne modifie rien.
```

**Responsive uniquement**
```
Teste chaque page à 375, 768 et 1280 px dans le navigateur intégré. Pour chaque défaut (débordement horizontal, texte coupé, bouton inaccessible, Navbar cassée), donne une capture, le sélecteur CSS en cause (fichier:ligne) et la correction CSS minimale. Ne modifie rien avant mon accord.
```

**Animations uniquement** (skills review-animations / animation-performance si disponibles)
```
Relis toutes les animations (CSS de src/styles/, AnimatedBackground.jsx, composants animés). Signale celles qui animent autre chose que transform / opacity, celles sans prefers-reduced-motion, et les durées ou courbes qui n'utilisent pas --dur-* / --ease-skillup. Signale aussi les animations qui continuent quand l'onglet est caché. Propose les corrections sans nouvelle dépendance. Ne modifie rien avant mon accord.
```
