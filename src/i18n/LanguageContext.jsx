import { useEffect } from 'react'
import useLocalStorage from '../hooks/useLocalStorage.js'
import { STORAGE_KEYS } from '../utils/constants.js'
import { LanguageContext, SUPPORTED_LANGUAGES } from './languageCore.js'

function sanitizeLanguage(value) {
  return SUPPORTED_LANGUAGES.includes(value) ? value : 'fr'
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useLocalStorage(
    STORAGE_KEYS.LANGUAGE,
    'fr',
    sanitizeLanguage,
  )

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}
