// Tests des fonctions de validation des données enregistrées (favoris et tâches)
import { describe, expect, it } from 'vitest'
import {
  normalizeWorkId,
  sanitizeFavoris,
  sanitizeResourceSubjects,
  sanitizeSubjectProgress,
  sanitizeTaches,
} from './helpers.js'
import { TASK_STATUS } from './constants.js'

describe('normalizeWorkId', () => {
  it('retire le préfixe /works/ et le suffixe .json', () => {
    expect(normalizeWorkId('/works/OL123W.json')).toBe('OL123W')
  })

  it('met en majuscules un identifiant Open Library', () => {
    expect(normalizeWorkId('ol45w')).toBe('OL45W')
  })

  it('refuse les valeurs vides, invalides ou dangereuses', () => {
    expect(normalizeWorkId('')).toBe('')
    expect(normalizeWorkId(null)).toBe('')
    expect(normalizeWorkId({})).toBe('')
    expect(normalizeWorkId('OL1W/../x')).toBe('')
    expect(normalizeWorkId('a b')).toBe('')
  })
})

describe('sanitizeFavoris', () => {
  it('renvoie une liste vide si la donnée n’est pas un tableau', () => {
    expect(sanitizeFavoris(null)).toEqual([])
    expect(sanitizeFavoris('texte')).toEqual([])
  })

  it('ignore les éléments invalides et les doublons (sans tenir compte de la casse)', () => {
    const result = sanitizeFavoris([
      { id: 'OL1W', title: 'React' },
      { id: 'ol1w', title: 'Doublon' },
      null,
      42,
      { title: 'Sans identifiant' },
    ])
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('OL1W')
  })

  it('complète les champs manquants avec des valeurs par défaut', () => {
    const [favori] = sanitizeFavoris([{ id: 'OL2W' }])
    expect(favori).toMatchObject({
      title: 'Sans titre',
      author: 'Auteur inconnu',
      category: 'Général',
      year: null,
      coverId: null,
    })
  })

  it('refuse une année ou une couverture invalide', () => {
    const [favori] = sanitizeFavoris([{ id: 'OL3W', year: 'abc', coverId: -5 }])
    expect(favori.year).toBeNull()
    expect(favori.coverId).toBeNull()
  })
})

describe('sanitizeTaches', () => {
  it('garde une tâche valide et nettoie ses champs', () => {
    const [tache] = sanitizeTaches([
      { id: 1, title: '  Réviser  ', dueDate: '2026-12-10', status: TASK_STATUS.TERMINEE },
    ])
    expect(tache).toEqual({
      id: '1',
      title: 'Réviser',
      description: '',
      dueDate: '2026-12-10',
      status: TASK_STATUS.TERMINEE,
    })
  })

  it('ignore une tâche sans titre ou sans identifiant, et les doublons', () => {
    const result = sanitizeTaches([
      { id: 'a', title: '' },
      { title: 'Sans id' },
      { id: 'b', title: 'Première' },
      { id: 'b', title: 'Doublon' },
    ])
    expect(result.map((t) => t.title)).toEqual(['Première'])
  })

  it('remplace une date invalide par une chaîne vide et un statut inconnu par « en cours »', () => {
    const [tache] = sanitizeTaches([{ id: 'c', title: 'T', dueDate: '2026-13-45', status: 'x' }])
    expect(tache.dueDate).toBe('')
    expect(tache.status).toBe(TASK_STATUS.EN_COURS)
  })
})

describe('sanitizeResourceSubjects', () => {
  it('filtre les tags Open Library bruités avant de borner à maxItems et dédoublonne', () => {
    const result = sanitizeResourceSubjects(
      [
        'Accessible book',
        'Protected DAISY',
        'In library',
        'OverDrive',
        'Large type books',
        'QA76.73.P98',
        'Python',
        'python',
        'Algorithms',
        'Data structures',
        'Web development',
        'Databases',
        'Computer networks',
        'Operating systems',
        'Compilers',
        'TypeScript',
      ],
      8,
    )
    expect(result).toEqual([
      'Python',
      'Algorithms',
      'Data structures',
      'Web development',
      'Databases',
      'Computer networks',
      'Operating systems',
      'Compilers',
    ])
  })
})

describe('sanitizeSubjectProgress', () => {
  it('évince les entrées les plus anciennes selon lastVisitedAt au-delà de 100 sujets et bloque __proto__', () => {
    const raw = Object.create(null)
    raw['__proto__'] = { completedChapterIds: ['c1'], lastVisitedAt: '2026-12-01T00:00:00Z' }
    raw['oldest-subject'] = {
      completedChapterIds: ['ch-1'],
      bestQuizScore: 3,
      quizTotal: 3,
      lastVisitedAt: '2020-01-01T00:00:00Z',
      displayTitle: 'Oldest',
    }
    for (let idx = 1; idx <= 100; idx += 1) {
      const day = String(((idx - 1) % 28) + 1).padStart(2, '0')
      const month = String(Math.floor((idx - 1) / 28) + 1).padStart(2, '0')
      raw[`subject-${idx}`] = {
        completedChapterIds: ['ch-1'],
        bestQuizScore: 1,
        quizTotal: 2,
        lastVisitedAt: `2026-${month}-${day}T12:00:00Z`,
        displayTitle: `Subject ${idx}`,
      }
    }

    const sanitized = sanitizeSubjectProgress(raw)
    expect(Object.keys(sanitized)).toHaveLength(100)
    expect(Object.hasOwn(sanitized, 'oldest-subject')).toBe(false)
    expect(Object.hasOwn(sanitized, 'subject-100')).toBe(true)
    expect(Object.hasOwn(sanitized, '__proto__')).toBe(false)
  })

  it('rejette toutes les clés réservées Object.prototype (constructor, prototype, toString, valueOf, hasOwnProperty)', () => {
    const raw = {
      constructor: { completedChapterIds: ['c1'], lastVisitedAt: '2026-12-01T00:00:00Z' },
      prototype: { completedChapterIds: ['c1'], lastVisitedAt: '2026-12-01T00:00:00Z' },
      toString: { completedChapterIds: ['c1'], lastVisitedAt: '2026-12-01T00:00:00Z' },
      valueOf: { completedChapterIds: ['c1'], lastVisitedAt: '2026-12-01T00:00:00Z' },
      hasOwnProperty: { completedChapterIds: ['c1'], lastVisitedAt: '2026-12-01T00:00:00Z' },
      'react-valid': { completedChapterIds: ['c1'], lastVisitedAt: '2026-12-01T00:00:00Z' },
    }
    const sanitized = sanitizeSubjectProgress(raw)
    expect(Object.keys(sanitized)).toEqual(['react-valid'])
  })
})
