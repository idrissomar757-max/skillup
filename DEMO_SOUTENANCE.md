# SkillUp — Scénario de démonstration (6 minutes)

Référence : cahier §13.2 et checklist M (`PLAN_SPRINTS.md`, section 7).
Ce document propose un déroulé. Chaque test reste à faire et à valider par le binôme.

## La veille

- Vérifier la clé Gemini dans Google AI Studio : validité, quota, et **restriction de la clé** (sites autorisés : `http://localhost:5173/*`).
- `npm run check` doit être entièrement vert.
- Dans le navigateur de démo, saisir à la main 2 ou 3 favoris et 3 ou 4 tâches, dont une terminée (cahier §13.2).
- Garder ouverts : DevTools (onglet **Network**, liste « No throttling / Offline »), et un onglet de secours avec des captures du catalogue et de l'assistant.
- Ne **pas** rechercher « jardinage » la veille. Une recherche réussie est gardée 7 jours (`skillup_ol_saved_v1`) et s'afficherait à la place de l'erreur. En cas de doute : DevTools > Application > Local Storage > supprimer `skillup_ol_saved_v1`.

## Déroulé

| Minute | Action | Exigence montrée | Plan B |
|---|---|---|---|
| 0:00 | Ouvrir `/`. Montrer les statistiques (favoris, tâches, progression). Cliquer sur chaque lien de la barre : le lien actif change. | M5 : 6 routes, Navbar avec NavLink, aperçu statistique | Fonctionne hors ligne : tout vient du localStorage. |
| 0:45 | `/ressources` : chercher « react », puis filtrer par domaine. Montrer le spinner. | M1 : cartes, recherche, filtre, spinner | Si Open Library est en panne, les résultats de secours s'affichent avec un bandeau (écart 11). Une phrase suffit : « l'application reste utile même si l'API tombe ». |
| 1:30 | Chercher « xqzkw » : aucun résultat. | M1 : état vide | — |
| 1:45 | **Erreur hors ligne (E-03).** DevTools > Network > **Offline**, puis chercher **« jardinage »**. | M1 : `ErrorMessage` (« Impossible de charger les ressources. Vérifiez votre connexion. ») avec bouton « Réessayer » | Hors ligne, une recherche **courante** (par exemple « programming ») affiche le catalogue de secours, pas l'erreur : c'est voulu. Il faut un mot absent des 59 livres de secours, comme « jardinage ». Remettre **No throttling** juste après. |
| 2:15 | Ouvrir le détail d'une carte, puis recopier l'URL dans un nouvel onglet. | M1 : vue détaillée depuis la carte **et** par URL directe | Une fiche déjà ouverte s'affiche même en panne (résultats enregistrés). |
| 2:45 | Ajouter un favori, cliquer encore (pas de doublon), aller sur `/favoris`, F5, retirer. | M2 : ajout, dédoublonnage, vue dédiée, persistance, réactivité | Fonctionne hors ligne. |
| 3:30 | `/revisions` : valider avec un titre vide (« Le titre est obligatoire. »), ajouter une tâche, basculer son statut, 3 filtres, barre de progression, F5. | M3 complet | Fonctionne hors ligne. |
| 4:30 | `/assistant` : montrer le bouton désactivé quand le champ est vide, poser une question courte, montrer le chargement puis le texte brut. | M4 : textarea contrôlé, bouton désactivé, chargement, réponse en texte brut | **Erreur sans dépendre du quota :** pendant le chargement, passer en Offline : un message d'erreur s'affiche au lieu d'une page cassée. Remettre No throttling. Si Gemini est indisponible, montrer cette erreur gérée et la capture d'une réponse. |
| 5:15 | Réduire la fenêtre à 768 px : menu burger (576–991 px). Puis 375 px : barre d'onglets en bas (écart 7), grille sur 1 colonne. Taper `/abc` : « Page introuvable ». | M5 : responsive ; route inconnue gérée (écart 14) | DevTools > mode appareil (Ctrl+Maj+M). |
| 5:45 | Conclure : écarts assumés documentés dans `ECARTS_ASSUMES.md`. | §14 : transparence sur le périmètre | — |

## Question probable : « Votre clé API est-elle visible ? » (E-15)

Réponse attendue, en 4 phrases :

1. Oui : toute variable qui commence par `VITE_` est intégrée au JavaScript envoyé au navigateur, donc visible dans DevTools.
2. C'est imposé par l'énoncé (§10 : clé dans `.env.local`, lue avec `import.meta.env`), pour un projet 100 % frontend.
3. En production, il faudrait un petit serveur intermédiaire qui garde la clé et appelle Gemini à notre place.
4. Pour limiter le risque, la clé est restreinte dans Google AI Studio, le site n'est jamais publié, et `.env.local` n'est ni dans Git ni dans le zip.

## À vérifier par le binôme avant le jour J

- [ ] Le mot-clé « jardinage » affiche bien l'`ErrorMessage` en mode Offline réel (DevTools), pas seulement avec `?panne=1`.
- [ ] Le message affiché quand on coupe le réseau pendant une question à l'assistant.
- [ ] Le déroulé complet tient en 6 minutes, chronométré.
