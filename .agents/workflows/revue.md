---
description: Revue d'une étape SkillUp avant merge (après le commit local). Usage : /revue <numéro de l'étape>
---

# Revue avant merge

Ne modifie aucun fichier.

1. Lance `git status`. S'il reste des changements non committés, signale-les en premier.
2. Analyse le code de la branche avec `git diff main...HEAD` (et `git diff` pour d'éventuels changements non committés).
3. Compare ce code au prompt de l'étape indiquée dans PROMPTS_ANTIGRAVITY.md et au CAHIER_DES_CHARGES.md.
4. Réponds avec un tableau :
   - **Conformité** : chaque point demandé par le prompt de l'étape est-il réalisé ? (OK / manquant)
   - **Hors périmètre** : y a-t-il quelque chose d'absent de l'annexe A, ou qui appartient à une autre étape ?
   - **Fichiers partagés** : un fichier dont l'auteur de l'étape n'est pas propriétaire (PLAN_SPRINTS.md, section 2) a-t-il été modifié sans que le prompt le demande ?
   - **Contraintes de la section 4** : composants fonctionnels, dépendances des useEffect, immutabilité, key stables, props, clé API.
   - **Risques à l'exécution** : erreurs ou avertissements React probables (nous vérifierons la console nous-mêmes).
5. Termine par les 3 à 5 notions de cette étape que nous devons savoir justifier en soutenance, avec une explication simple de chacune.
