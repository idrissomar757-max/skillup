# PLAN DE SPRINTS — SkillUp (binôme)

**Version 3**

> Basé sur `CAHIER_DES_CHARGES.md` v3 (sections 12 et 13).
> Ce plan organise **le travail**. Il n'ajoute **rien** à l'application.
> Les prompts à donner à Antigravity sont dans `PROMPTS_ANTIGRAVITY.md`, et la configuration d'Antigravity dans le dossier `.agents` (règle + workflows).

| | |
|---|---|
| **Membre A** | ______________________ |
| **Membre B** | ______________________ |
| **Date de début (J1)** | ____ / ____ / 2026 |
| **Date de remise du zip** | ____ / ____ / 2026 |
| **Date de soutenance** | ____ / ____ / 2026 |

> Si la remise arrive avant J21, réduire le Sprint 3 en priorité (J19–J21), jamais l'étape 10.

---

## 1. Vue d'ensemble

| Sprint | Durée | Objectif | Membre A | Membre B | Fin de sprint |
|---|---|---|---|---|---|
| **0 — Démarrage** | J1 | Projet initialisé et partagé | Étape 0 (ensemble) | Étape 0 (ensemble) | Le dépôt GitHub tourne sur les 2 PC |
| **1 — Fondations** | Semaine 1 (J2–J7) | Navigation, base technique, catalogue, révisions | Étapes **1**, **3** | Étapes **2**, **6** | Démo mutuelle des modules 1 et 3 |
| **2 — Fonctionnalités** | Semaine 2 (J8–J14) | Détail, favoris, assistant, accueil | Étapes **4**, **5** | Étapes **7**, **8** | Toutes les fonctionnalités de l'énoncé marchent |
| **3 — Livraison** | Semaine 3 (J15–J21) | Finitions, recette, zip, soutenance | Étapes **9**, **10** (ensemble) | Étapes **9**, **10** (ensemble) | Zip testé et démo répétée |

Répartition identique à la section 13.1 du cahier : **A** = routing, catalogue, détail, favoris ; **B** = fondations, révisions, assistant, accueil.

## 2. Dépendances entre étapes

```
Étape 0 (ensemble)
 ├── Étape 1 (A) Routing ─────┐
 └── Étape 2 (B) Fondations ──┤   ← prioritaires : elles débloquent tout le reste
                              ├── Étape 3 (A) Catalogue ── Étape 4 (A) Détail ── Étape 5 (A) Favoris ──┐
                              ├── Étape 6 (B) Révisions ───────────────────────────────────────────────┼── Étape 8 (B) Accueil
                              └── Étape 7 (B) Assistant                                                │
                                                                                Étapes 9 et 10 (ensemble)
```

**Règles qui en découlent :**
- Les étapes 1 et 2 doivent être **mergées au plus tard à J3** : sans elles, personne ne peut avancer.
- L'étape 8 ne commence qu'**après le merge des étapes 5 et 6** (elle a besoin des favoris et des tâches).
- **Point de coordination** : la navbar (étape 1, A) porte la classe `navbar-skillup` ; son dégradé est défini dans `global.css` (étape 2, B).

### Propriétaire de chaque fichier partagé
Un fichier partagé n'est modifié **que par son propriétaire**, sauf aux étapes indiquées. L'autre membre lui demande les changements dont il a besoin.

