import axios from 'axios'
import { OPEN_LIBRARY_BASE_URL, DEFAULT_QUERY } from '../utils/constants.js'
import { normalizeWorkId } from '../utils/helpers.js'

// Instance Axios dédiée à Open Library : délai maximal de 10 secondes,
// pour afficher une erreur plutôt qu'un chargement infini (cahier, 8.1.1).
const openLibraryApi = axios.create({
  baseURL: OPEN_LIBRARY_BASE_URL,
  timeout: 10000,
})

// Cache client léger (Mémoire bornée + sessionStorage avec éviction) — TTL 5 minutes
export const CACHE_TTL_MS = 5 * 60 * 1000
export const CACHE_PREFIX = 'skillup_ol_cache_v1:'
const MAX_MEMORY_ENTRIES = 50
const RETRYABLE_HTTP_STATUSES = new Set([429, 502, 503, 504])
const SUBJECT_TOTAL_BUDGET_MS = 12000
const memoryCache = new Map()
const inFlightRequests = new Map()

// Mémoire d'une panne récente d'Open Library (réseau coupé, délai dépassé, erreur 5xx).
// Pendant OUTAGE_MEMORY_MS, les pages affichent tout de suite le catalogue de secours au lieu
// d'attendre 10 secondes à chaque recherche ; la vraie requête part quand même en arrière-plan.
// Gardée aussi en sessionStorage pour qu'un rechargement de la page en profite.
export const OUTAGE_MEMORY_MS = 2 * 60 * 1000
const OUTAGE_STORAGE_KEY = 'skillup_ol_outage_until'
const OUTAGE_CATEGORIES = new Set(['network', 'timeout', 'server'])
let outageUntil = 0

function readStoredOutage() {
  try {
    const stored = Number(window.sessionStorage.getItem(OUTAGE_STORAGE_KEY))
    return Number.isFinite(stored) ? stored : 0
  } catch {
    return 0
  }
}

function writeStoredOutage(value) {
  try {
    if (value > 0) {
      window.sessionStorage.setItem(OUTAGE_STORAGE_KEY, String(value))
    } else {
      window.sessionStorage.removeItem(OUTAGE_STORAGE_KEY)
    }
  } catch {
    // sessionStorage indisponible : la mémoire en RAM suffit
  }
}

// Mode démo, en développement uniquement : ?panne=1 dans l'adresse simule une panne
// d'Open Library (gardé pour l'onglet), ?panne=0 l'arrête. Absent du site construit (npm run build).
const SIMULATED_OUTAGE_KEY = 'skillup_simulate_outage'

function readSimulatedOutageParam() {
  return new URLSearchParams(window.location.search).get('panne')
}

// Lecture pure, utilisable pendant le rendu : ?panne= dans l'adresse prime,
// sinon on relit le choix gardé pour l'onglet. N'écrit jamais rien.
export function isOutageSimulated() {
  if (!import.meta.env.DEV || typeof window === 'undefined') {
    return false
  }
  try {
    const param = readSimulatedOutageParam()
    if (param === '1' || param === '0') {
      return param === '1'
    }
    return window.sessionStorage.getItem(SIMULATED_OUTAGE_KEY) === '1'
  } catch {
    return false
  }
}

// Garde le choix ?panne= pour l'onglet. Appelée seulement hors rendu :
// au début d'une requête et dans isOpenLibraryLikelyDown (utilisé dans les effets).
function rememberSimulatedOutage() {
  try {
    const param = readSimulatedOutageParam()
    if (param === '1') {
      window.sessionStorage.setItem(SIMULATED_OUTAGE_KEY, '1')
    } else if (param === '0') {
      window.sessionStorage.removeItem(SIMULATED_OUTAGE_KEY)
    }
  } catch {
    // sessionStorage indisponible : seul le paramètre de l'adresse compte
  }
}

// Vrai si Open Library a échoué il y a moins de OUTAGE_MEMORY_MS, si le navigateur est hors ligne,
// ou si la panne est simulée (mode démo)
export function isOpenLibraryLikelyDown(now = Date.now()) {
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    rememberSimulatedOutage()
    if (isOutageSimulated()) {
      return true
    }
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true
  }
  return Math.max(outageUntil, readStoredOutage()) > now
}

