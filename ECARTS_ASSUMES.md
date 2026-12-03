# SkillUp — Écarts assumés par rapport au cahier des charges

Le cahier des charges (`CAHIER_DES_CHARGES.md`) demande de ne développer que ce qui figure dans l'annexe A (règle en tête du document, checklist §14 : « Aucune fonctionnalité absente de l'annexe A »).
Le binôme a choisi de conserver trois éléments qui sortent de ce cadre. Ce document explique lesquels, pourquoi, et comment ils restent isolés du reste du projet.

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

## Ce qui n'a pas été ajouté

Pour rester dans l'esprit du cahier, les éléments suivants ont été volontairement retirés ou écartés : page de connexion, écran d'introduction, gestion des comptes, backend, boutons « Réessayer » et dépendances non listées au §3.

## Rendu final

Conformément au §11, l'archive `.zip` ne contient ni `node_modules`, ni `dist`, ni `.env.local`. Le dossier `nv/` contient des copies de travail des documents (maquettes, anciennes versions du cahier). Il n'est pas nécessaire au fonctionnement de l'application : le binôme décide s'il doit figurer dans l'archive.
