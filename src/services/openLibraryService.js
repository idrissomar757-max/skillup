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
  if (context === 'subject') {
    return 'Impossible de charger les ouvrages associés pour ce sujet.'
  }
  if (context === 'detail') {
    return 'Impossible de charger les détails de cette ressource.'
  }
  return 'Impossible de charger les ressources. Vérifiez votre connexion.'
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
      entries[entries.length] = { storageKey, ts, expired }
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

export function writeCacheEntry(cacheKey, data, now = Date.now()) {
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
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const keysToDelete = []
      for (let idx = 0; idx < window.sessionStorage.length; idx += 1) {
        const key = window.sessionStorage.key(idx)
        if (key && key.startsWith(CACHE_PREFIX)) {
          keysToDelete[keysToDelete.length] = key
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

  // Calcule la requête effective avant la clé de cache pour éviter les doublons "" vs DEFAULT_QUERY
  const effectiveQuery = motCle || (!domaine ? DEFAULT_QUERY : '')
  const cacheKey = `search:${effectiveQuery.toLowerCase()}|${domaine.toLowerCase()}|${safeLimit}|p${safePage}|s${safeSort}`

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
