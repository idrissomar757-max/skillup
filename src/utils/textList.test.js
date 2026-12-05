import { describe, expect, it } from 'vitest'
import { FLASH_QUIZ_BANK } from '../data/flashQuizBank.js'
import { toUniqueTextList } from './textList.js'

describe('toUniqueTextList', () => {
  it('renvoie une liste vide si la valeur n’est pas un tableau', () => {
    expect(toUniqueTextList(undefined)).toEqual([])
    expect(toUniqueTextList('texte')).toEqual([])
  })

  it('retire les valeurs vides, non textuelles et les doublons en gardant l’ordre', () => {
    expect(toUniqueTextList(['A', '', '  ', 42, null, 'B', 'A'])).toEqual(['A', 'B'])
  })

  it('ne modifie pas le tableau reçu', () => {
    const source = ['A', 'A']
    toUniqueTextList(source)
    expect(source).toEqual(['A', 'A'])
  })
})

// Les options du quiz éclair servent de key : elles doivent être uniques par question.
describe('FLASH_QUIZ_BANK', () => {
  it('a des options uniques dans chaque question', () => {
    for (const question of FLASH_QUIZ_BANK) {
      expect(new Set(question.options).size).toBe(question.options.length)
    }
  })
})
