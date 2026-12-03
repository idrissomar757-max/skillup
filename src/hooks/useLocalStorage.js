import { useEffect, useRef, useState } from 'react'
import { STORAGE_KEYS } from '../utils/constants.js'
import { sanitizeFavoris, sanitizeTaches } from '../utils/helpers.js'

// Résout le sanitizer explicite ou implicite selon la clé localStorage (Plan 3)
export function resolveSanitizer(cle, sanitize) {
  if (typeof sanitize === 'function') {
    return sanitize
  }
  if (cle === STORAGE_KEYS.FAVORIS) {
    return sanitizeFavoris
  }
  if (cle === STORAGE_KEYS.TACHES) {
    return sanitizeTaches
  }
  return null
}

// Lecture et validation pure d'une chaîne JSON brute issue du localStorage
export function parseStoredValue(rawString, valeurInitiale, sanitize) {
  if (rawString === null || rawString === undefined) {
    return valeurInitiale
  }
  try {
    const parsed = JSON.parse(rawString)
    if (typeof sanitize === 'function') {
      return sanitize(parsed)
    }
    if (Array.isArray(valeurInitiale) && !Array.isArray(parsed)) {
      return valeurInitiale
    }
    return parsed ?? valeurInitiale
  } catch {
    return valeurInitiale
  }
}

// Fonctionne comme useState, mais la valeur est conservée dans le localStorage
// avec validation optionnelle par schéma (sanitize) et synchronisation multi-onglets
// (cahier des charges, section 7.4).
function useLocalStorage(cle, valeurInitiale, sanitize) {
  const effectiveSanitize = resolveSanitizer(cle, sanitize)
  const initialRef = useRef(valeurInitiale)
  const skipNextWriteRef = useRef(false)

  // Conserve la référence de valeurInitiale à jour sans ré-attacher le listener storage
  useEffect(() => {
    initialRef.current = valeurInitiale
  }, [valeurInitiale])

  // Lecture initiale (une seule fois, grâce à la fonction passée à useState).
  // Si la donnée est absente, corrompue ou d'un type incompatible, on garde la valeur initiale.
  const [valeur, setValeur] = useState(() => {
    try {
      return parseStoredValue(localStorage.getItem(cle), valeurInitiale, effectiveSanitize)
    } catch {
      return valeurInitiale
    }
  })

  // Écriture protégée à chaque changement de la clé ou de la valeur
  useEffect(() => {
    if (skipNextWriteRef.current) {
      skipNextWriteRef.current = false
      return
    }
    try {
      localStorage.setItem(cle, JSON.stringify(valeur))
    } catch (error) {
      // Stockage plein (QuotaExceededError) ou bloqué par le navigateur : l'application continue
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(
          new CustomEvent('skillup:storage-quota-error', {
            detail: { key: cle, name: error?.name || 'QuotaExceededError' },
          }),
        )
      }
    }
  }, [cle, valeur])

  // Synchronisation automatique entre onglets ouverts sur le même navigateur
  useEffect(() => {
    function handleStorageChange(event) {
      try {
        if (event.storageArea !== localStorage) {
          return
        }
      } catch {
        return
      }
      if (event.key !== cle && event.key !== null) {
        return
      }
      const nextValue =
        event.key === null
          ? initialRef.current
          : parseStoredValue(event.newValue, initialRef.current, effectiveSanitize)
      setValeur((prev) => {
        if (Object.is(prev, nextValue)) {
          return prev
        }
        skipNextWriteRef.current = true
        return nextValue
      })
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [cle, effectiveSanitize])

  return [valeur, setValeur]
}

export default useLocalStorage