function markOpenLibraryOutage(err) {
  if (!OUTAGE_CATEGORIES.has(classifyOpenLibraryError(err))) {
    return
  }
  outageUntil = Date.now() + OUTAGE_MEMORY_MS
  writeStoredOutage(outageUntil)
}

function clearOpenLibraryOutage() {
  if (outageUntil === 0 && readStoredOutage() === 0) {
    return
  }
  outageUntil = 0
  writeStoredOutage(0)
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isFreshEntry(entry, now) {
  return (
    isPlainObject(entry) &&
    typeof entry.timestamp === 'number' &&
    Number.isFinite(entry.timestamp) &&
    now >= entry.timestamp &&
    now - entry.timestamp < CACHE_TTL_MS
  )
}

function deepCloneFallback(value) {
  if (Array.isArray(value)) {
    return value.map((item) => deepCloneFallback(item))
  }
  if (isPlainObject(value)) {
    const cloned = {}
    for (const [key, val] of Object.entries(value)) {
      cloned[key] = deepCloneFallback(val)
    }
    return cloned
  }
  return value
}

function cloneCachedData(data) {
  if (data === null || typeof data !== 'object') {
    return data
  }
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(data)
    } catch {
      // Repli ci-dessous si non clonable nativement
    }
  }
  return deepCloneFallback(data)
}

export function classifyOpenLibraryError(err) {
  if (!err || typeof err !== 'object') {
    return 'network'
  }
  if (typeof err.errorType === 'string' && err.errorType) {
    return err.errorType
  }
  const status = err.response?.status
  if (status === 429) {
    return 'rate_limit'
  }
  if (typeof status === 'number' && status >= 500) {
    return 'server'
  }
  // 400 à 499 (sauf 429) : Open Library a refusé la demande. Ce n'est pas une panne,
  // donc cette catégorie n'est pas dans OUTAGE_CATEGORIES.
  if (typeof status === 'number' && status >= 400) {
    return 'client'
  }
  if (
    err.code === 'ECONNABORTED' ||
    err.code === 'ETIMEDOUT' ||
    /timeout/i.test(String(err.message || ''))
  ) {
    return 'timeout'
  }
  if (typeof err.message === 'string' && err.message.startsWith('INVALID_')) {
    return 'server'
  }
  return 'network'
}

export function getOpenLibraryErrorMessage(err, context = 'catalog') {
  const category = classifyOpenLibraryError(err)
  if (category === 'timeout') {
    return 'La requête vers Open Library a expiré. Réessayez dans un instant.'
  }
  if (category === 'rate_limit') {
    return 'Open Library reçoit trop de requêtes pour le moment. Réessayez dans quelques secondes.'
  }
  if (category === 'server') {
    return 'Le service Open Library rencontre une erreur temporaire. Réessayez plus tard.'
  }
  if (category === 'client') {
    if (context === 'subject') {
      return "Open Library n'a pas pu traiter la recherche d'ouvrages pour ce sujet."
    }
    if (context === 'detail') {
      return "Open Library n'a pas pu fournir cette ressource."
    }
    return "Open Library n'a pas pu traiter cette recherche. Modifiez les mots-clés."
  }
  if (context === 'subject') {
    return 'Impossible de charger les ouvrages associés pour ce sujet.'
  }
  if (context === 'detail') {
    return 'Impossible de charger les détails de cette ressource.'
  }
  return 'Impossible de charger les ressources. Vérifiez votre connexion.'
}

// Titre de la carte d'erreur, cohérent avec le message de getOpenLibraryErrorMessage
export function getOpenLibraryErrorTitle(err) {
  const category = classifyOpenLibraryError(err)
  if (category === 'timeout') {
    return 'Open Library met trop de temps'
  }
  if (category === 'rate_limit') {
    return 'Trop de requêtes'
  }
  if (category === 'client') {
    return 'Recherche impossible'
  }
  return 'Open Library ne répond pas'
}

function waitWithSignal(delayMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new axios.CanceledError('CANCELED'))
      return
    }
    const timer = setTimeout(() => {
      if (signal && typeof signal.removeEventListener === 'function') {
        signal.removeEventListener('abort', onAbort)
      }
      resolve()
    }, delayMs)
    function onAbort() {
      clearTimeout(timer)
      reject(new axios.CanceledError('CANCELED'))
    }
    if (signal && typeof signal.addEventListener === 'function') {
      signal.addEventListener('abort', onAbort, { once: true })
    }
  })
}

