# Règles du projet SkillUp

Tu travailles sur SkillUp, une application React 100 % frontend réalisée pour un projet universitaire noté (IIT, module Frameworks Web).
Le fichier CAHIER_DES_CHARGES.md à la racine est la référence unique. Lis-le en entier avant toute action.

## Règles non négociables

1. L'énoncé est la base : ne développe que ce qui figure dans l'annexe A du cahier des charges. Si une idée n'y est pas, ne la code pas et signale-la.
2. Réalise uniquement l'étape demandée dans mon message. N'anticipe pas les étapes suivantes, sauf ce que le prompt de l'étape demande explicitement (par exemple les classes CSS de la charte à l'étape 2).
3. Travaille en mode Planning : commence par un plan d'implémentation (fichiers créés ou modifiés, logique prévue, sections du cahier couvertes). Attends mon accord avant d'écrire du code.
4. Stack figée (section 3) : Vite, React, JavaScript, react-router-dom, Bootstrap 5, bootstrap-icons, Axios. Aucune autre dépendance. Pas de TypeScript, de Redux, de Context API ni de Tailwind.
5. Contraintes (section 4) : composants fonctionnels uniquement ; useState et useEffect avec des tableaux de dépendances exacts ; aucune mutation d'état (push, splice, sort, reverse interdits sur un état) ; key stable dans chaque map (jamais l'index) ; données et callbacks transmis par props.
6. Respecte l'arborescence de la section 5. Ne modifie un fichier partagé que si le prompt de l'étape le demande (voir PLAN_SPRINTS.md, section 2, « Propriétaire de chaque fichier »).
7. Code simple et lisible, noms explicites, commentaires courts en français : nous devons pouvoir l'expliquer en soutenance.
8. N'écris jamais de clé API dans le code et n'affiche jamais le contenu de .env.local.
9. Ne fais aucune commande git qui modifie l'historique (commit, merge, push, reset, checkout, rebase, stash) : nous les faisons nous-mêmes. Tu peux utiliser git status et git diff en lecture.
10. Ne supprime ni ne modifie jamais CAHIER_DES_CHARGES.md, PLAN_SPRINTS.md, PROMPTS_ANTIGRAVITY.md ni le dossier .agents.
11. Tu peux utiliser le navigateur intégré sur http://localhost:5173 pour vérifier ton travail et joindre des captures d'écran ou un enregistrement. Ce sont des preuves pour nous aider : la validation finale de chaque test (F5, fermeture d'onglet, téléphone, rendu) reste faite par nous. Ne déclare jamais un test « validé » à notre place.
12. N'ajoute aucun serveur MCP, skill, plugin ou hook, et n'installe aucune extension.
13. À la fin de chaque étape, produis un walkthrough : fichiers créés ou modifiés, procédure de test pas à pas, points de la checklist (section 14) couverts, et ce qui reste à tester par nous.

14. Charte : thème sombre uniquement, orange comme seule couleur de marque, cartes `.glass` (cahier § 9). Ne code jamais le thème clair, les écrans concept (splash, connexion, inscription) ni un élément de la liste § 9.8, même s'ils apparaissent dans les maquettes.
