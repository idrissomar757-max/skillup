// Tests du catalogue de secours utilisé quand Open Library ne répond pas
import { describe, expect, it } from 'vitest'
import { OFFLINE_CATALOG_SIZE, searchOfflineCatalog } from './offlineCatalog.js'
import { normalizeResource } from '../utils/helpers.js'
import { DOMAINS } from '../utils/constants.js'

describe('searchOfflineCatalog', () => {
  it('renvoie tout le catalogue sans filtre', () => {
    expect(searchOfflineCatalog()).toHaveLength(OFFLINE_CATALOG_SIZE)
  })

  it('filtre par domaine', () => {
    const titles = searchOfflineCatalog({ subject: 'databases' }).map((doc) => doc.title)
    expect(titles).toContain('SQL Antipatterns')
    expect(titles).not.toContain('Clean Code')
  })

  it('cherche dans le titre, les auteurs et les mots-clés, sans tenir compte des accents', () => {
    expect(searchOfflineCatalog({ query: 'knuth' }).length).toBeGreaterThanOrEqual(2)
    expect(searchOfflineCatalog({ query: 'reseaux' })[0].title).toBe('Computer Networks')
    expect(searchOfflineCatalog({ query: 'zzz-introuvable' })).toEqual([])
  })

  it('trie par date de publication', () => {
    const years = searchOfflineCatalog({ sort: 'old' }).map((doc) => doc.first_publish_year)
    expect(years).toEqual([...years].sort((a, b) => a - b))
  })

  it('chaque domaine a au moins un ouvrage', () => {
    DOMAINS.filter((domain) => domain.value).forEach((domain) => {
      expect(searchOfflineCatalog({ subject: domain.value }).length).toBeGreaterThan(0)
    })
  })

  it('donne des ressources valides après normalisation, sans doublon', () => {
    const ids = searchOfflineCatalog().map((doc) => normalizeResource(doc, '').id)
    expect(ids.every((id) => /^OL\d+W$/.test(id))).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('renvoie des copies', () => {
    searchOfflineCatalog()[0].author_name.push('Modifié')
    expect(searchOfflineCatalog()[0].author_name).not.toContain('Modifié')
  })
})

describe('getOfflineDoc', () => {
  it('retrouve un ouvrage par identifiant, sinon null', async () => {
    const { getOfflineDoc } = await import('./offlineCatalog.js')
    expect(getOfflineDoc('OL4617640W').title).toBe('The C Programming Language')
    expect(getOfflineDoc('ol4617640w').title).toBe('The C Programming Language')
    expect(getOfflineDoc('OL1W')).toBeNull()
  })
})