async function getWithTransientRetry(url, config = {}, signal) {
  // Panne simulée : échec rapide, comme si le serveur ne répondait pas (rien n'est mis en cache)
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    rememberSimulatedOutage()
  }
  if (import.meta.env.DEV && isOutageSimulated()) {
    await waitWithSignal(400, signal)
    const simulatedErr = new Error('SIMULATED_OUTAGE')
    simulatedErr.errorType = 'network'
    throw simulatedErr
  }
  try {
    const response = await requestWithRetry(url, config, signal)
    clearOpenLibraryOutage()
    return response
  } catch (err) {
    if (!signal?.aborted && !axios.isCancel(err)) {
      markOpenLibraryOutage(err)
    }
    throw err
  }
}

async function requestWithRetry(url, config = {}, signal) {
  try {
    return await openLibraryApi.get(url, { ...config, signal })
  } catch (err) {
    if (signal?.aborted || axios.isCancel(err)) {
      throw err
    }
    const status = err?.response?.status
    if (RETRYABLE_HTTP_STATUSES.has(status)) {
      const jitterMs = 450 + Math.floor(Math.random() * 250)
      await waitWithSignal(jitterMs, signal)
      try {
        return await openLibraryApi.get(url, { ...config, signal })
      } catch (retryErr) {
        if (retryErr && typeof retryErr === 'object' && !axios.isCancel(retryErr)) {
          retryErr.errorType = classifyOpenLibraryError(retryErr)
        }
        throw retryErr
      }
    }
    if (err && typeof err === 'object') {
      err.errorType = classifyOpenLibraryError(err)
    }
    throw err
  }
}

// Déduplication des requêtes en vol (protège contre StrictMode et appels concurrents sans casser AbortSignal)
function runDeduplicatedRequest(cacheKey, signal, bypassCache, executor) {
  if (signal?.aborted) {
    return Promise.reject(new axios.CanceledError('CANCELED'))
  }

  if (bypassCache) {
    return executor(signal)
  }

  let entry = inFlightRequests.get(cacheKey)
  if (!entry) {
    const sharedController = new AbortController()
    const promise = Promise.resolve()
      .then(() => executor(sharedController.signal))
      .finally(() => {
        if (inFlightRequests.get(cacheKey) === entry) {
          inFlightRequests.delete(cacheKey)
        }
      })
    entry = {
      subscribers: 0,
      controller: sharedController,
      promise,
    }
    inFlightRequests.set(cacheKey, entry)
  }

  entry.subscribers += 1

  return new Promise((resolve, reject) => {
    let settled = false

    function cleanup() {
      if (signal && typeof signal.removeEventListener === 'function') {
        signal.removeEventListener('abort', onCallerAbort)
      }
    }

    function onCallerAbort() {
      if (settled) {
        return
      }
      settled = true
      cleanup()
      entry.subscribers = Math.max(0, entry.subscribers - 1)
      queueMicrotask(() => {
        if (entry.subscribers <= 0) {
          entry.controller.abort()
          if (inFlightRequests.get(cacheKey) === entry) {
            inFlightRequests.delete(cacheKey)
          }
        }
      })
      reject(new axios.CanceledError('CANCELED'))
    }

    if (signal && typeof signal.addEventListener === 'function') {
      signal.addEventListener('abort', onCallerAbort, { once: true })
    }

    entry.promise.then(
      (result) => {
        if (settled) {
          return
        }
        settled = true
        cleanup()
        entry.subscribers = Math.max(0, entry.subscribers - 1)
        if (signal?.aborted) {
          reject(new axios.CanceledError('CANCELED'))
          return
        }
        resolve(cloneCachedData(result))
      },
      (err) => {
        if (settled) {
          return
        }
        settled = true
        cleanup()
        entry.subscribers = Math.max(0, entry.subscribers - 1)
        if (signal?.aborted) {
          reject(new axios.CanceledError('CANCELED'))
          return
        }
        reject(err)
      },
    )
  })
}

