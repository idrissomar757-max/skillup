---
description: Vérifications automatiques de fin de projet SkillUp et création du README.txt (étape 10). Les tests manuels restent faits par le binôme.
---

# Vérifications automatiques et livrable

Ne corrige aucun problème sans mon accord. Ne crée pas l'archive zip.

1. Lance ces recherches dans `src/` : `push(`, `splice(`, `.sort(`, `.reverse(`, `key={index`, `key={i`, `AIza`. Pour chaque résultat, indique le fichier et la ligne, et dis s'il concerne un état React (problème) ou non.
2. Relis chaque useEffect du projet : pour chacun, donne le fichier, les dépendances déclarées, et confirme qu'aucune dépendance ne manque.
3. Vérifie que tous les composants sont fonctionnels et qu'aucune dépendance hors section 3 du cahier n'apparaît dans package.json.
4. Compare l'application à l'annexe A du cahier : signale toute fonctionnalité qui n'y figure pas.
5. Lance `npm run lint` puis `npm run build` et liste les erreurs éventuelles.
6. Crée README.txt à la racine selon le modèle de la section 11 du cahier, en laissant « Prénom NOM » pour les membres. Vérifie que README.md n'existe pas.
7. Donne un tableau : vérification / OK ou KO / preuve. N'y mets aucun test manuel : rappelle seulement que la checklist M (PLAN_SPRINTS.md, section 7) reste à faire par nous.
