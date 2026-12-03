// Tests du hook useLocalStorage : lecture, données corrompues, écriture et saturation du stockage
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import useLocalStorage, { parseStoredValue } from './useLocalStorage.js'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('parseStoredValue', () => {
  it('renvoie la valeur initiale si rien n’est enregistré', () => {
    expect(parseStoredValue(null, ['défaut'])).toEqual(['défaut'])
  })

  it('renvoie la valeur initiale si le JSON est invalide', () => {
    expect(parseStoredValue('{pas du json', [])).toEqual([])
  })

  it('refuse un objet là où un tableau est attendu', () => {
    expect(parseStoredValue('{"a":1}', [])).toEqual([])
  })

  it('applique la fonction de validation fournie', () => {
    const onlyNumbers = (value) => value.filter((x) => typeof x === 'number')
    expect(parseStoredValue('[1,"a",2]', [], onlyNumbers)).toEqual([1, 2])
  })
})

describe('useLocalStorage', () => {
  it('lit la valeur déjà enregistrée', () => {
    localStorage.setItem('test_cle', JSON.stringify('bonjour'))
    const { result } = renderHook(() => useLocalStorage('test_cle', 'défaut'))
    expect(result.current[0]).toBe('bonjour')
  })

  it('enregistre la nouvelle valeur dans le localStorage', () => {
    const { result } = renderHook(() => useLocalStorage('test_cle', 0))
    act(() => result.current[1](5))
    expect(result.current[0]).toBe(5)
    expect(localStorage.getItem('test_cle')).toBe('5')
  })

  it('prévient l’application si le stockage est saturé', () => {
    const listener = vi.fn()
    window.addEventListener('skillup:storage-quota-error', listener)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Plein', 'QuotaExceededError')
    })
    const { result } = renderHook(() => useLocalStorage('test_cle', 0))
    act(() => result.current[1](1))
    window.removeEventListener('skillup:storage-quota-error', listener)
    expect(listener).toHaveBeenCalled()
  })
})