function evictExpiredAndOldestSessionEntries(now) {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return
  }
  try {
    const entries = []
    for (let idx = 0; idx < window.sessionStorage.length; idx += 1) {
      const storageKey = window.sessionStorage.key(idx)
      if (!storageKey || !storageKey.startsWith(CACHE_PREFIX)) {
        continue
      }
      let ts = 0
      let expired = true
      try {
        const parsed = JSON.parse(window.sessionStorage.getItem(storageKey) || 'null')
        if (isFreshEntry(parsed, now)) {
          ts = parsed.timestamp
          expired = false
        }
      } catch {
        expired = true
      }
      // Tableau local (pas un état React) : push est autorisé ici
      entries.push({ storageKey, ts, expired })
    }

    let removedAny = false
    for (const item of entries) {
      if (item.expired) {
        window.sessionStorage.removeItem(item.storageKey)
        removedAny = true
      }
    }

    if (!removedAny && entries.length > 0) {
      const sortedOldest = entries.toSorted((a, b) => a.ts - b.ts)
      const removeCount = Math.max(1, Math.ceil(sortedOldest.length / 2))
      for (let idx = 0; idx < removeCount; idx += 1) {
        window.sessionStorage.removeItem(sortedOldest[idx].storageKey)
      }
    }
  } catch {
    // Ignore les erreurs d'accès au sessionStorage
  }
}

export function readCacheEntry(cacheKey, now = Date.now()) {
  const memItem = memoryCache.get(cacheKey)
  if (memItem) {
    if (isFreshEntry(memItem, now)) {
      return cloneCachedData(memItem.data)
    }
    memoryCache.delete(cacheKey)
  }

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const raw = window.sessionStorage.getItem(CACHE_PREFIX + cacheKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (isFreshEntry(parsed, now)) {
          if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
            const firstKey = memoryCache.keys().next().value
            if (firstKey !== undefined) {
              memoryCache.delete(firstKey)
            }
          }
          memoryCache.set(cacheKey, parsed)
          return cloneCachedData(parsed.data)
        }
        // Nettoyage immédiat des clés expirées ou corrompues
        window.sessionStorage.removeItem(CACHE_PREFIX + cacheKey)
      }
    } catch {
      try {
        window.sessionStorage.removeItem(CACHE_PREFIX + cacheKey)
      } catch {
        // Ignoré
      }
    }
  }
  return null
}

// ─── Résultats enregistrés (localStorage, 7 jours) ───────────────────────────────
// Chaque réponse réussie d'Open Library (recherche, œuvre, auteur) est aussi gardée ici.
// En cas de panne, les pages relisent ces données au lieu d'afficher une page vide.
// Taille bornée : au-delà de SAVED_MAX_ENTRIES, les entrées les plus anciennes sont retirées.
// R-07 : 30 entrées au plus (≈ 9,6 Ko par recherche de 20 ouvrages), car ce stockage partage
// le quota de 5 Mo avec les favoris et les tâches. Seules les premières pages de recherche
// (les seules relues par getSavedSearch) et les œuvres ouvertes (getWorkDetails) sont gardées.
export const SAVED_STORAGE_KEY = 'skillup_ol_saved_v1'
export const SAVED_TTL_MS = 7 * 24 * 60 * 60 * 1000
export const SAVED_MAX_ENTRIES = 30
const SAVED_KEY_PATTERN = /^(search|work|author):/

// Une recherche n'est gardée que pour sa page 1 : les pages suivantes ne servent jamais de secours
function isSavableKey(cacheKey) {
  if (!SAVED_KEY_PATTERN.test(cacheKey)) {
    return false
  }
  return !cacheKey.startsWith('search:') || cacheKey.includes('|p1|')
}

