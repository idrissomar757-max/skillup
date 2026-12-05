import { createContext, useContext } from 'react'

export const SUPPORTED_LANGUAGES = ['fr', 'en', 'ar']

// Langue autorisée, français par défaut
export function sanitizeLanguage(value) {
  return SUPPORTED_LANGUAGES.includes(value) ? value : 'fr'
}
export const LanguageContext = createContext({ language: 'fr', setLanguage: () => {} })

export function useLanguage() {
  return useContext(LanguageContext)
}