| Fichier | Créé par | Modifié ensuite par |
|---|---|---|
| `App.jsx` | A (étape 1) | B (étape 6), A (étape 5), B (étape 8) — **jamais en même temps** |
| `global.css` | B (étape 2) | **B uniquement**, y compris à l'étape 9 |
| `utils/constants.js` | B (étape 2) | A (étape 3, valeurs des domaines, avec l'accord de B), B (étape 7) |
| `utils/helpers.js` | B (étape 2) | B (étape 6) |
| `services/openLibraryService.js` | A (étape 3) | A (étape 4) |
| `components/ResourceCard.jsx` | A (étape 3) | A (étapes 4 et 5) |

## 3. Planning détaillé

### Sprint 0 — Démarrage (J1, ensemble, sur le PC de A)
| Ordre | Qui | Tâche |
|---|---|---|
| 0 | A + B | Vérifier `node -v` : **22 LTS recommandé, minimum 20.19** (exigé par Vite). Installer Node 22 LTS si besoin. Vérifier aussi `git --version` et avoir un compte GitHub. |
| 1 | A | Ouvrir un terminal dans le dossier parent (ex. `projects`) et lancer : `npm create vite@latest skillup -- --template react`. Si l'outil demande « Install with npm and start now? », répondre **No**. |
| 2 | A | Copier `CAHIER_DES_CHARGES.md`, `PLAN_SPRINTS.md`, `PROMPTS_ANTIGRAVITY.md` **et le dossier `.agents`** dans le nouveau dossier `skillup`. Garder une copie de secours ailleurs. |
| 3 | A | Ouvrir le dossier `skillup` dans Antigravity. Faire les **réglages de l'agent** et vérifier que la règle et les 4 workflows sont chargés (`PROMPTS_ANTIGRAVITY.md`, section 1). |
| 4 | A | **Prompt 0** → valider le plan → tester → premier commit `etape-0 : initialisation` sur `main` |
| 5 | A | Créer un dépôt GitHub **privé**, pousser `main`, inviter B |
| 6 | B | Cloner le dépôt, `npm install`, copier `.env.example` en `.env.local`, `npm run dev`. Ouvrir le dossier dans Antigravity, faire **ses propres réglages de l'agent** (section 1.2 des prompts) et vérifier que la règle et les workflows sont chargés. |
| 7 | A + B | Créer chacun une clé Gemini sur Google AI Studio, la coller dans son `.env.local`, relancer `npm run dev`, noter le nom exact du modèle « flash » |
| 8 | A + B | Lire le cahier des charges **en entier**, remplir les noms et les dates en haut de ce fichier |

### Sprint 1 — Fondations (semaine 1)
| Jour | Membre A | Membre B | Synchro |
|---|---|---|---|
| J2 | Étape 1 — Routing | Étape 2 — Fondations | Revue croisée + merge des deux le soir (ou J3 au plus tard) |
| J3–J5 | Étape 3 — Catalogue | Étape 6 — Révisions | Point quotidien de 10 min |
| J6 | Finir, puis **`/revue 3`** | Finir, puis **`/revue 6`** | Revue croisée, merge de 3 et de 6 (l'un après l'autre, voir section 5) |
| J7 | **Revue de sprint** | **Revue de sprint** | Chacun fait la démo **et explique le code de l'autre** |

### Sprint 2 — Fonctionnalités (semaine 2)
| Jour | Membre A | Membre B | Synchro |
|---|---|---|---|
| J8–J9 | Étape 4 — Détail | Étape 7 — Assistant IA | — |
| J10–J11 | Étape 5 — Favoris | Finir 7, merge, puis relire l'étape 4 de A | Merge de 4, 5 et 7 avant la fin de J11 |
| J12–J13 | Relire l'étape 7 de B | Étape 8 — Accueil (après le merge de 5) | Merge de 8 |
| J14 | **Revue de sprint** | **Revue de sprint** | Scénario complet de la section 13.2 du cahier, sans erreur |

### Sprint 3 — Livraison (semaine 3)
| Jour | Membre A | Membre B | Synchro |
|---|---|---|---|
| J15–J16 | Étape 9 sur Ressources, Détail, Favoris (corrections de style dans les composants ; besoins sur `global.css` transmis à B) | Étape 9 sur Navbar, Accueil, Révisions, Assistant **+ toutes les modifications de `global.css`** | Merge |
| J17 | Étape 10 : **tests manuels** des modules de **B** (checklist M de la section 7) | Étape 10 : **tests manuels** des modules de **A** | Liste des corrections (`/correction`) |
| J18 | `/verification-finale`, corrections, `README.txt` | Test du zip dans un dossier neuf, sur son propre PC | Livrable final prêt |
| J19 | Saisir les **données de démo** dans le navigateur de soutenance (2–3 favoris, 3–4 tâches dont 1 terminée), vérifier la clé Gemini | Questions 13.3, modifications en direct 13.2 bis | — |
| J20 | Répétition chronométrée (10 min) | Répétition chronométrée (10 min) | Plan B réseau : demander au navigateur intégré d'Antigravity d'**enregistrer le scénario de démo** (13.2) + quelques captures — secours uniquement |
| J21 | Marge de sécurité / soutenance | | |

> Les données de démo sont saisies **à la main dans l'application**, jamais ajoutées dans le code.

## 4. Déroulement d'une étape (même méthode pour chaque étape)

1. **Branche** : `git checkout main`, `git pull`, puis `git checkout -b etape-N-nom`.
2. **Antigravity** : nouvelle conversation (mode **Planning**). Coller **le prompt de l'étape** (la règle `.agents/rules` est chargée automatiquement ; sinon, coller Prompt 00 + prompt de l'étape).
3. **Plan** : lire l'artifact du plan, le commenter si besoin, puis répondre « Plan validé, tu peux coder ».
4. **Test** : relire les diffs, puis vérifier soi-même chaque point du « Critère de validation » du prompt (les captures de l'agent aident, mais ne remplacent pas votre test).
5. **Commit local** sur la branche : `git add .` puis `git commit -m "etape-N : nom"`.
6. **Revue** : **`/revue N`** dans la même conversation. Si besoin, **`/correction`**, retester, puis nouveau commit (`git commit -m "etape-N : corrections revue"`).
7. **Comprendre** : **`/expliquer <fichier>`** sur les fichiers clés, puis expliquer l'étape à l'autre membre.
8. **Intégrer** : `git pull origin main` (récupère le travail du binôme), résoudre les conflits éventuels, **retester**, commit si besoin, puis `git push -u origin etape-N-nom`.
9. **Pull Request** sur GitHub : **l'autre membre relit et merge**.

### Definition of Done (une étape est terminée quand…)
- [ ] Le plan a été validé avant le code.
- [ ] Tous les critères de validation du prompt sont vérifiés à la main.
- [ ] Aucune erreur ni aucun avertissement dans la console.
- [ ] L'agent a produit un walkthrough de l'étape.
- [ ] `/revue` ne signale rien hors périmètre.
- [ ] `npm run lint` ne signale pas d'erreur sur les fichiers de l'étape.
- [ ] L'autre membre a relu la Pull Request et sait expliquer le code.
- [ ] La branche est mergée dans `main` et `main` fonctionne.

## 5. Règles Git

```bash
# 1. Démarrer une étape
git checkout main
git pull
git checkout -b etape-3-catalogue

# 2. Après les tests : commit local (AVANT le Prompt R)
git add .
git commit -m "etape-3 : catalogue"

# 3. Après la revue et les corrections
git add .
git commit -m "etape-3 : corrections revue"

# 4. Intégrer le travail du binôme, puis publier
git pull origin main          # fusionne main dans la branche (après le commit, jamais avant)
#    → en cas de conflit : résoudre, retester, puis git add . && git commit
git push -u origin etape-3-catalogue
# 5. Ouvrir une Pull Request sur GitHub : l'autre membre relit et merge
```

- **Toujours committer avant `git pull`** : sinon Git refuse le pull ou mélange les modifications.
- `main` doit **toujours** fonctionner.
- Une branche par étape, mergée seulement après revue.
- **Deux Pull Requests qui touchent `App.jsx`** (ex. étapes 5 et 6) : merger la première, puis le propriétaire de la seconde refait l'étape 4 de la section 4 avant que l'autre merge.
- `.env.local` n'est **jamais** commité (déjà exclu par `*.local` dans `.gitignore`).

### Création de l'archive (étape 10, sur `main` à jour)
```bash
git checkout main
git pull
git archive --format=zip --output=../SkillUp_NOM1_NOM2.zip HEAD
```
- Cette commande ne prend que les fichiers suivis par Git : `node_modules`, `dist` et `.env.local` sont exclus automatiquement, comme l'exige l'énoncé.
- `README.txt` doit être **commité sur `main`** avant de créer l'archive.
- **Fichiers de travail** (cahier, plan, prompts, dossier `.agents`) : ils montrent que vous avez travaillé avec un agent IA. Vérifiez les règles du module sur les outils IA, puis décidez. Pour les exclure de l'archive sans les supprimer, créez à la racine un fichier `.gitattributes` contenant ces quatre lignes, commitez-le, puis relancez la commande :
  ```
  CAHIER_DES_CHARGES.md export-ignore
  PLAN_SPRINTS.md export-ignore
  PROMPTS_ANTIGRAVITY.md export-ignore
  .agents export-ignore
  ```
- **Test obligatoire** : dézipper dans un dossier neuf, puis `npm install`, créer `.env.local` et lancer `npm run dev`.

## 6. Rituels (légers)

| Quand | Quoi | Durée |
|---|---|---|
| Chaque jour | Point rapide : fait hier / prévu aujourd'hui / blocage | 10 min |
| Chaque Pull Request | Relecture par l'autre membre + explication du code | 15–20 min |
| Fin de sprint (J7, J14) | Démo mutuelle : chacun présente **le module de l'autre** | 30 min |
| J20 | Répétition de la soutenance, chronométrée | 2 × 15 min |

## 7. Recette : qui vérifie quoi (étape 10)

La checklist de la section 14 du cahier est partagée en deux. **L'agent ne coche jamais un test manuel.**

| Vérifications **automatiques** (agent, Prompt 10) | Vérifications **manuelles** (binôme, checklist M) |
|---|---|
| `/verification-finale` lance toutes les vérifications ci-dessous | |
| Recherche de `push(`, `splice(`, `.sort(`, `.reverse(` dans `src/` | Les 6 routes et le NavLink actif |
| Recherche de `key={index` / `key={i` dans `src/` | Catalogue : 4 cas de recherche, filtre, spinner, erreur hors ligne, état vide |
| Recherche de `AIza` dans `src/` | Détail : depuis une carte **et** en ouvrant l'URL directement |
| `npm run lint` et `npm run build` | Favoris et tâches conservés après F5 et fermeture de l'onglet |
| Composants fonctionnels uniquement, dépendances des `useEffect` relues | Validation du formulaire, 3 filtres, progression |
| Présence de `README.txt` conforme, absence de `README.md` de Vite | Assistant : bouton désactivé, chargement, cas d'erreur |
| Aucune fonctionnalité hors annexe A | Responsive (375 / 768 / 1280 px) et test sur téléphone (`npm run dev -- --host`) |
| | Test du zip dans un dossier neuf, avec `node -v` ≥ 20.19 |

## 8. Plan de secours

| Problème | Solution |
|---|---|
| L'agent Antigravity atteint sa limite d'utilisation | Continuer l'étape à la main en suivant le prompt et le cahier (ils sont assez précis), ou l'autre membre reprend sur son PC |
| L'agent casse quelque chose | Refuser les diffs dans Antigravity ; sinon `git restore .` (annule les changements non committés) ou revenir au dernier commit de la branche |
| La règle ou les workflows ne sont pas chargés | Renommer `.agents` en `.agent` (ou l'inverse) selon la version, recharger la fenêtre ; sinon coller le Prompt 00 et les prompts R/C/E |
| Quota Gemini épuisé pendant le développement | Utiliser la clé de l'autre membre dans `.env.local`, puis relancer `npm run dev` |
| Quota Gemini ou réseau en panne le jour J | Plan B de la section 13.2 du cahier (captures en secours uniquement) |
| Un membre est absent | L'autre a relu toutes les Pull Requests et peut présenter tout le code |
| Retard sur le planning | Réduire les répétitions (J19–J20), **jamais** l'étape 10 ni le test du zip |

## 9. Tableau de suivi

| Étape | Responsable | Branche | Plan validé | Codé | Testé | Revu | Mergé |
|---|---|---|---|---|---|---|---|
| 0 — Initialisation | A + B | `main` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 1 — Routing | A | `etape-1-routing` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 2 — Fondations | B | `etape-2-fondations` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 3 — Catalogue | A | `etape-3-catalogue` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 4 — Détail | A | `etape-4-detail` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 5 — Favoris | A | `etape-5-favoris` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 6 — Révisions | B | `etape-6-revisions` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 7 — Assistant IA | B | `etape-7-assistant` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 8 — Accueil | B | `etape-8-accueil` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 9 — Finitions | A + B | `etape-9-finitions` | ☐ | ☐ | ☐ | ☐ | ☐ |
| 10 — Recette et livrable | A + B | `etape-10-recette` | ☐ | ☐ | ☐ | ☐ | ☐ |

---

## Annexe — Modifications de la version 2

| # | Modification |
|---|---|
| 1 | Ordre Git corrigé : **commit avant `git pull`** (sections 4 et 5) |
| 2 | Commit local **avant** le Prompt R, pour que la revue voie le code |
| 3 | Sprint 0 : projet créé dans un dossier neuf par la commande Vite, puis copie des `.md` |
| 4 | Prompt 00 enregistré comme règle du workspace Antigravity |
| 5 | Recette partagée : vérifications automatiques (agent) / manuelles (binôme) — section 7 |
| 6 | Propriétaire de chaque fichier partagé ; `global.css` réservé à B, y compris à l'étape 9 |
| 7 | Vraies dates à remplir ; données de démo planifiées à J19 |
| 8 | Plan de secours (section 8) ; choix des `.md` dans l'archive avec `.gitattributes` |
| 9 | Règle de merge pour deux Pull Requests qui touchent `App.jsx` |

## Annexe — Modifications de la version 3

| # | Modification |
|---|---|
| 1 | Sprint 0 : vérification de Node (22 LTS recommandé, minimum 20.19, exigé par Vite) et de Git |
| 2 | Sprint 0 : dossier `.agents` (règle + workflows) copié dans le projet ; réglages de l'agent faits par **chaque** membre |
| 3 | Méthode d'une étape : commentaires sur l'artifact du plan, revue des diffs, workflows `/revue`, `/correction`, `/expliquer` |
| 4 | Definition of Done : walkthrough de l'agent obligatoire |
| 5 | J20 : vidéo du scénario de démo enregistrée par le navigateur intégré (plan B) |
| 6 | Archive : `.agents` ajouté à `.gitattributes` si vous excluez les fichiers de travail |
| 7 | Plan de secours : chargement de la règle et des workflows |