function readSavedStore() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) || '{}')
    return isPlainObject(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

// Une œuvre complète contient des champs inutiles ici (liens, extraits…) : on ne garde que l'affiché
function compactWorkForSaving(work) {
  if (!isPlainObject(work)) {
    return work
  }
  const { key, title, description, subjects, first_publish_date, covers, authors } = work
  return { key, title, description, subjects, first_publish_date, covers, authors }
}

function saveEntry(cacheKey, data, now) {
  if (!isSavableKey(cacheKey) || typeof window === 'undefined') {
    return
  }
  try {
    const store = readSavedStore()
    store[cacheKey] = {
      t: now,
      d: cacheKey.startsWith('work:') ? compactWorkForSaving(data) : data,
    }
    const keys = Object.keys(store)
    if (keys.length > SAVED_MAX_ENTRIES) {
      keys
        .sort((a, b) => (store[a]?.t || 0) - (store[b]?.t || 0))
        .slice(0, keys.length - SAVED_MAX_ENTRIES)
        .forEach((oldKey) => delete store[oldKey])
    }
    window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Stockage plein ou indisponible : l'application continue sans résultats enregistrés
  }
}

export function readSavedEntry(cacheKey, now = Date.now()) {
  const entry = readSavedStore()[cacheKey]
  if (!isPlainObject(entry) || typeof entry.t !== 'number' || now - entry.t > SAVED_TTL_MS) {
    return null
  }
  return cloneCachedData(entry.d)
}

export function writeCacheEntry(cacheKey, data, now = Date.now()) {
  saveEntry(cacheKey, data, now)
  const entry = { timestamp: now, data: cloneCachedData(data) }
  if (memoryCache.size >= MAX_MEMORY_ENTRIES && !memoryCache.has(cacheKey)) {
    const firstKey = memoryCache.keys().next().value
    if (firstKey !== undefined) {
      memoryCache.delete(firstKey)
    }
  }
  memoryCache.set(cacheKey, entry)

  if (typeof window !== 'undefined' && window.sessionStorage) {
    const serialized = JSON.stringify(entry)
    try {
      window.sessionStorage.setItem(CACHE_PREFIX + cacheKey, serialized)
    } catch {
      // Sur QuotaExceededError, on purge les entrées expirées/anciennes puis on retente une fois
      evictExpiredAndOldestSessionEntries(now)
      try {
        window.sessionStorage.setItem(CACHE_PREFIX + cacheKey, serialized)
      } catch {
        // Le cache mémoire reste opérationnel
      }
    }
  }
}

export function clearOpenLibraryCache() {
  memoryCache.clear()
  try {
    window.localStorage.removeItem(SAVED_STORAGE_KEY)
  } catch {
    // stockage indisponible
  }
  outageUntil = 0
  writeStoredOutage(0)
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const keysToDelete = []
      for (let idx = 0; idx < window.sessionStorage.length; idx += 1) {
        const key = window.sessionStorage.key(idx)
        if (key && key.startsWith(CACHE_PREFIX)) {
          keysToDelete.push(key)
        }
      }
      for (const key of keysToDelete) {
        window.sessionStorage.removeItem(key)
      }
    } catch {
      // Ignoré
    }
  }
}

// Allège les documents Open Library avant mise en cache (limite les tableaux subject géants)
function compactSearchDoc(doc) {
  if (!isPlainObject(doc)) {
    return doc
  }
  return {
    key: doc.key,
    title: doc.title,
    author_name: Array.isArray(doc.author_name) ? doc.author_name.slice(0, 4) : undefined,
    subject: Array.isArray(doc.subject) ? doc.subject.slice(0, 15) : undefined,
    first_publish_year: doc.first_publish_year,
    cover_i: doc.cover_i,
  }
}

function buildNotFoundError(code = 'WORK_NOT_FOUND') {
  const err = new Error(code)
  err.response = { status: 404 }
  return err
}

// Tris acceptés par l'API de recherche Open Library (F2 : tri du catalogue)
export const SEARCH_SORTS = new Set(['new', 'old', 'title'])

// Clé de cache d'une recherche (calcule la requête effective pour éviter les doublons "" vs DEFAULT_QUERY)
function buildSearchCacheKey({ query = '', subject = '', limit = 20, page = 1, sort = '' }) {
  const motCle = typeof query === 'string' ? query.trim() : ''
  const domaine = typeof subject === 'string' ? subject.trim() : ''
  const effectiveQuery = motCle || (!domaine ? DEFAULT_QUERY : '')
  return `search:${effectiveQuery.toLowerCase()}|${domaine.toLowerCase()}|${limit}|p${page}|s${SEARCH_SORTS.has(sort) ? sort : ''}`
}

