// Tests unitaires pour subjectBuilder et la parité/sécurité de translateText
import { describe, expect, it } from 'vitest'
import { CURATED_SUBJECTS } from '../data/subjectCatalog.js'
import { ARABIC, ENGLISH, translateText } from '../i18n/translations.js'
import { buildSubjectVisualGallery, resolveSubjectProfile } from './subjectBuilder.js'

describe('translations parity & Object.prototype guard', () => {
  it('maintient une parité stricte ENGLISH / ARABIC sans valeur vide ni collision', () => {
    const enKeys = Object.keys(ENGLISH)
    const arKeys = Object.keys(ARABIC)
    expect(enKeys).toHaveLength(arKeys.length)
    for (const key of enKeys) {
      expect(Object.hasOwn(ARABIC, key)).toBe(true)
      expect(typeof ENGLISH[key]).toBe('string')
      expect(ENGLISH[key].trim().length).toBeGreaterThan(0)
      expect(typeof ARABIC[key]).toBe('string')
      expect(ARABIC[key].trim().length).toBeGreaterThan(0)
      expect(translateText(translateText(key, 'en'), 'en')).toBe(translateText(key, 'en'))
      expect(translateText(translateText(key, 'ar'), 'ar')).toBe(translateText(key, 'ar'))
    }
  })

  it('protège translateText contre les clés réservées Object.prototype', () => {
    const reserved = ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']
    for (const key of reserved) {
      expect(translateText(key, 'en')).toBe(key)
      expect(translateText(key, 'ar')).toBe(key)
    }
    expect(translateText('Sujet informatique', 'en')).toBe('Computer Science Topic')
    expect(translateText('Sujet informatique', 'ar')).toBe('موضوع علوم الحاسوب')
  })

  it('traduit récursivement synthRefMatch et actionLabelMatch', () => {
    expect(translateText('Synthèse de référence pour « Réseaux informatiques »', 'en')).toBe(
      'Reference summary for “Computer networks”',
    )
    expect(translateText('Synthèse de référence pour « Réseaux informatiques »', 'ar')).toBe(
      'ملخص مرجعي لـ «شبكات الحاسوب»',
    )
    expect(translateText('Action : 1. Poser les fondations', 'en')).toBe(
      'Action: 1. Lay the foundations',
    )
    expect(translateText('Action : 1. Poser les fondations', 'ar')).toBe(
      'الإجراء: 1. وضع الأسس',
    )
  })
})

function decodeBasicXml(text) {
  return String(text)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

describe('buildSubjectVisualGallery localization & RTL', () => {
  it('localise les 3 planches SVG (overview, flow, roadmap) en EN et AR pour les sujets curés et dynamiques', () => {
    const slugs = [...Object.keys(CURATED_SUBJECTS), 'Docker & Kubernetes orchestration', 'constructor']
    for (const slug of slugs) {
      for (const language of ['en', 'ar']) {
        const profile = resolveSubjectProfile(slug, { theme: 'dark', language })
        const gallery = buildSubjectVisualGallery(profile, { theme: 'dark', language })
        expect(gallery).toHaveLength(3)
        const expectedTitle = translateText(profile.displayTitle, language)
        for (const plate of gallery) {
          expect(plate.svgMarkup).toContain('<svg')
          const decoded = decodeBasicXml(plate.svgMarkup)
          if (expectedTitle.length <= 21) {
            expect(decoded).toContain(expectedTitle)
          }
          if (language === 'ar') {
            expect(plate.svgMarkup).toContain('dir="rtl"')
          }
        }
        const flowPlate = gallery.find((p) => p.id === 'flow')
        const decodedFlow = decodeBasicXml(flowPlate.svgMarkup)
        for (const step of (profile.flowDiagram?.steps || []).slice(0, 4)) {
          const translatedStep = translateText(step.title, language)
          if (translatedStep.length <= 17) {
            expect(decodedFlow).toContain(translatedStep)
          }
        }
      }
    }
  })
})
