// Tests de la mémoire de panne d'Open Library
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearOpenLibraryCache, isOpenLibraryLikelyDown } from './openLibraryService.js'

afterEach(() => {
  clearOpenLibraryCache()
  vi.unstubAllGlobals()
  // Chaque test repart sans panne simulée ni paramètre ?panne= dans l'adresse
  window.sessionStorage.clear()
  window.history.pushState({}, '', '/')
})

describe('isOpenLibraryLikelyDown', () => {
  it('faux par défaut', () => {
    expect(isOpenLibraryLikelyDown()).toBe(false)
  })

  it('vrai si une panne récente est enregistrée, faux une fois expirée', () => {
    const now = Date.now()
    window.sessionStorage.setItem('skillup_ol_outage_until', String(now + 60000))
    expect(isOpenLibraryLikelyDown(now)).toBe(true)
    expect(isOpenLibraryLikelyDown(now + 61000)).toBe(false)
  })

  it('vrai si le navigateur est hors ligne', () => {
    vi.stubGlobal('navigator', { onLine: false })
    expect(isOpenLibraryLikelyDown()).toBe(true)
  })

  it('clearOpenLibraryCache oublie la panne', () => {
    window.sessionStorage.setItem('skillup_ol_outage_until', String(Date.now() + 60000))
    clearOpenLibraryCache()
    expect(isOpenLibraryLikelyDown()).toBe(false)
  })
})

describe('résultats enregistrés (7 jours)', () => {
  it('garde une recherche réussie et la relit', async () => {
    const { writeCacheEntry, getSavedSearch } = await import('./openLibraryService.js')
    const docs = [{ key: '/works/OL1W', title: 'Livre' }]
    writeCacheEntry('search:react||20|p1|s', docs)
    expect(getSavedSearch({ query: 'React', limit: 20 })).toEqual(docs)
    expect(getSavedSearch({ query: 'vue', limit: 20 })).toBeNull()
  })

  it('oublie les entrées de plus de 7 jours', async () => {
    const { writeCacheEntry, readSavedEntry, SAVED_TTL_MS } = await import('./openLibraryService.js')
    const now = Date.now()
    writeCacheEntry('work:OL1W', { title: 'Livre' }, now)
    expect(readSavedEntry('work:OL1W', now + SAVED_TTL_MS - 1000)).toBeTruthy()
    expect(readSavedEntry('work:OL1W', now + SAVED_TTL_MS + 1000)).toBeNull()
  })

  it("garde seulement les champs utiles d'une œuvre, et le nom des auteurs", async () => {
    const { writeCacheEntry, getSavedWork, getSavedAuthorName } = await import(
      './openLibraryService.js'
    )
    writeCacheEntry('work:OL1W', { key: '/works/OL1W', title: 'Livre', links: ['x'], excerpts: ['y'] })
    writeCacheEntry('author:OL9A', 'Ada Lovelace')
    expect(getSavedWork('OL1W')).toEqual({ key: '/works/OL1W', title: 'Livre' })
    expect(getSavedAuthorName('/authors/OL9A')).toBe('Ada Lovelace')
  })

  it("n'enregistre pas les autres clés de cache", async () => {
    const { writeCacheEntry, readSavedEntry } = await import('./openLibraryService.js')
    writeCacheEntry('autre:cle', 'valeur')
    expect(readSavedEntry('autre:cle')).toBeNull()
  })
})

