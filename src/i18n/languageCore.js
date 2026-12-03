import { createContext, useContext } from 'react'

export const SUPPORTED_LANGUAGES = ['fr', 'en', 'ar']
export const LanguageContext = createContext({ language: 'fr', setLanguage: () => {} })

export function useLanguage() {
  return useContext(LanguageContext)
}