// R-05 : le nombre total de résultats (numFound) ne dépend ni de la page ni de la taille de page.
// Il est gardé à part, dans le cache de session seulement (5 min), sans toucher au cache des docs.
function buildSearchTotalKey({ query = '', subject = '', sort = '' }) {
  return `total:${buildSearchCacheKey({ query, subject, limit: 0, page: 0, sort })}`
}

// Total Open Library d'une recherche déjà chargée, ou null s'il est inconnu (cache expiré, secours)
export function getSearchTotal({ query = '', subject = '', sort = '' } = {}) {
  const total = readCacheEntry(buildSearchTotalKey({ query, subject, sort }))
  return Number.isSafeInteger(total) && total >= 0 ? total : null
}

// « Charger plus » : reste-t-il des pages ? Avec le total connu, on compte les ouvrages déjà demandés ;
// sinon, une page pleine laisse supposer une suite. Open Library limite à 50 pages.
export function hasMoreSearchPages({ page = 1, pageSize = 20, lastPageCount = 0, total = null } = {}) {
  if (lastPageCount <= 0 || page >= 50) {
    return false
  }
  if (Number.isSafeInteger(total)) {
    return page * pageSize < total
  }
  return lastPageCount >= pageSize
}

// Résultats enregistrés d'une recherche déjà faite (première page), ou null
export function getSavedSearch({ query = '', subject = '', limit = 20, sort = '' } = {}) {
  const docs = readSavedEntry(buildSearchCacheKey({ query, subject, limit, page: 1, sort }))
  return Array.isArray(docs) && docs.length > 0 ? docs : null
}

// Œuvre enregistrée lors d'une visite précédente, ou null
export function getSavedWork(id) {
  const cleanId = normalizeWorkId(id)
  const work = cleanId ? readSavedEntry(`work:${encodeURIComponent(cleanId)}`) : null
  return isPlainObject(work) ? work : null
}

