SkillUp — Application Web React d'apprentissage
Module : Frameworks Web (React.js) — IIT 3ème Licence GLSI — 2026-2027

Membres du binôme :
- Omar IDRISS
- Khaled MNEJJA

Prérequis : Node.js 22 LTS recommandé (minimum 20.19, exigé par Vite).
Vérifier avec : node -v

1. Installer les dépendances :
   npm install

2. Configurer la clé de l'assistant IA :
   - Copier le fichier .env.example et le renommer en .env.local
   - Créer une clé gratuite sur Google AI Studio (https://aistudio.google.com)
   - Coller la clé après VITE_AI_API_KEY= dans .env.local
   - Important : si vous modifiez .env.local alors que le serveur tourne,
     arrêtez-le (Ctrl+C) puis relancez npm run dev.

3. Lancer le projet :
   npm run dev
   puis ouvrir l'adresse affichée (par défaut http://localhost:5173)