describe('panne simulée (?panne=1, développement uniquement)', () => {
  it("s'active avec ?panne=1 et s'arrête avec ?panne=0", async () => {
    const { isOutageSimulated } = await import('./openLibraryService.js')
    window.history.pushState({}, '', '/ressources?panne=1')
    expect(isOutageSimulated()).toBe(true)
    // R-09 : la lecture n'écrit rien ; le choix est gardé hors rendu (ici par isOpenLibraryLikelyDown)
    expect(window.sessionStorage.getItem('skillup_simulate_outage')).toBeNull()
    expect(isOpenLibraryLikelyDown()).toBe(true)
    window.history.pushState({}, '', '/ressources')
    expect(isOutageSimulated()).toBe(true)
    window.history.pushState({}, '', '/ressources?panne=0')
    expect(isOutageSimulated()).toBe(false)
    expect(isOpenLibraryLikelyDown()).toBe(false)
    window.history.pushState({}, '', '/')
    expect(isOutageSimulated()).toBe(false)
  })

  it('fait échouer les requêtes sans appeler Open Library', async () => {
    const { searchResources } = await import('./openLibraryService.js')
    window.history.pushState({}, '', '/?panne=1')
    await expect(searchResources({ query: 'react', bypassCache: true })).rejects.toThrow(
      'SIMULATED_OUTAGE',
    )
    window.history.pushState({}, '', '/?panne=0')
    window.history.pushState({}, '', '/')
  })
})

// R-01 : une requête refusée (4xx) n'est pas une panne d'Open Library
describe('classification des erreurs Open Library', () => {
  it('classe les statuts HTTP et les délais', async () => {
    const { classifyOpenLibraryError } = await import('./openLibraryService.js')
    expect(classifyOpenLibraryError({ response: { status: 400 } })).toBe('client')
    expect(classifyOpenLibraryError({ response: { status: 404 } })).toBe('client')
    expect(classifyOpenLibraryError({ response: { status: 429 } })).toBe('rate_limit')
    expect(classifyOpenLibraryError({ response: { status: 503 } })).toBe('server')
    expect(classifyOpenLibraryError({ code: 'ECONNABORTED', message: 'timeout of 10000ms exceeded' })).toBe('timeout')
    expect(classifyOpenLibraryError({ message: 'Network Error' })).toBe('network')
  })

  it('donne un titre adapté à chaque cas', async () => {
    const { getOpenLibraryErrorTitle } = await import('./openLibraryService.js')
    expect(getOpenLibraryErrorTitle({ response: { status: 400 } })).toBe('Recherche impossible')
    expect(getOpenLibraryErrorTitle({ response: { status: 429 } })).toBe('Trop de requêtes')
    expect(getOpenLibraryErrorTitle({ code: 'ECONNABORTED' })).toBe('Open Library met trop de temps')
    expect(getOpenLibraryErrorTitle({ message: 'Network Error' })).toBe('Open Library ne répond pas')
    expect(getOpenLibraryErrorTitle({ response: { status: 500 } })).toBe('Open Library ne répond pas')
  })

  it('après une erreur 400, la mémoire de panne reste inactive', async () => {
    const axios = (await import('axios')).default
    const { searchResources } = await import('./openLibraryService.js')
    const refused = Object.assign(new Error('Request failed with status code 400'), {
      response: { status: 400 },
    })
    const spy = vi.spyOn(axios.Axios.prototype, 'request').mockRejectedValue(refused)
    await expect(searchResources({ query: 'requete refusee r01' })).rejects.toBe(refused)
    expect(isOpenLibraryLikelyDown()).toBe(false)
    spy.mockRestore()
  })

  it('après une coupure réseau, la mémoire de panne est active', async () => {
    const axios = (await import('axios')).default
    const { searchResources } = await import('./openLibraryService.js')
    const spy = vi
      .spyOn(axios.Axios.prototype, 'request')
      .mockRejectedValue(new Error('Network Error'))
    await expect(searchResources({ query: 'coupure reseau r01' })).rejects.toThrow('Network Error')
    expect(isOpenLibraryLikelyDown()).toBe(true)
    spy.mockRestore()
  })
})

