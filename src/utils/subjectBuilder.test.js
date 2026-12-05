// Tests unitaires pour subjectBuilder et la parité/sécurité de translateText
import { describe, expect, it } from 'vitest'
import { FLASH_QUIZ_BANK } from '../data/flashQuizBank.js'
import { CURATED_SUBJECTS } from '../data/subjectCatalog.js'
import { translateText } from '../i18n/translations.js'
import ENGLISH from '../i18n/dictionaries/en.js'
import ARABIC from '../i18n/dictionaries/ar.js'
import {
  buildSubjectVisualGallery,
  ellipsisSlice,
  resolveSubjectProfile,
  wrapSvgLines,
} from './subjectBuilder.js'

const VERBATIM_QUIZ_TOKENS = new Set([
  'AND', 'OR', 'XOR', 'NAND', 'A, B, C', 'A, C, B', 'C, A, B', 'B, A, C',
  '42', 'undefined', '0', 'NaN', '1', '-1', '0.5',
  'Array.prototype.sort', 'Array.prototype.reverse', 'Array.prototype.splice', 'Array.prototype.toSorted',
  '<div role="text">', '<button type="button">', '<span>', '<a href="#">',
  'TTFB', 'DNS', 'CLS (Cumulative Layout Shift)', 'MIME',
  'WHERE', 'FROM', 'HAVING', 'JOIN', 'ORDER BY', 'DISTINCT',
  '401 Unauthorized', '403 Forbidden', '404 Not Found', '502 Bad Gateway',
  'ACK → SYN → FIN', 'GET → 200 → CLOSE', 'SYN → SYN-ACK → ACK', 'DNS → ARP → ICMP',
  'FTP', 'SMTP', 'UDP', 'Telnet', '!A || !B', 'A && B', '!A && !B', 'A || !B',
  'Accept-Language', 'Content-Length', 'ETag', 'Content-Security-Policy (CSP)',
  'forEach()', 'map()', 'fill()', 'copyWithin()',
  'align-items', 'align-content', 'justify-content', 'place-self',
  'O(1)', 'O(n)', 'O(log n)', 'O(n log n)', 'O(n²)',
  '401', '403', '404', '500',
  'git branch -d feature', 'git log --oneline', 'git stash pop', 'git switch -c feature',
])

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
    expect(translateText('bases de données', 'en')).toBe('Databases')
    expect(translateText('20 min', 'ar')).toBe('20 د')
    expect(translateText('6–9 h', 'ar')).toBe('6–9 س')
    expect(translateText('Mémo Express · Bases de données', 'en')).toBe('Quick Memo · Databases')
    expect(translateText('Mémo Express · Bases de données', 'ar')).toBe('مذكرة سريعة · قواعد البيانات')
    expect(translateText('Mémo Express · Systèmes d’exploitation', 'en')).toBe(
      'Quick Memo · Operating Systems',
    )
    expect(translateText('Mémo Express · Systèmes d’exploitation', 'ar')).toBe(
      'مذكرة سريعة · أنظمة التشغيل',
    )
    expect(translateText('Mémo Express · JavaScript moderne', 'en')).toBe(
      'Quick Memo · Modern JavaScript',
    )
    expect(translateText('Mémo Express · JavaScript moderne', 'ar')).toBe(
      'مذكرة سريعة · JavaScript الحديثة',
    )
    expect(
      translateText('Relier PostgreSQL aux principes de bases de données (intégrité).', 'en'),
    ).toBe('Connect PostgreSQL to Databases principles (intégrité).')
    expect(
      translateText("Relier Haskell aux principes d'algo & code (modélisation).", 'ar'),
    ).toBe('ربط Haskell بمبادئ الخوارزميات والبرمجة (modélisation).')
    expect(translateText('Valider le point de révision : Fondamentaux', 'en')).toBe(
      'Mark revision point complete: Fundamentals',
    )
    expect(translateText("Copier l'exemple Bases de données", 'en')).toBe(
      'Copy example Databases',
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

function decodeDataUrlSvg(dataUrl) {
  const prefix = 'data:image/svg+xml;charset=utf-8,'
  expect(dataUrl.startsWith(prefix)).toBe(true)
  return decodeBasicXml(decodeURIComponent(dataUrl.slice(prefix.length)))
}

function extractSvgTextMatches(svgMarkup) {
  return Array.from(svgMarkup.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g), (m) => ({
    attrs: m[1],
    text: m[2],
  }))
}

