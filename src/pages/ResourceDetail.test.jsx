// Tests de la fiche détaillée quand Open Library ne répond pas
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../services/openLibraryService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getWorkDetails: vi.fn(),
  getAuthorName: vi.fn(),
  getSavedWork: vi.fn(() => null),
  getSavedAuthorName: vi.fn(() => null),
  isOpenLibraryLikelyDown: vi.fn(() => false),
}))

import { getSavedWork, getWorkDetails } from '../services/openLibraryService.js'
import ResourceDetail from './ResourceDetail.jsx'

function renderDetail(id) {
  return render(
    <MemoryRouter initialEntries={[`/ressources/${id}`]}>
      <Routes>
        <Route
          path="/ressources/:id"
          element={<ResourceDetail isFavorite={() => false} onToggleFavorite={() => {}} />}
        />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  getSavedWork.mockReturnValue(null)
})

const networkError = Object.assign(new Error('Network Error'), { errorType: 'network' })

describe('ResourceDetail — panne', () => {
  it('affiche le livre du catalogue de secours, avec sa description', async () => {
    getWorkDetails.mockRejectedValue(networkError)
    renderDetail('OL4617640W')
    await act(async () => {})
    expect(screen.getByRole('heading', { level: 1, name: 'The C Programming Language' })).toBeTruthy()
    expect(screen.getByText('Open Library ne répond pas')).toBeTruthy()
    expect(screen.getByText(/La référence du langage C/)).toBeTruthy()
  })

  it('préfère la fiche enregistrée lors d’une visite précédente', async () => {
    getSavedWork.mockReturnValue({
      key: '/works/OL4617640W',
      title: 'The C Programming Language',
      description: 'Description enregistrée.',
    })
    getWorkDetails.mockRejectedValue(networkError)
    renderDetail('OL4617640W')
    await act(async () => {})
    expect(screen.getByText('Description enregistrée.')).toBeTruthy()
  })

  it('livre inconnu : message « Erreur de chargement », pas « introuvable »', async () => {
    getWorkDetails.mockRejectedValue(networkError)
    renderDetail('OL1W')
    await act(async () => {})
    expect(screen.getByText('Erreur de chargement')).toBeTruthy()
    expect(screen.queryByText('Ressource introuvable')).toBeNull()
  })
})