// Nom d'auteur enregistré pour une clé /authors/OL…A, ou null
export function getSavedAuthorName(authorKey) {
  const cleanKey = String(authorKey || '')
    .replace(/^\/+authors\//i, '')
    .replace(/\.json$/i, '')
    .trim()
  const name = cleanKey ? readSavedEntry(`author:${encodeURIComponent(cleanKey)}`) : null
  return typeof name === 'string' && name.trim() ? name.trim() : null
}

// Recherche de ressources (règles du tableau 8.1.3).
// - query : mot-clé saisi (peut être vide)
// - subject : valeur du domaine choisi (peut être vide)
// - limit : nombre maximal de résultats (20 par défaut, borné [1..100])
// - page : numéro de page (1 par défaut) pour le bouton « Charger plus »
// - sort : tri Open Library facultatif ('new', 'old' ou 'title'), sinon pertinence
// - signal : permet d'annuler la requête (AbortController)
// - bypassCache : force un appel réseau frais en ignorant le cache de session
export async function searchResources({
  query,
  subject,
  limit = 20,
  page = 1,
  sort = '',
  signal,
  bypassCache = false,
  timeoutMs,
} = {}) {
  if (signal?.aborted) {
    throw new axios.CanceledError('CANCELED')
  }

  const motCle = typeof query === 'string' ? query.trim() : ''
  const domaine = typeof subject === 'string' ? subject.trim() : ''
  const rawLimit = typeof limit === 'boolean' ? NaN : Number(limit)
  const intLimit = Number.isFinite(rawLimit) ? Math.trunc(rawLimit) : 20
  const safeLimit = intLimit > 0 ? Math.min(100, intLimit) : 20
  const rawPage = Number(page)
  const safePage = Number.isSafeInteger(rawPage) && rawPage > 1 ? Math.min(rawPage, 50) : 1
  const safeSort = SEARCH_SORTS.has(sort) ? sort : ''
  const safeTimeout =
    typeof timeoutMs === 'number' && Number.isFinite(timeoutMs) && timeoutMs > 0
      ? Math.min(10000, Math.max(1000, Math.trunc(timeoutMs)))
      : undefined

  const effectiveQuery = motCle || (!domaine ? DEFAULT_QUERY : '')
  const cacheKey = buildSearchCacheKey({
    query: motCle,
    subject: domaine,
    limit: safeLimit,
    page: safePage,
    sort: safeSort,
  })

  if (!bypassCache) {
    const cachedDocs = readCacheEntry(cacheKey)
    if (Array.isArray(cachedDocs)) {
      if (signal?.aborted) {
        throw new axios.CanceledError('CANCELED')
      }
      return cachedDocs
    }
  }

  const params = {
    limit: safeLimit,
    fields: 'key,title,author_name,subject,first_publish_year,cover_i',
  }

  if (effectiveQuery) {
    params.q = effectiveQuery
  }
  if (domaine) {
    params.subject = domaine
  }
  if (safePage > 1) {
    params.page = safePage
  }
  if (safeSort) {
    params.sort = safeSort
  }

  return runDeduplicatedRequest(cacheKey, signal, bypassCache, async (reqSignal) => {
    const response = await getWithTransientRetry(
      '/search.json',
      safeTimeout ? { params, timeout: safeTimeout } : { params },
      reqSignal,
    )
    if (!isPlainObject(response.data) || !Array.isArray(response.data.docs)) {
      const invalidErr = new Error('INVALID_OPEN_LIBRARY_RESPONSE')
      invalidErr.errorType = 'server'
      throw invalidErr
    }

    const docs = response.data.docs.map(compactSearchDoc)
    // On ne met jamais en cache un tableau vide pour éviter de figer une panne transitoire 5 min
    if (docs.length > 0) {
      writeCacheEntry(cacheKey, docs)
      const numFound = Number(response.data.numFound)
      if (Number.isSafeInteger(numFound) && numFound >= 0) {
        writeCacheEntry(buildSearchTotalKey({ query: motCle, subject: domaine, sort: safeSort }), numFound)
      }
    }
    return docs
  })
}

// Récupère les détails complets d'une œuvre par son identifiant (8.1.6)
export async function getWorkDetails(id, signal, options = {}) {
  const { bypassCache = false, redirectDepth = 0 } = options || {}

  if (signal?.aborted) {
    throw new axios.CanceledError('CANCELED')
  }

  const cleanId = normalizeWorkId(id)
  if (!cleanId) {
    throw buildNotFoundError('WORK_NOT_FOUND')
  }

  const encodedId = encodeURIComponent(cleanId)
  const cacheKey = `work:${encodedId}`

  if (!bypassCache) {
    const cachedWork = readCacheEntry(cacheKey)
    if (isPlainObject(cachedWork)) {
      if (signal?.aborted) {
        throw new axios.CanceledError('CANCELED')
      }
      return cachedWork
    }
  }

  return runDeduplicatedRequest(cacheKey, signal, bypassCache, async (reqSignal) => {
    const response = await getWithTransientRetry(`/works/${encodedId}.json`, {}, reqSignal)
    const data = response.data

    if (!isPlainObject(data)) {
      const invalidErr = new Error('INVALID_WORK_PAYLOAD')
      invalidErr.errorType = 'server'
      throw invalidErr
    }

    // Gestion explicite des objets spéciaux Open Library renvoyés en HTTP 200
    if (data.error || data.type?.key === '/type/delete') {
      throw buildNotFoundError('WORK_NOT_FOUND')
    }
    if (data.type?.key === '/type/redirect') {
      if (redirectDepth < 1 && typeof data.location === 'string' && data.location.trim()) {
        const redirectedWork = await getWorkDetails(data.location, reqSignal, {
          bypassCache,
          redirectDepth: redirectDepth + 1,
        })
        writeCacheEntry(cacheKey, redirectedWork)
        return redirectedWork
      }
      throw buildNotFoundError('WORK_REDIRECT_FAILED')
    }

    const validTitle =
      typeof data.title === 'string'
        ? data.title.trim()
        : typeof data.title === 'number' && Number.isFinite(data.title)
          ? String(data.title)
          : ''
    if (!validTitle) {
      throw buildNotFoundError('WORK_EMPTY_TITLE')
    }

    const normalizedWork =
      typeof data.title === 'number' ? { ...data, title: validTitle } : data
    writeCacheEntry(cacheKey, normalizedWork)
    return normalizedWork
  })
}

// Récupère le nom d'un auteur à partir de sa clé Open Library (ex: /authors/OL23919A)
export async function getAuthorName(authorKey, signal, options = {}) {
  const { bypassCache = false } = options || {}

  if (signal?.aborted) {
    throw new axios.CanceledError('CANCELED')
  }
  if (!authorKey || typeof authorKey !== 'string') {
    return 'Auteur inconnu'
  }
  const cleanKey = authorKey
    .replace(/^\/+authors\//i, '')
    .replace(/\.json$/i, '')
    .replace(/^\/+/, '')
    .trim()
  if (!cleanKey || cleanKey.includes('/')) {
    return 'Auteur inconnu'
  }

  const encodedKey = encodeURIComponent(cleanKey)
  const cacheKey = `author:${encodedKey}`

  if (!bypassCache) {
    const cachedName = readCacheEntry(cacheKey)
    if (typeof cachedName === 'string' && cachedName.trim()) {
      if (signal?.aborted) {
        throw new axios.CanceledError('CANCELED')
      }
      return cachedName
    }
  }

  return runDeduplicatedRequest(cacheKey, signal, bypassCache, async (reqSignal) => {
    const response = await getWithTransientRetry(`/authors/${encodedKey}.json`, {}, reqSignal)
    const rawName =
      (typeof response.data?.name === 'string' && response.data.name.trim()) ||
      (typeof response.data?.personal_name === 'string' && response.data.personal_name.trim()) ||
      ''

    // Ne met en cache que si un vrai nom d'auteur non vide est retourné
    if (rawName) {
      writeCacheEntry(cacheKey, rawName)
      return rawName
    }
    return 'Auteur inconnu'
  })
}

// Nettoie sommairement un descripteur LCSH brut (retire parenthèses et --) pour la recherche
function sanitizeRawSubjectQuery(rawSubject) {
  if (typeof rawSubject !== 'string') {
    return ''
  }
  return rawSubject
    .replace(/\([^()]*\)/g, ' ')
    .replace(/--|\//g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Recherche multi-paliers pour la vue dédiée d'un sujet associé :
// 1. requête nettoyée/curée (query)
// 2. si 0 document retourné, repli sur un mot-clé élargi (fallbackQuery / premier terme significatif)
// Propage toute erreur réseau/timeout réelle afin que l'UI affiche ErrorMessage.
export async function getSubjectResources({
  rawSubject = '',
  query = '',
  fallbackQuery = '',
  limit = 8,
  signal,
  bypassCache = false,
} = {}) {
  if (signal?.aborted) {
    throw new axios.CanceledError('CANCELED')
  }

  const startedAt = Date.now()
  const cleanedRaw = sanitizeRawSubjectQuery(rawSubject)
  const primaryQuery =
    (typeof query === 'string' && query.trim()) || cleanedRaw || DEFAULT_QUERY
  const secondaryQuery = typeof fallbackQuery === 'string' ? fallbackQuery.trim() : ''

  const primaryDocs = await searchResources({
    query: primaryQuery,
    limit,
    signal,
    bypassCache,
    timeoutMs: 8500,
  })
  if (primaryDocs.length > 0) {
    return primaryDocs
  }

  const remainingAfterPrimary = SUBJECT_TOTAL_BUDGET_MS - (Date.now() - startedAt)
  if (remainingAfterPrimary < 1500) {
    return []
  }

  if (secondaryQuery && secondaryQuery.toLowerCase() !== primaryQuery.toLowerCase()) {
    const secondaryDocs = await searchResources({
      query: secondaryQuery,
      limit,
      signal,
      bypassCache,
      timeoutMs: Math.min(5500, remainingAfterPrimary),
    })
    if (secondaryDocs.length > 0) {
      return secondaryDocs
    }
  }

  const remainingAfterSecondary = SUBJECT_TOTAL_BUDGET_MS - (Date.now() - startedAt)
  if (remainingAfterSecondary < 1500) {
    return []
  }

  const firstKeyword = cleanedRaw
    .split(/[^a-z0-9àâéèêëîïôùûç]+/i)
    .find((word) => word.length >= 3)
  if (
    firstKeyword &&
    firstKeyword.toLowerCase() !== primaryQuery.toLowerCase() &&
    firstKeyword.toLowerCase() !== secondaryQuery.toLowerCase()
  ) {
    return searchResources({
      query: firstKeyword,
      limit,
      signal,
      bypassCache,
      timeoutMs: Math.min(4500, remainingAfterSecondary),
    })
  }

  return []
}