// R-05 : vrai total Open Library et bouton « Charger plus »
describe('total des résultats et pages suivantes', () => {
  it('garde numFound à côté des résultats et le relit sans nouvelle requête', async () => {
    const axios = (await import('axios')).default
    const { searchResources, getSearchTotal } = await import('./openLibraryService.js')
    const docs = Array.from({ length: 20 }, (_, idx) => ({ key: `/works/OL${idx + 1}W`, title: `Livre ${idx}` }))
    const spy = vi
      .spyOn(axios.Axios.prototype, 'request')
      .mockResolvedValue({ data: { numFound: 1234, docs } })
    await searchResources({ query: 'total r05', limit: 20 })
    // Le total ne dépend pas de la page : la page 2 de la même recherche le retrouve
    expect(getSearchTotal({ query: 'total r05' })).toBe(1234)
    expect(getSearchTotal({ query: 'autre recherche' })).toBeNull()
    spy.mockRestore()
  })

  it('le total ne part pas dans les résultats enregistrés 7 jours', async () => {
    const axios = (await import('axios')).default
    const { searchResources, SAVED_STORAGE_KEY } = await import('./openLibraryService.js')
    const spy = vi
      .spyOn(axios.Axios.prototype, 'request')
      .mockResolvedValue({ data: { numFound: 3, docs: [{ key: '/works/OL9W', title: 'Seul' }] } })
    await searchResources({ query: 'stockage r05' })
    const saved = JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) || '{}')
    expect(Object.keys(saved).some((key) => key.startsWith('total:'))).toBe(false)
    spy.mockRestore()
  })

  it('hasMoreSearchPages suit le total quand il est connu', async () => {
    const { hasMoreSearchPages } = await import('./openLibraryService.js')
    // 25 résultats : la page 1 (20) en laisse 5, la page 2 termine
    expect(hasMoreSearchPages({ page: 1, pageSize: 20, lastPageCount: 20, total: 25 })).toBe(true)
    expect(hasMoreSearchPages({ page: 2, pageSize: 20, lastPageCount: 5, total: 25 })).toBe(false)
    // Exactement 20 résultats : une page pleine, mais rien après
    expect(hasMoreSearchPages({ page: 1, pageSize: 20, lastPageCount: 20, total: 20 })).toBe(false)
    // Total inconnu : une page pleine laisse supposer une suite
    expect(hasMoreSearchPages({ page: 1, pageSize: 20, lastPageCount: 20, total: null })).toBe(true)
    expect(hasMoreSearchPages({ page: 1, pageSize: 20, lastPageCount: 12, total: null })).toBe(false)
    // Page vide ou limite de 50 pages d'Open Library
    expect(hasMoreSearchPages({ page: 3, pageSize: 20, lastPageCount: 0, total: 999 })).toBe(false)
    expect(hasMoreSearchPages({ page: 50, pageSize: 20, lastPageCount: 20, total: 99999 })).toBe(false)
  })
})

// R-07 : résultats enregistrés plus légers (30 entrées, page 1 seulement)
describe('taille des résultats enregistrés', () => {
  it('ne garde pas les pages 2 et suivantes', async () => {
    const { writeCacheEntry, SAVED_STORAGE_KEY } = await import('./openLibraryService.js')
    writeCacheEntry('search:react||20|p1|s', [{ key: '/works/OL1W' }])
    writeCacheEntry('search:react||20|p2|s', [{ key: '/works/OL2W' }])
    const saved = JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY))
    expect(Object.keys(saved)).toEqual(['search:react||20|p1|s'])
  })

  it('garde au plus SAVED_MAX_ENTRIES entrées, les plus récentes', async () => {
    const { writeCacheEntry, SAVED_STORAGE_KEY, SAVED_MAX_ENTRIES } = await import(
      './openLibraryService.js'
    )
    expect(SAVED_MAX_ENTRIES).toBe(30)
    for (let idx = 0; idx < 35; idx += 1) {
      writeCacheEntry(`work:OL${idx}W`, { key: `/works/OL${idx}W`, title: `Livre ${idx}` }, 1000 + idx)
    }
    const keys = Object.keys(JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY)))
    expect(keys).toHaveLength(30)
    expect(keys).not.toContain('work:OL0W')
    expect(keys).toContain('work:OL34W')
  })
})