function ellipsisSliceExpected(text, maxLen) {
  const cps = Array.from(String(text || '').trim())
  if (cps.length <= maxLen) {
    return cps.join('')
  }
  return `${cps.slice(0, maxLen - 1).join('').trimEnd()}…`
}

describe('buildSubjectVisualGallery localization & RTL', () => {
  it('localise les 3 planches SVG (overview, flow, roadmap) et les scénarios/quiz en EN et AR pour tous les sujets curés et dynamiques', () => {
    const slugs = [
      ...Object.keys(CURATED_SUBJECTS),
      'Docker & Kubernetes orchestration',
      'constructor',
      '__proto__',
      '',
    ]

    for (const slug of slugs) {
      for (const language of ['en', 'ar']) {
        const profile = resolveSubjectProfile(slug, { theme: 'dark', language })
        const gallery = buildSubjectVisualGallery(profile, { theme: 'dark', language })
        expect(gallery).toHaveLength(3)

        const expectedTitle = translateText(profile.displayTitle, language)
        for (const plate of gallery) {
          expect(plate.svgMarkup).toContain('<svg')
          const decodedFromDataUrl = decodeDataUrlSvg(plate.dataUrl)
          const textMatches = extractSvgTextMatches(decodedFromDataUrl)
          const joinedText = textMatches.map((node) => node.text).join(' ')

          expect(joinedText).not.toContain('Sujet informatique')
          expect(joinedText).not.toContain('Sujet SkillUp')

          if (plate.id === 'overview') {
            const titleNodes = textMatches.filter((n) => n.attrs.includes('font-size="34"'))
            expect(titleNodes.length).toBeGreaterThanOrEqual(1)
            expect(titleNodes.length).toBeLessThanOrEqual(2)
            for (const node of titleNodes) {
              expect(Array.from(node.text).length).toBeLessThanOrEqual(19)
            }
            const subNodes = textMatches.filter((n) => n.attrs.includes('font-size="15"'))
            for (const node of subNodes) {
              expect(Array.from(node.text).length).toBeLessThanOrEqual(42)
            }
            const chipRects = Array.from(
              decodedFromDataUrl.matchAll(/<rect x="(\d+)" y="388" width="(\d+)" height="34"/g),
            )
            for (const rect of chipRects) {
              expect(Number(rect[2])).toBe(124)
              expect(Number(rect[1]) + Number(rect[2])).toBeLessThan(440)
            }
            const firstTitleWord = Array.from(expectedTitle.split(/\s+/)[0] || '').slice(0, 18).join('')
            expect(joinedText).toContain(firstTitleWord)
          } else {
            expect(joinedText).toContain(ellipsisSliceExpected(expectedTitle, 34))
          }

          if (language === 'ar') {
            expect(decodedFromDataUrl).toContain('dir="rtl"')
            expect(decodedFromDataUrl).toContain('unicode-bidi="embed"')
          }
        }

        const flowPlate = gallery.find((p) => p.id === 'flow')
        const decodedFlow = decodeDataUrlSvg(flowPlate.dataUrl)
        const flowTextMatches = extractSvgTextMatches(decodedFlow)
        const flowTexts = flowTextMatches.map((n) => n.text).join(' ')
        for (const node of flowTextMatches.filter((n) => n.attrs.includes('font-size="14"'))) {
          expect(Array.from(node.text).length).toBeLessThanOrEqual(16)
        }
        for (const node of flowTextMatches.filter(
          (n) => n.attrs.includes('font-size="12"') && n.attrs.includes('y="2'),
        )) {
          expect(Array.from(node.text).length).toBeLessThanOrEqual(19)
        }
        for (const [idx, step] of (profile.flowDiagram?.steps || []).slice(0, 4).entries()) {
          const translatedStep = translateText(step.title, language)
          const translatedDetail = translateText(step.detail, language)
          expect(translatedDetail).not.toBe(step.detail)
          expect(flowTexts).toContain(
            Array.from(translatedStep.split(/\s+/)[0] || '').slice(0, 15).join(''),
          )
          expect(flowTexts).toContain(
            Array.from(translatedDetail.split(/\s+/)[0] || '').slice(0, 18).join(''),
          )
          if (language === 'ar') {
            const boxX = 44 + idx * 182
            expect(decodedFlow).toContain(`x="${boxX + 44}" y="166" width="108"`)
            expect(decodedFlow).toContain(`x="${boxX + 98}" y="182"`)
          }
        }

        const roadmapPlate = gallery.find((p) => p.id === 'roadmap')
        const decodedRoadmap = decodeDataUrlSvg(roadmapPlate.dataUrl)
        const roadmapTextMatches = extractSvgTextMatches(decodedRoadmap)
        const roadmapTexts = roadmapTextMatches.map((n) => n.text).join(' ')
        const rawGoldenRule = profile.memoCard?.goldenRule || profile.subtitle || ''
        const translatedGoldenRule = translateText(rawGoldenRule, language)
        expect(translatedGoldenRule).not.toBe(rawGoldenRule)
        expect(roadmapTexts).toContain(ellipsisSliceExpected(translatedGoldenRule, 74))

        for (const node of roadmapTextMatches.filter(
          (n) => n.attrs.includes('font-size="12"') && !n.attrs.includes('y="452"'),
        )) {
          expect(Array.from(node.text).length).toBeLessThanOrEqual(42)
        }

        for (const concept of (profile.keyConcepts || []).slice(0, 4)) {
          const translatedTerm = translateText(concept.term, language)
          const translatedSummary = translateText(concept.summary, language)
          expect(translatedSummary).not.toBe(concept.summary)
          expect(roadmapTexts).toContain(ellipsisSliceExpected(translatedTerm, 28))
          expect(roadmapTexts).toContain(
            Array.from(translatedSummary.split(/\s+/)[0] || '').slice(0, 41).join(''),
          )
        }

        for (const simStep of profile.interactiveScenario?.steps || []) {
          const translatedAction = translateText(simStep.actionLabel, language)
          expect(translatedAction).not.toBe(simStep.actionLabel)
        }

        for (const quizItem of profile.miniQuiz || []) {
          const translatedQuestion = translateText(quizItem.question, language)
          expect(translatedQuestion).not.toBe(quizItem.question)
          expect(translateText(translatedQuestion, language)).toBe(translatedQuestion)

          const translatedExplanation = translateText(quizItem.explanation, language)
          expect(translatedExplanation).not.toBe(quizItem.explanation)

          for (const opt of quizItem.options || []) {
            const translatedOpt = translateText(opt, language)
            expect(translateText(translatedOpt, language)).toBe(translatedOpt)
            expect(translatedOpt).not.toContain('toutes les tables')
            if (!VERBATIM_QUIZ_TOKENS.has(opt) && !(language === 'en' && opt === 'Linting')) {
              expect(translatedOpt).not.toBe(opt)
            }
          }
        }

        if (profile.memoCard?.title) {
          const translatedMemoTitle = translateText(profile.memoCard.title, language)
          expect(translatedMemoTitle).not.toContain('Mémo Express')
          const memoSuffix = profile.memoCard.title.split('·').slice(1).join('·').trim()
          const translatedSuffix = translateText(memoSuffix, language)
          if (profile.isCurated && memoSuffix && memoSuffix !== 'Python' && memoSuffix !== 'React') {
            expect(translatedSuffix).not.toBe(memoSuffix)
          }
          expect(translatedMemoTitle).toContain(translatedSuffix)
          expect(translatedMemoTitle).not.toMatch(/[éèêëàâäîïôöùûüç’]/i)
          expect(translateText(translatedMemoTitle, language)).toBe(translatedMemoTitle)
        }
      }
    }
  }, 20000) // test lourd (tous les sujets × 3 langues) : délai élargi pour la suite complète

  it('localise les 18 questions FLASH_QUIZ_BANK et les profils dynamiques sur les 6 axes en EN et AR', () => {
    for (const language of ['en', 'ar']) {
      for (const item of FLASH_QUIZ_BANK) {
        const tQ = translateText(item.question, language)
        expect(tQ.trim().length).toBeGreaterThan(0)
        expect(tQ).not.toBe(item.question)
        expect(translateText(tQ, language)).toBe(tQ)

        const tExp = translateText(item.explanation, language)
        expect(tExp.trim().length).toBeGreaterThan(0)
        expect(tExp).not.toBe(item.explanation)
        expect(translateText(tExp, language)).toBe(tExp)

        for (const opt of item.options) {
          const tOpt = translateText(opt, language)
          expect(tOpt.trim().length).toBeGreaterThan(0)
          expect(translateText(tOpt, language)).toBe(tOpt)
          if (!VERBATIM_QUIZ_TOKENS.has(opt)) {
            expect(tOpt).not.toBe(opt)
          }
        }
      }
    }

    const sixAxisDynamicSlugs = [
      'React hooks',
      'Dynamic programming',
      'PostgreSQL indexing',
      'TLS handshake',
      'PyTorch deep learning',
      'Linux kernel scheduling',
    ]
    for (const rawInput of sixAxisDynamicSlugs) {
      const frProfile = resolveSubjectProfile(rawInput, { theme: 'dark', language: 'fr' })
      expect(frProfile.isCurated).toBe(false)
      expect(frProfile.miniQuiz[0].options.join(' ')).not.toContain('modéliser modélisation')

      for (const language of ['en', 'ar']) {
        const profile = resolveSubjectProfile(rawInput, { theme: 'dark', language })
        expect(translateText(profile.summary, language)).not.toBe(profile.summary)
        for (const step of profile.studySteps) {
          expect(translateText(step.title, language)).not.toBe(step.title)
          expect(translateText(step.detail, language)).not.toBe(step.detail)
        }
        for (const pitfall of profile.pitfalls) {
          expect(translateText(pitfall, language)).not.toBe(pitfall)
        }
        for (const ch of profile.chapters) {
          expect(translateText(ch.title, language)).not.toBe(ch.title)
          expect(translateText(ch.definition, language)).not.toBe(ch.definition)
          expect(translateText(ch.explanation, language)).not.toBe(ch.explanation)
          if (ch.exampleType === 'case') {
            const lines = ch.exampleContent.split('\n')
            for (const line of lines) {
              expect(translateText(line, language)).not.toBe(line)
            }
          }
        }
        for (const cmp of profile.flowDiagram.comparisons) {
          expect(translateText(cmp.naiveApproach, language)).not.toBe(cmp.naiveApproach)
          expect(translateText(cmp.structuredApproach, language)).not.toBe(cmp.structuredApproach)
        }
        for (const q of profile.miniQuiz) {
          expect(translateText(q.question, language)).not.toBe(q.question)
          expect(translateText(q.explanation, language)).not.toBe(q.explanation)
          for (const opt of q.options) {
            if (!VERBATIM_QUIZ_TOKENS.has(opt)) {
              expect(translateText(opt, language)).not.toBe(opt)
            }
          }
        }
      }
    }
  })

  it('dimensionne dynamiquement le badge domaine AR et préserve les termes avec & dans les puces overview', () => {
    const aiProfile = resolveSubjectProfile('PyTorch deep learning', {
      theme: 'dark',
      language: 'ar',
    })
    const aiOverview = buildSubjectVisualGallery(aiProfile, {
      theme: 'dark',
      language: 'ar',
    }).find((p) => p.id === 'overview')
    const decodedAi = decodeDataUrlSvg(aiOverview.dataUrl)
    const widthMatch = decodedAi.match(/<rect x="48" y="48" width="(\d+)" height="32"/)
    expect(widthMatch).not.toBeNull()
    expect(Number(widthMatch[1])).toBeGreaterThan(300)
    expect(Number(widthMatch[1])).toBeLessThanOrEqual(384)

    const dockerProfile = {
      ...resolveSubjectProfile('Docker & Kubernetes orchestration', {
        theme: 'dark',
        language: 'en',
      }),
      keyConcepts: [
        { id: 'c1', term: 'Docker & Kubernetes', summary: 'Orchestration' },
      ],
    }
    const dockerOverview = buildSubjectVisualGallery(dockerProfile, {
      theme: 'dark',
      language: 'en',
    }).find((p) => p.id === 'overview')
    const decodedDocker = decodeDataUrlSvg(dockerOverview.dataUrl)
    expect(decodedDocker).toContain('Docker & Kube…')
  })

  it('préserve la classification LCSH en AR/EN/FR, corrige l’élision française et gère apostrophes & cas limites SVG', () => {
    const lcshSubjects = [
      'Haskell (computer program language)',
      'Erlang (computer program language)',
      'Scala (computer program language)',
      'Go (computer program language)',
    ]
    for (const raw of lcshSubjects) {
      for (const language of ['fr', 'en', 'ar']) {
        const profile = resolveSubjectProfile(raw, { theme: 'dark', language })
        expect(profile.isCurated).toBe(false)
        expect(profile.isOffTopic).toBe(false)
        expect(profile.axisId).toBe('algo')
      }
    }

    const curlyOsProfile = resolveSubjectProfile('Systèmes d’exploitation', {
      theme: 'dark',
      language: 'en',
    })
    expect(curlyOsProfile.isCurated).toBe(true)
    expect(curlyOsProfile.slug).toBe('operating-systems')

    const elisionCases = [
      { input: 'React hooks', expected: 'principes de web & react' },
      { input: 'Dynamic programming', expected: "principes d'algo & code" },
      { input: 'PostgreSQL indexing', expected: 'principes de bases de données' },
      { input: 'TLS handshake', expected: 'principes de réseaux & sécu' },
      { input: 'PyTorch deep learning', expected: "principes d'ia & data" },
      { input: 'Linux kernel scheduling', expected: 'principes de systèmes & git' },
    ]
    for (const { input, expected } of elisionCases) {
      const frProfile = resolveSubjectProfile(input, { theme: 'dark', language: 'fr' })
      const summary = frProfile.keyConcepts[1].summary
      expect(summary).toContain(expected)
      expect(summary).not.toMatch(/\bd'(?:web|bases|réseaux|systèmes)\b/i)
      for (const language of ['en', 'ar']) {
        const translated = translateText(summary, language)
        expect(translated).not.toBe(summary)
        expect(translated).not.toContain('Relier ')
        expect(translated).not.toContain('principes ')
        expect(translateText(translated, language)).toBe(translated)
      }
    }

    // Cas limites directs pour ellipsisSlice et wrapSvgLines
    expect(ellipsisSlice('', 10)).toBe('')
    expect(ellipsisSlice('   ', 10)).toBe('')
    expect(ellipsisSlice('Supercalifragilistic', 10)).toBe('Supercali…')
    expect(Array.from(ellipsisSlice('Supercalifragilistic', 10))).toHaveLength(10)
    expect(ellipsisSlice('ab\uD800cd\uDFFF', 10)).toBe('abcd')
    expect(ellipsisSlice('🚀🔥💡🎯', 3)).toBe('🚀🔥…')
    expect(ellipsisSlice('abc   ', 3)).toBe('abc')
    expect(ellipsisSlice('abcd   ', 3)).toBe('ab…')

    expect(wrapSvgLines('', 16, 2)).toEqual([])
    expect(wrapSvgLines('   \t  ', 16, 2)).toEqual([])
    expect(wrapSvgLines('Supercalifragilisticexpialidocious', 12, 2)).toEqual(['Supercalifr…'])
    expect(wrapSvgLines('ab\uD800cd\uDFFF ef', 12, 2)).toEqual(['abcd ef'])
    expect(wrapSvgLines('🚀🔥💡🎯 🚀🔥💡🎯', 4, 2)).toEqual(['🚀🔥💡🎯', '🚀🔥💡🎯'])
    expect(wrapSvgLines('hello   ', 10, 2)).toEqual(['hello'])
  })

  it('respecte le contraste WCAG 2.1 AA (>= 4.5:1) sur les badges flow et pastilles roadmap en thème clair', () => {
    const parseHex = (hex) => {
      const clean = hex.replace('#', '')
      return [
        parseInt(clean.slice(0, 2), 16),
        parseInt(clean.slice(2, 4), 16),
        parseInt(clean.slice(4, 6), 16),
      ]
    }
    const blendOver = (fgHex, alpha, bgHex) => {
      const fg = parseHex(fgHex)
      const bg = parseHex(bgHex)
      return fg.map((c, i) => alpha * c + (1 - alpha) * bg[i])
    }
    const relLuminance = ([r, g, b]) => {
      const toLinear = (v) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      }
      const [rl, gl, bl] = [toLinear(r), toLinear(g), toLinear(b)]
      return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl
    }
    const contrastRatio = (rgb1, rgb2) => {
      const l1 = relLuminance(rgb1)
      const l2 = relLuminance(rgb2)
      const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1]
      return (hi + 0.05) / (lo + 0.05)
    }

    const leakyAccents = new Set(['#E85A1E', '#C64B18', '#167A5B', '#946000'])

    for (const language of ['fr', 'en', 'ar']) {
      const profile = resolveSubjectProfile('computer-science', { theme: 'light', language })
      const gallery = buildSubjectVisualGallery(profile, { theme: 'light', language })

      const flowSvg = decodeDataUrlSvg(gallery.find((p) => p.id === 'flow').dataUrl)
      const flowBadges = Array.from(
        flowSvg.matchAll(
          /<rect x="\d+" y="166" width="108" height="24" rx="12" fill="([^"]+)" fill-opacity="([^"]+)"\s*\/><text[^>]*y="182"[^>]*fill="([^"]+)"/g,
        ),
      )
      expect(flowBadges).toHaveLength(4)
      for (const [, bgAccent, opacityStr, textFill] of flowBadges) {
        expect(leakyAccents.has(textFill.toUpperCase())).toBe(false)
        const bgRgb = blendOver(bgAccent, Number(opacityStr), '#FFFFFF')
        const ratio = contrastRatio(parseHex(textFill), bgRgb)
        expect(ratio).toBeGreaterThanOrEqual(4.5)
      }

      const roadSvg = decodeDataUrlSvg(gallery.find((p) => p.id === 'roadmap').dataUrl)
      const roadCircles = Array.from(
        roadSvg.matchAll(
          /<circle cx="\d+" cy="\d+" r="14" fill="([^"]+)" fill-opacity="([^"]+)"[^>]*\/><text[^>]*fill="([^"]+)"[^>]*>0[1-4]<\/text>/g,
        ),
      )
      expect(roadCircles).toHaveLength(4)
      for (const [, bgAccent, opacityStr, textFill] of roadCircles) {
        expect(leakyAccents.has(textFill.toUpperCase())).toBe(false)
        const bgRgb = blendOver(bgAccent, Number(opacityStr), '#FFFFFF')
        const ratio = contrastRatio(parseHex(textFill), bgRgb)
        expect(ratio).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
