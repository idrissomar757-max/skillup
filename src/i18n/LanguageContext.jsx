import { useCallback, useEffect, useMemo, useState } from 'react'
import useLocalStorage from '../hooks/useLocalStorage.js'
import { STORAGE_KEYS } from '../utils/constants.js'
import { LanguageContext, sanitizeLanguage } from './languageCore.js'
import { isDictionaryLoaded, loadDictionary } from './translations.js'

export function LanguageProvider({ children }) {
  const [language, setStoredLanguage] = useLocalStorage(
    STORAGE_KEYS.LANGUAGE,
    'fr',
    sanitizeLanguage,
  )
  // Incrémenté quand un dictionnaire arrive : les textes traduits se réaffichent
  const [dictionaryVersion, setDictionaryVersion] = useState(0)

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])

  // Langue changée sans passer par setLanguage (autre onglet) : on charge son dictionnaire
  useEffect(() => {
    if (isDictionaryLoaded(language)) {
      return undefined
    }
    let cancelled = false
    loadDictionary(language).then(
      () => {
        if (!cancelled) {
          setDictionaryVersion((version) => version + 1)
        }
      },
      () => {},
    )
    return () => {
      cancelled = true
    }
  }, [language])

  // Change de langue seulement une fois son dictionnaire chargé : pas d'écran à moitié traduit.
  // Si le chargement échoue (hors ligne), la langue actuelle est gardée.
  const setLanguage = useCallback(
    (nextLanguage) => {
      const safeLanguage = sanitizeLanguage(nextLanguage)
      loadDictionary(safeLanguage).then(
        () => setStoredLanguage(safeLanguage),
        () => {},
      )
    },
    [setStoredLanguage],
  )

  // Même objet tant que la langue ne change pas : les composants traduits ne se re-rendent pas pour rien
  const contextValue = useMemo(
    () => ({ language, setLanguage, dictionaryVersion }),
    [language, setLanguage, dictionaryVersion],
  )

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  )
}
