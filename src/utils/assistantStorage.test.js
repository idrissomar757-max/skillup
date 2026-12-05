// Tests de la validation des données de l'Assistant et des messages d'erreur de l'IA
import { describe, expect, it } from 'vitest'
import { sanitizeConversations, sanitizeEnabledTools, sanitizeProjects } from './assistantStorage.js'
import { getAIErrorMessage, parseStudioJson } from '../services/aiService.js'
import { translateText } from '../i18n/translations.js'

describe('sanitizeConversations', () => {
  it('ignore les conversations invalides, les doublons et les messages cassés', () => {
    const result = sanitizeConversations([
      null,
      { id: 'c1', title: 'Valide', messages: [{ id: 'm1', role: 'user', text: 'Salut' }, { role: 'x' }] },
      { id: 'c1', title: 'Doublon' },
      { title: 'Sans id' },
    ])
    expect(result).toHaveLength(1)
    expect(result[0].messages).toHaveLength(1)
    expect(result[0].artifacts).toEqual([])
  })

  it('renvoie une liste vide si la donnée n’est pas un tableau', () => {
    expect(sanitizeConversations({})).toEqual([])
  })
})

describe('sanitizeProjects et sanitizeEnabledTools', () => {
  it('garde les dossiers valides et uniques', () => {
    expect(sanitizeProjects([{ id: 'p1', name: ' Réseaux ' }, { id: 'p1', name: 'x' }, 3])).toEqual([
      { id: 'p1', name: 'Réseaux' },
    ])
  })

  it('ne garde que les outils connus, sans doublon', () => {
    expect(sanitizeEnabledTools(['favoris', 'inconnu', 'favoris'])).toEqual(['favoris'])
  })
})

describe('messages d’erreur de l’IA', () => {
  const erreurHttp = (status, data = {}) => ({ response: { status, data } })

  it('distingue une clé invalide d’une demande invalide', () => {
    expect(
      getAIErrorMessage(
        erreurHttp(400, { error: { status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] } }),
      ),
    ).toBe('L’assistant IA est indisponible : sa configuration est invalide.')
    expect(getAIErrorMessage(erreurHttp(400, { error: { status: 'INVALID_ARGUMENT' } }))).toMatch(
      /demande envoyée est invalide/,
    )
  })

  it('affiche les messages du cahier pour 429 et 5xx', () => {
    expect(getAIErrorMessage(erreurHttp(429))).toBe('Trop de requêtes. Réessaie dans quelques instants.')
    expect(getAIErrorMessage(erreurHttp(503))).toBe(
      'Le service est momentanément indisponible. Réessaie plus tard.',
    )
  })

  it('signale un JSON mal formé avec un message dédié', () => {
    let erreur
    try {
      parseStudioJson('pas du json')
    } catch (e) {
      erreur = e
    }
    expect(erreur.code).toBe('INVALID_RESPONSE')
    expect(getAIErrorMessage(erreur)).toMatch(/mal formée/)
  })

  it('lit un JSON entouré de balises ```json', () => {
    expect(parseStudioJson('```json\n{"title":"Quiz"}\n```')).toEqual({ title: 'Quiz' })
  })
})

describe('translateText', () => {
  it('traduit une phrase connue et laisse le français tel quel', () => {
    const phrase = 'L’assistant IA est indisponible : sa configuration est invalide.'
    expect(translateText(phrase, 'en')).toBe('The AI assistant is unavailable: its configuration is invalid.')
    expect(translateText(phrase, 'fr')).toBe(phrase)
  })

  it('renvoie un texte inconnu sans le modifier', () => {
    expect(translateText('Texte absent du dictionnaire', 'en')).toBe('Texte absent du dictionnaire')
  })
})
