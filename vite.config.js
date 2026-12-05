import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Bibliothèques (React, routeur, Axios) dans un fichier à part : le navigateur les garde
  // en cache d'une version à l'autre et le fichier principal passe sous 500 kB
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|axios)[\\/]/,
            },
          ],
        },
      },
    },
  },
  // Tests automatiques (npm test) : navigateur simulé jsdom, fichiers *.test.js(x) dans src/
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{js,jsx}'],
    // Les dictionnaires anglais / arabe sont chargés à la demande dans l'application ;
    // pour les tests, ils sont enregistrés d'avance
    setupFiles: ['./src/setupTests.js'],
  },
})
