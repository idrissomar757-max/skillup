// Tests de la page Ressources quand Open Library est lent, en panne ou disponible
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/openLibraryService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  searchResources: vi.fn(),
  getSearchTotal: vi.fn(() => null),
  getSavedSearch: vi.fn(() => null),
  isOpenLibraryLikelyDown: vi.fn(() => false),
  getOpenLibraryErrorMessage: vi.fn(() => 'La requête vers Open Library a expiré.'),
}))

import {
  getSavedSearch,
  getSearchTotal,
  isOpenLibraryLikelyDown,
  searchResources,
} from '../services/openLibraryService.js'
import Resources from './Resources.jsx'

function renderPage(url = '/ressources') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Resources isFavorite={() => false} onToggleFavorite={() => {}} />
    </MemoryRouter>,
  )
}

// Promesse contrôlée par le test pour simuler une requête qui n'a pas encore répondu
function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const OL_DOC = {
  key: '/works/OL1W',
  title: 'Livre venant d’Open Library',
  author_name: ['Auteur'],
  first_publish_year: 2020,
}

beforeEach(() => {
  vi.useFakeTimers()
  isOpenLibraryLikelyDown.mockReturnValue(false)
  getSavedSearch.mockReturnValue(null)
  getSearchTotal.mockReturnValue(null)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('Ressources — résilience', () => {
  it('panne connue : affiche le catalogue de secours tout de suite', async () => {
    isOpenLibraryLikelyDown.mockReturnValue(true)
    searchResources.mockReturnValue(deferred().promise)
    renderPage('/ressources?subject=databases')
    await act(async () => {})
    expect(screen.getByText('Open Library ne répond pas')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'SQL Antipatterns' })).toBeTruthy()
  })

  // R-04 : à 4 s le spinner prévient seulement ; le secours n'arrive qu'à 8 s, pour ne pas faire sauter la page
  it('Open Library lent : message à 4 s, catalogue de secours à 8 s, puis remplacé par les vrais résultats', async () => {
    const request = deferred()
    searchResources.mockReturnValue(request.promise)
    renderPage()
    await act(async () => {})
    expect(screen.queryByRole('heading', { name: 'Clean Code' })).toBeNull()

    await act(async () => vi.advanceTimersByTime(4000))
    expect(screen.getByText('Open Library met du temps à répondre…')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Clean Code' })).toBeNull()

    await act(async () => vi.advanceTimersByTime(4000))
    expect(screen.getByText('Open Library met du temps à répondre')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Clean Code' })).toBeTruthy()

    await act(async () => request.resolve([OL_DOC]))
    expect(screen.getByRole('heading', { name: 'Livre venant d’Open Library' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Clean Code' })).toBeNull()
    expect(screen.queryByText('Open Library met du temps à répondre')).toBeNull()
  })

  it('échec : garde le catalogue de secours avec le message de panne', async () => {
    searchResources.mockRejectedValue(new Error('timeout'))
    renderPage('/ressources?q=knuth')
    await act(async () => {})
    expect(screen.getByText('Open Library ne répond pas')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Concrete Mathematics' })).toBeTruthy()
  })

  it('échec sans ouvrage de secours correspondant : message d’erreur classique', async () => {
    searchResources.mockRejectedValue(new Error('timeout'))
    renderPage('/ressources?q=zzz-introuvable')
    await act(async () => {})
    expect(screen.getByText('La requête vers Open Library a expiré.')).toBeTruthy()
  })

  it('recherche refusée (400) : propose de réinitialiser la recherche au lieu de réessayer', async () => {
    searchResources.mockRejectedValue({ response: { status: 400 } })
    renderPage('/ressources?q=zzz-introuvable')
    await act(async () => {})
    expect(screen.getByText('Recherche impossible')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Réinitialiser la recherche' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull()
  })

  it('préfère les résultats enregistrés lors d’une visite précédente au catalogue intégré', async () => {
    isOpenLibraryLikelyDown.mockReturnValue(true)
    getSavedSearch.mockReturnValue([OL_DOC])
    searchResources.mockReturnValue(deferred().promise)
    renderPage()
    await act(async () => {})
    expect(screen.getByRole('heading', { name: 'Livre venant d’Open Library' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Clean Code' })).toBeNull()
    expect(screen.getByText(/résultats enregistrés lors d’une visite précédente/)).toBeTruthy()
  })

  it('revérifie Open Library toutes les 60 s pendant une panne, puis affiche les vrais résultats', async () => {
    searchResources.mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce([OL_DOC])
    renderPage()
    await act(async () => {})
    expect(screen.getByText('Open Library ne répond pas')).toBeTruthy()
    expect(searchResources).toHaveBeenCalledTimes(1)

    await act(async () => vi.advanceTimersByTime(60000))
    expect(searchResources).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('heading', { name: 'Livre venant d’Open Library' })).toBeTruthy()
    expect(screen.queryByText('Open Library ne répond pas')).toBeNull()
  })
})

// R-05 : compteur « 20 sur 1 234 résultats » et bouton « Charger plus » fiable
describe('Ressources — total et Charger plus', () => {
  const PAGE_DOCS = Array.from({ length: 20 }, (_, idx) => ({
    key: `/works/OL${idx + 100}W`,
    title: `Ouvrage ${idx + 1}`,
  }))

  it('affiche le vrai total et propose la suite', async () => {
    searchResources.mockResolvedValue(PAGE_DOCS)
    getSearchTotal.mockReturnValue(1234)
    renderPage('/ressources?q=react')
    await act(async () => {})
    expect(screen.getAllByText(/sur 1\s?234 résultats pour « react »/).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Charger plus' })).toBeTruthy()
  })

  it('page pleine mais total atteint : pas de « Charger plus » ni de « sur »', async () => {
    searchResources.mockResolvedValue(PAGE_DOCS)
    getSearchTotal.mockReturnValue(20)
    renderPage('/ressources?q=react')
    await act(async () => {})
    expect(screen.getAllByText(/résultats pour « react »/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/sur 20/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Charger plus' })).toBeNull()
  })

  it('catalogue de secours : compteur sans « sur »', async () => {
    searchResources.mockRejectedValue(new Error('timeout'))
    getSearchTotal.mockReturnValue(5000)
    renderPage('/ressources?q=knuth')
    await act(async () => {})
    expect(screen.getByText('Open Library ne répond pas')).toBeTruthy()
    expect(screen.queryByText(/ sur /)).toBeNull()
  })
})
