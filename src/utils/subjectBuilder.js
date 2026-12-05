// Utilitaires purs pour normaliser les sujets Open Library / LCSH,
// résoudre une fiche pédagogique (curée ou générée de façon déterministe)
// et construire un visuel vectoriel SVG sécurisé dans la charte sombre SkillUp.

import { CURATED_SUBJECTS, SUBJECT_ALIAS_MAP } from '../data/subjectCatalog.js'
import { FLASH_QUIZ_BANK } from '../data/flashQuizBank.js'
import { translateText } from '../i18n/translations.js'
import { COMPETENCY_AXES } from './helpers.js'
import { sanitizeSvgMarkup, svgToDataUrl } from './mediaExport.js'

export { buildGuaranteedResourceSubjects } from './resourceSubjects.js'

const LCSH_QUALIFIER_LABELS = new Map([
  ['computer program language', 'Langage de programmation informatique'],
  ['computer program languages', 'Langages de programmation informatique'],
  ['computer science', 'Science informatique'],
  ['electronic computers', 'Systèmes informatiques'],
  ['computer programs', 'Logiciels & programmes'],
  ['javascript library', 'Bibliothèque JavaScript'],
  ['computers', 'Informatique & systèmes'],
  ['data processing', 'Traitement de données'],
])

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'into',
  'of',
  'in',
  'on',
  'to',
  'les',
  'des',
  'une',
  'pour',
  'dans',
  'avec',
  'sur',
  'computer',
  'program',
  'language',
])

// Normalise une chaîne pour le matching insensible à la casse, aux accents et aux apostrophes typographiques
function normalizeAsciiLower(value) {
  if (typeof value !== 'string') {
    return ''
  }
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u201b\u02bc]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

const FORBIDDEN_PROTO_SLUGS = new Set([
  '__proto__',
  'proto',
  'constructor',
  'prototype',
  'tostring',
  'valueof',
  'hasownproperty',
  'isprototypeof',
  'propertyisenumerable',
  'tolocalestring',
])

function guardPrototypeSlug(slug) {
  if (!slug) {
    return ''
  }
  if (FORBIDDEN_PROTO_SLUGS.has(slug) || Object.hasOwn(Object.prototype, slug)) {
    return `${slug}-concept`
  }
  return slug
}

// Crée un slug URL propre sans caractères spéciaux (distingue C++ / C# de C)
function toSlug(value) {
  const rawSlug = normalizeAsciiLower(value)
    .replace(/\+\+/g, '-plus-plus')
    .replace(/#/g, '-sharp')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return guardPrototypeSlug(rawSlug)
}

// Hash déterministe FNV-1a 32 bits pour stabiliser les profils dynamiques
function fnv1aHash(input) {
  let hash = 2166136261
  const text = String(input || '')
  for (let idx = 0; idx < text.length; idx += 1) {
    hash ^= text.charCodeAt(idx)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

// Filtre les demi-paires de substitution UTF-16 isolées pour garantir des chaînes UTF-8 valides
function stripLoneSurrogates(value) {
  let cleaned = ''
  for (const ch of String(value ?? '')) {
    const cp = ch.codePointAt(0)
    if (cp < 0xd800 || cp > 0xdfff) {
      cleaned += ch
    }
  }
  return cleaned
}

// Tronque par points de code Unicode en ajoutant « … » uniquement si la chaîne dépasse la borne
export function ellipsisSlice(value, maxCodePoints) {
  const limit = Number.isFinite(maxCodePoints) ? Math.max(0, Math.trunc(maxCodePoints)) : 0
  if (limit === 0) {
    return ''
  }
  const codePoints = Array.from(stripLoneSurrogates(value).trim())
  if (codePoints.length <= limit) {
    return codePoints.join('')
  }
  if (limit === 1) {
    return '…'
  }
  return `${codePoints.slice(0, limit - 1).join('').trimEnd()}…`
}

// Découpe un texte aux frontières de mots en au plus `maxLines` lignes de longueur <= `maxLineLen`
export function wrapSvgLines(value, maxLineLen, maxLines = 2) {
  const limit = Number.isFinite(maxLineLen) ? Math.max(1, Math.trunc(maxLineLen)) : 1
  const lineLimit = Number.isFinite(maxLines) ? Math.max(1, Math.trunc(maxLines)) : 1
  const words = stripLoneSurrogates(value).trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return []
  }
  const lines = []
  let current = ''
  let truncated = false
  for (let idx = 0; idx < words.length; idx += 1) {
    const word = words[idx]
    const candidate = current ? `${current} ${word}` : word
    if (Array.from(candidate).length <= limit) {
      current = candidate
    } else if (!current) {
      lines[lines.length] = ellipsisSlice(word, limit)
      if (lines.length === lineLimit && idx < words.length - 1) {
        truncated = true
        break
      }
    } else {
      lines[lines.length] = current
      current = ''
      if (lines.length === lineLimit) {
        truncated = true
        break
      }
      if (Array.from(word).length <= limit) {
        current = word
      } else {
        lines[lines.length] = ellipsisSlice(word, limit)
        if (lines.length === lineLimit && idx < words.length - 1) {
          truncated = true
          break
        }
      }
    }
  }
  if (current && lines.length < lineLimit) {
    lines[lines.length] = current
  } else if (current) {
    truncated = true
  }
  if (truncated && lines.length > 0) {
    const lastIdx = lines.length - 1
    const last = lines[lastIdx]
    if (!last.endsWith('…')) {
      const lastCp = Array.from(last)
      lines[lastIdx] =
        lastCp.length >= limit
          ? `${lastCp.slice(0, Math.max(0, limit - 1)).join('').trimEnd()}…`
          : `${last}…`
    }
  }
  return lines
}

// Échappe strictement tout texte injecté dans du XML/SVG (retire C0 interdits et demi-paires isolées)
function escapeXml(value) {
  let cleaned = ''
  for (const ch of String(value ?? '')) {
    const cp = ch.codePointAt(0)
    const isSurrogate = cp >= 0xd800 && cp <= 0xdfff
    const isValidXmlChar =
      !isSurrogate &&
      cp !== 0xfffe &&
      cp !== 0xffff &&
      (cp === 9 || cp === 10 || cp === 13 || cp >= 32)
    if (isValidXmlChar) {
      cleaned += ch
    }
  }
  return cleaned
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Normalise la casse d'un libellé de base tout en préservant les sigles courants et les paires UTF-16
function formatCanonicalLabel(baseText) {
  const cleaned = stripLoneSurrogates(baseText || '').replace(/\s+/g, ' ').trim()
  if (!cleaned) {
    return 'Sujet informatique'
  }
  const lower = cleaned.toLowerCase()
  if (lower === 'javascript') {
    return 'JavaScript'
  }
  if (lower === 'typescript') {
    return 'TypeScript'
  }
  if (lower === 'html' || lower === 'css' || lower === 'sql' || lower === 'api') {
    return lower.toUpperCase()
  }
  const codePoints = Array.from(cleaned)
  return codePoints[0].toUpperCase() + codePoints.slice(1).join('')
}

export function cleanSubjectLabel(raw, language = 'fr') {
  const rawTrimmed =
    typeof raw === 'string' ? stripLoneSurrogates(raw).replace(/\s+/g, ' ').trim() : ''
  if (!rawTrimmed) {
    return {
      raw: '',
      canonical: 'Sujet informatique',
      qualifier: '',
      classificationText: '',
      slug: 'sujet-informatique',
      searchTerms: 'programming',
      fallbackKeyword: 'programming',
    }
  }

  let working = rawTrimmed
  let rawQualifier = ''

  // Extraction du qualificatif entre parenthèses ex. "Javascript (computer program language)"
  const parenMatch = working.match(/^(.+?)\s*\(([^()]+)\)\s*$/)
  if (parenMatch) {
    working = parenMatch[1].trim()
    rawQualifier = parenMatch[2].trim()
  }

  // Extraction d'une subdivision LCSH "--" ou " / " (préserve les sigles comme TCP/IP, CI/CD, UI/UX)
  const subParts = working
    .split(/\s*--\s*|\s+\/\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
  const basePart = subParts[0] || working
  const subdivisionText = subParts.slice(1).join(' · ')

  const mappedQualifierRaw = rawQualifier
    ? LCSH_QUALIFIER_LABELS.get(normalizeAsciiLower(rawQualifier)) || rawQualifier
    : ''
  const mappedQualifier = mappedQualifierRaw ? translateText(mappedQualifierRaw, language) : ''
  const qualifier = [mappedQualifier, subdivisionText].filter(Boolean).join(' · ')
  const classificationText = [basePart, rawQualifier, mappedQualifierRaw, subdivisionText]
    .filter(Boolean)
    .join(' ')

  const canonical = formatCanonicalLabel(basePart)
  const slug =
    guardPrototypeSlug(toSlug(canonical) || toSlug(rawTrimmed)) || 'sujet-informatique'

  // Mots-clés nettoyés pour Open Library (sans parenthèses ni --)
  const searchCandidate = [basePart, ...subParts.slice(1)]
    .join(' ')
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const searchTerms = searchCandidate || canonical

  // Premier mot-clé significatif pour la requête de repli élargie (laisse '' si aucun token ASCII >= 3 car. pour tomber sur axis.domainQuery)
  const tokens = normalizeAsciiLower(searchTerms)
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 3)
  const significant = tokens.find((tok) => !STOPWORDS.has(tok)) || tokens[0] || ''

  return {
    raw: rawTrimmed,
    canonical,
    qualifier,
    classificationText,
    slug,
    searchTerms,
    fallbackKeyword: significant,
  }
}

// Associe un sujet inconnu à l'un des 6 axes COMPETENCY_AXES de src/utils/helpers.js
function inferAxisForSubject(normalizedText, hashValue) {
  for (const axis of COMPETENCY_AXES) {
    const tokens = [...axis.exactTokens, ...axis.prefixTokens]
    for (const token of tokens) {
      const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const pattern = new RegExp(`(?:^|[^a-z0-9])${escaped}`)
      if (pattern.test(normalizedText)) {
        return { axis, matched: true }
      }
    }
  }
  // Aucun mot-clé informatique reconnu : axe arbitraire, la fiche sera marquée « hors sujet »
  return { axis: COMPETENCY_AXES[hashValue % COMPETENCY_AXES.length], matched: false }
}

const DYNAMIC_LEVELS = ['Fondamental', 'Intermédiaire', 'Intermédiaire → Avancé']
const DYNAMIC_DURATIONS = ['4–6 h', '5–8 h', '6–9 h']

const AXIS_FOCUS_MAP = {
  web: {
    domainLabel: 'Web & Interfaces',
    angle: 'expérience utilisateur, structuration des composants et protocoles navigateur',
    practiceTip: 'Prototyper une mini-interface interactive puis auditer clavier et responsive.',
    relatedDefaults: ['JavaScript', 'Web development', 'React', 'Computer networks'],
    flowMode: 'flow',
    codeLanguage: 'javascript',
    sampleCode: (title) =>
      `// Application ciblée : ${title}\nexport function renderModuleState(items) {\n  return items.filter(Boolean).map((item) => ({ id: item.id, label: item.title }))\n}`,
  },
  algo: {
    domainLabel: 'Algorithmique & Logiciel',
    angle: 'modélisation logique, complexité et structuration des données',
    practiceTip: 'Implémenter un cas concret simple puis mesurer les cas limites.',
    relatedDefaults: ['Algorithms', 'Programming Languages', 'Computer science', 'Programming'],
    flowMode: 'comparison',
    codeLanguage: 'javascript',
    sampleCode: (title) =>
      `// Modèle déterministe : ${title}\nexport function solveOrdered(items) {\n  const seen = new Set()\n  return items.filter((item) => !seen.has(item) && seen.add(item))\n}`,
  },
  db: {
    domainLabel: 'Données & Modélisation',
    angle: 'structuration de l’information, intégrité et performance des requêtes',
    practiceTip: 'Schématiser les entités et relations avant d’écrire les requêtes.',
    relatedDefaults: ['Databases', 'Algorithms', 'Computer science', 'Software engineering'],
    flowMode: 'architecture',
    codeLanguage: 'sql',
    sampleCode: (title) =>
      `-- Schéma structuré autour de ${title}\nSELECT topic_slug, COUNT(*) AS items_count\nFROM study_records\nGROUP BY topic_slug\nORDER BY items_count DESC;`,
  },
  net: {
    domainLabel: 'Réseaux & Sécurité',
    angle: 'échanges distribués, protocoles standardisés et protection des flux',
    practiceTip: 'Tracer le cycle requête/réponse et identifier les points de contrôle.',
    relatedDefaults: ['Computer networks', 'Cybersecurity', 'Operating systems', 'Web development'],
    flowMode: 'architecture',
    codeLanguage: 'http',
    sampleCode: (title) =>
      `GET /api/topics?focus=${encodeURIComponent(title)} HTTP/2\nAccept: application/json\nCache-Control: max-age=300`,
  },
  ai: {
    domainLabel: 'IA, Data & Mathématiques',
    angle: 'modélisation statistique, validation expérimentale et formalisation',
    practiceTip: 'Vérifier les hypothèses sur un petit jeu de test avant de généraliser.',
    relatedDefaults: ['Artificial intelligence', 'Mathematics', 'Python', 'Algorithms'],
    flowMode: 'flow',
    codeLanguage: 'python',
    sampleCode: (title) =>
      `# Pipeline expérimental : ${title}\ndef evaluate_split(train_scores, val_scores):\n    gap = sum(train_scores) / len(train_scores) - sum(val_scores) / len(val_scores)\n    return round(gap, 4)`,
  },
  sys: {
    domainLabel: 'Systèmes & Architecture',
    angle: 'exécution bas niveau, gestion des ressources et robustesse logicielle',
    practiceTip: 'Observer l’état des ressources (mémoire, processus, dépendances) étape par étape.',
    relatedDefaults: ['Operating systems', 'Software engineering', 'Computer science', 'Databases'],
    flowMode: 'architecture',
    codeLanguage: 'bash',
    sampleCode: (title) =>
      `# Diagnostic système (${title})\nps -eo pid,ppid,%cpu,%mem,comm --sort=-%cpu | head -n 6`,
  },
}

// Applique l'élision française correcte (« d' » devant voyelle/h muet, « de » devant consonne)
function formatFrenchDe(label) {
  const clean = String(label || '').trim()
  if (!clean) {
    return ''
  }
  return /^[aeiouyàâäéèêëîïôöùûüÿœæh]/i.test(clean) ? `d'${clean}` : `de ${clean}`
}

// Construit un profil structuré déterministe pour tout sujet dynamique Open Library
function buildDynamicProfile(cleaned) {
  const normalized = normalizeAsciiLower(cleaned.classificationText || cleaned.raw)
  const hashValue = fnv1aHash(cleaned.slug || normalized)
  const { axis, matched: isInScope } = inferAxisForSubject(normalized, hashValue)
  const axisFocus = AXIS_FOCUS_MAP[axis.key] || AXIS_FOCUS_MAP.algo
  const title = cleaned.canonical
  const level = DYNAMIC_LEVELS[hashValue % DYNAMIC_LEVELS.length]
  const estimatedDuration = DYNAMIC_DURATIONS[(hashValue >>> 3) % DYNAMIC_DURATIONS.length]

  const qualifierClause = cleaned.qualifier
    ? ` (${cleaned.qualifier.toLowerCase()})`
    : ''

  const relatedTopics = axisFocus.relatedDefaults
    .filter((topic) => normalizeAsciiLower(topic) !== normalizeAsciiLower(title))
    .slice(0, 4)

  const diagramNodes = [
    {
      id: `${cleaned.slug}-dn-1`,
      title: 'Fondamentaux',
      role: 'Vocabulaire & Bases',
      description: `Pose les définitions indispensables et le rôle de ${title} dans son domaine.`,
      keywords: [title, axis.shortLabel, 'Définitions'],
      example: `Résumer en 3 phrases à quoi sert concrètement ${title}.`,
    },
    {
      id: `${cleaned.slug}-dn-2`,
      title: 'Architecture & Modèles',
      role: 'Structure interne',
      description: `Décrit comment ${title} organise les flux, données ou abstractions (${axisFocus.angle}).`,
      keywords: [axis.label, 'Modèle', 'Flux'],
      example: `Identifier les entrées, transformations et sorties du système étudié.`,
    },
    {
      id: `${cleaned.slug}-dn-3`,
      title: 'Mise en pratique',
      role: 'Application guidée',
      description: axisFocus.practiceTip,
      keywords: ['Cas pratique', 'Prototype', 'Tests'],
      example: `Tester un premier scénario simple puis un cas limite sur ${title}.`,
    },
    {
      id: `${cleaned.slug}-dn-4`,
      title: 'Évaluation & Pièges',
      role: 'Consolidation',
      description: `Permet d'éviter les contresens classiques et de préparer un contrôle ou projet.`,
      keywords: ['Quiz', 'Vigilance', 'Révision'],
      example: `Utiliser le bouton « Étudier ce sujet avec l'IA » pour un quiz ciblé.`,
    },
  ]

  const chapters = [
    {
      id: `${cleaned.slug}-ch-1`,
      order: 1,
      title: `Périmètre et définitions clés de « ${title} »`,
      duration: '20 min',
      definition: `« ${title} »${qualifierClause} regroupe les notions et pratiques rattachées à l’axe ${axis.label} (${axisFocus.angle}).`,
      explanation: `Avant d'aborder les détails avancés, il est essentiel de clarifier le vocabulaire exact de ${title}, les problèmes concrets qu'il résout et sa place dans l'écosystème ${axisFocus.domainLabel}.`,
      exampleTitle: `Repère d'usage de ${title}`,
      exampleType: 'case',
      exampleLanguage: 'text',
      exampleContent: `Sujet : ${title}\nAxe : ${axis.label} (${axisFocus.domainLabel})\nObjectif : relier la notion aux cas concrets de ${axisFocus.angle}.`,
      keyPoints: [
        `Situer ${title} dans la famille ${axisFocus.domainLabel}.`,
        'Distinguer les termes proches pour éviter toute confusion conceptuelle.',
        'Identifier les entrées attendues et résultats produits.',
      ],
    },
    {
      id: `${cleaned.slug}-ch-2`,
      order: 2,
      title: `Mécanismes internes et modélisation`,
      duration: '25 min',
      definition: `La maîtrise de ${title} repose sur la compréhension de ses mécanismes structurants : ${axisFocus.angle}.`,
      explanation: `En décomposant ${title} en étapes d'entrée, de transformation et de contrôle, on comprend comment les concepts de l'axe ${axis.label} assurent fiabilité, performance et clarté.`,
      exampleTitle: `Exemple minimal structuré autour de ${title}`,
      exampleType: 'code',
      exampleLanguage: axisFocus.codeLanguage || 'text',
      exampleContent: axisFocus.sampleCode(title),
      keyPoints: [
        `Relier ${title} aux invariants de l'axe ${axis.label}.`,
        'Isoler chaque étape pour pouvoir la tester indépendamment.',
        'Repérer les goulots d’étranglement ou contraintes mémoire/réseau.',
      ],
    },
    {
      id: `${cleaned.slug}-ch-3`,
      order: 3,
      title: `Application guidée et cas limites`,
      duration: '25 min',
      definition: `Mettre en pratique ${title} sur un prototype court permet de valider les hypothèses et de révéler les cas limites.`,
      explanation: `${axisFocus.practiceTip} Comparer ensuite une approche naïve avec une approche structurée met en évidence les gains de robustesse et de maintenabilité.`,
      exampleTitle: `Protocole d'expérimentation pour ${title}`,
      exampleType: 'case',
      exampleLanguage: 'text',
      exampleContent: `1. Construire un cas minimal avec données simples.\n2. Tester les bornes (vide, volume élevé, erreur d'entrée).\n3. Confrontation avec 1 ou 2 chapitres des ouvrages associés ci-dessous.`,
      keyPoints: [
        axisFocus.practiceTip,
        'Tester systématiquement les valeurs nulles, vides ou hors bornes.',
        'Documenter les décisions et compromis retenus.',
      ],
    },
    {
      id: `${cleaned.slug}-ch-4`,
      order: 4,
      title: `Consolidation, pièges fréquents et révision active`,
      duration: '15 min',
      definition: `Consolider ${title} exige de reformuler les concepts sans support puis de tester ses réflexes sur des questions ciblées.`,
      explanation: `Croiser lecture d'ouvrages Open Library, rappel actif via le mini-quiz et vérification sur le schéma interactif ancre durablement les notions de ${title} pour vos projets et examens.`,
      exampleTitle: `Plan de révision active en 3 cycles`,
      exampleType: 'case',
      exampleLanguage: 'text',
      exampleContent: `Cycle 1 : Lire la fiche mémo et reformuler la règle d'or à voix haute.\nCycle 2 : Réussir le mini-quiz sans consulter le cours.\nCycle 3 : Ouvrir l'Assistant IA (/quiz) pour approfondir un point faible.`,
      keyPoints: [
        `Vérifier les 3 pièges classiques liés à ${title}.`,
        'Enchaîner sur un sujet connexe pour élargir la maîtrise du domaine.',
        'Planifier une session Focus de 25 min si une notion reste floue.',
      ],
    },
  ]

  const flowDiagram = {
    title: `Chaîne méthodologique pour maîtriser « ${title} »`,
    subtitle: `Progression structurée dans l’axe ${axis.label} (${axisFocus.domainLabel})`,
    mode: axisFocus.flowMode || 'flow',
    steps: [
      {
        id: `${cleaned.slug}-fl-1`,
        stepLabel: 'Étape 1',
        title: 'Cadre & Vocabulaire',
        detail: `Définir le rôle exact de ${title} et son périmètre dans ${axisFocus.domainLabel}.`,
        metricTag: axis.shortLabel,
      },
      {
        id: `${cleaned.slug}-fl-2`,
        stepLabel: 'Étape 2',
        title: 'Modèle & Flux',
        detail: `Analyser ${axisFocus.angle}.`,
        metricTag: 'Architecture',
      },
      {
        id: `${cleaned.slug}-fl-3`,
        stepLabel: 'Étape 3',
        title: 'Prototype ciblé',
        detail: axisFocus.practiceTip,
        metricTag: 'Pratique',
      },
      {
        id: `${cleaned.slug}-fl-4`,
        stepLabel: 'Étape 4',
        title: 'Validation & Quiz',
        detail: `Contrôler les cas limites et ancrer ${title} par rappel actif.`,
        metricTag: 'Maîtrise',
      },
    ],
    comparisons: [
      {
        id: `${cleaned.slug}-cmp-1`,
        aspect: 'Apprentissage initial',
        naiveApproach: `Mémoriser ${title} de manière abstraite sans exemple concret`,
        structuredApproach: 'Relier définitions, schéma interactif et cas minimal testable',
      },
      {
        id: `${cleaned.slug}-cmp-2`,
        aspect: 'Gestion des erreurs',
        naiveApproach: 'Ne tester que le scénario nominal idéal',
        structuredApproach: 'Vérifier explicitement cas limites, entrées invalides et repli',
      },
      {
        id: `${cleaned.slug}-cmp-3`,
        aspect: 'Consolidation',
        naiveApproach: 'Relire passivement ses notes sans évaluation',
        structuredApproach: 'Rappel actif via mini-quiz, fiche mémo et ouvrages de référence',
      },
    ],
  }

  const interactiveScenario = {
    title: `Simulation guidée : explorer « ${title} » en 4 étapes`,
    prompt: `Clique sur chaque nœud du schéma pour suivre l’appropriation complète de ${title}.`,
    steps: [
      {
        id: `${cleaned.slug}-sim-1`,
        nodeId: diagramNodes[0].id,
        actionLabel: '1. Poser les fondations',
        inputState: `Sujet brut : « ${cleaned.raw || title} »`,
        outputState: `Définitions claires + rattachement à l'axe ${axis.label}`,
        explanation: `Clarifier le vocabulaire de ${title} évite les contresens dès le départ.`,
      },
      {
        id: `${cleaned.slug}-sim-2`,
        nodeId: diagramNodes[1].id,
        actionLabel: '2. Modéliser le fonctionnement',
        inputState: `Concepts clés de ${title}`,
        outputState: `Flux structuré (${axisFocus.angle})`,
        explanation: `On relie ${title} aux principes fondamentaux du domaine ${axisFocus.domainLabel}.`,
      },
      {
        id: `${cleaned.slug}-sim-3`,
        nodeId: diagramNodes[2].id,
        actionLabel: '3. Expérimenter un cas réel',
        inputState: 'Cas minimal + jeu de test',
        outputState: 'Comportement vérifié sur cas nominal et cas limites',
        explanation: axisFocus.practiceTip,
      },
      {
        id: `${cleaned.slug}-sim-4`,
        nodeId: diagramNodes[3].id,
        actionLabel: '4. Valider et ancrer',
        inputState: 'Notions pratiquées',
        outputState: 'Quiz réussi + fiche mémo assimilée',
        explanation: `Le contrôle final confirme que ${title} est prêt pour vos révisions ou projets.`,
      },
    ],
  }

  const topicCorrectIdx = hashValue % 4
  const topicOptionsRaw = [
    `Maîtriser le vocabulaire, pratiquer (${axisFocus.angle}) et valider sur un cas concret`,
    `Ignorer les cas limites et sauter directement aux optimisations avancées`,
    `Apprendre uniquement par cœur sans consulter d’exemple ni de test`,
    `Mélanger toutes les responsabilités sans contrat ni séparation claire`,
  ]
  const topicOptions = topicOptionsRaw.map((_, idx) => {
    if (idx === topicCorrectIdx) {
      return topicOptionsRaw[0]
    }
    if (idx === 0) {
      return topicOptionsRaw[topicCorrectIdx]
    }
    return topicOptionsRaw[idx]
  })

  const axisQuestions = FLASH_QUIZ_BANK.filter((q) => q.axisKey === axis.key)
    .slice(0, 3)
    .map((q, idx) => ({
      id: `${cleaned.slug}-mq-${idx + 2}`,
      question: q.question,
      options: q.options.slice(),
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    }))

  const miniQuiz = [
    {
      id: `${cleaned.slug}-mq-1`,
      question: `Quelle démarche permet d’assimiler solidement « ${title} » dans l’axe ${axis.label} ?`,
      options: topicOptions,
      correctIndex: topicCorrectIdx,
      explanation: `Relier définitions claires, modélisation (${axisFocus.angle}) et mise en pratique vérifiée garantit une maîtrise durable.`,
    },
    ...axisQuestions,
  ]

  const memoCard = {
    title: `Mémo Express · ${title}`,
    goldenRule: `Ancre « ${title} » dans l’axe ${axis.label} en combinant définition précise, cas concret et contrôle des cas limites.`,
    items: [
      { id: `${cleaned.slug}-mm-1`, label: 'Axe principal', value: `${axis.label} · ${axisFocus.domainLabel}` },
      { id: `${cleaned.slug}-mm-2`, label: 'Focus technique', value: axisFocus.angle },
      { id: `${cleaned.slug}-mm-3`, label: 'Action pratique', value: axisFocus.practiceTip },
      { id: `${cleaned.slug}-mm-4`, label: 'Requête catalogue', value: cleaned.searchTerms || title },
    ],
    checklist: [
      `Puis-je définir « ${title} » avec mes propres mots en 2 phrases ?`,
      `Ai-je relié ce sujet aux principes de l’axe ${axis.label} ?`,
      'Ai-je testé un exemple concret et vérifié au moins un cas limite ?',
      'Ai-je complété le mini-quiz et exploré un ouvrage associé ?',
    ],
  }

  return {
    rawSubject: cleaned.raw || title,
    slug: cleaned.slug,
    displayTitle: title,
    subtitle: `${axisFocus.domainLabel} · Fiche générée pour explorer « ${title} »`,
    qualifier: cleaned.qualifier,
    domainLabel: axisFocus.domainLabel,
    axisId: axis.key,
    axisLabel: axis.label,
    isCurated: false,
    // Sujet hors des domaines informatiques couverts : pas de fiche de cours inventée
    isOffTopic: !isInScope,
    summary: `« ${title} »${qualifierClause} s'inscrit dans l'axe ${axis.label} (${axisFocus.angle}). Cette fiche synthétise les repères essentiels pour relier la théorie aux ouvrages de référence du catalogue Open Library et préparer tes révisions.`,
    level,
    estimatedDuration,
    keyConcepts: [
      {
        id: `${cleaned.slug}-kc-1`,
        term: `Fondements de ${title}`,
        summary: `Identifier les définitions, le vocabulaire exact et les problèmes résolus par ${title}.`,
      },
      {
        id: `${cleaned.slug}-kc-2`,
        term: `Modèles & Mécanismes`,
        summary: `Relier ${title} aux principes ${formatFrenchDe(axis.label.toLowerCase())} (${axisFocus.angle}).`,
      },
      {
        id: `${cleaned.slug}-kc-3`,
        term: 'Mise en œuvre pratique',
        summary: axisFocus.practiceTip,
      },
      {
        id: `${cleaned.slug}-kc-4`,
        term: 'Contrôle & Cas limites',
        summary: `Repérer les erreurs fréquentes et valider chaque étape par des exemples concrets.`,
      },
    ],
    studySteps: [
      {
        id: `${cleaned.slug}-st-1`,
        title: `Cerner le périmètre et le vocabulaire de « ${title} »`,
        detail: `Lister les notions de base et situer le sujet dans l'axe ${axis.label}.`,
      },
      {
        id: `${cleaned.slug}-st-2`,
        title: 'Consulter un ouvrage structuré dans les ressources associées',
        detail: 'Comparer les sommaires de 1 ou 2 livres ci-dessous pour repérer les chapitres clés.',
      },
      {
        id: `${cleaned.slug}-st-3`,
        title: 'Construire un exemple minimal reproductible',
        detail: axisFocus.practiceTip,
      },
      {
        id: `${cleaned.slug}-st-4`,
        title: 'Valider sa maîtrise avec l’Assistant IA',
        detail: 'Générer un mini-quiz de 3 questions et reformuler les points difficiles.',
      },
    ],
    pitfalls: [
      `Aborder « ${title} » de façon purement théorique sans réaliser de court exercice d'application.`,
      `Négliger le contexte du descripteur Open Library (« ${cleaned.raw || title} ») lors de la recherche bibliographique.`,
      `Passer trop vite aux cas avancés avant d'avoir vérifié les bases de l'axe ${axis.label}.`,
    ],
    diagramNodes,
    relatedTopics,
    searchQuery: cleaned.searchTerms || title,
    fallbackQuery: cleaned.fallbackKeyword || axis.domainQuery,
    aiPrompt: `/expliquer Les concepts essentiels, le fonctionnement et un exemple concret autour de « ${title} »`,
    chapters,
    flowDiagram,
    interactiveScenario,
    miniQuiz,
    memoCard,
  }
}

// Résout un sujet brut (connu ou dynamique) vers un profil complet toujours exploitable
export function resolveSubjectProfile(rawSubject, options = {}) {
  const { theme = 'dark', language = 'fr' } =
    typeof options === 'string' ? { theme: options } : options || {}
  const cleaned = cleanSubjectLabel(rawSubject, language)
  const rawLower = normalizeAsciiLower(cleaned.raw)
  const canonicalLower = normalizeAsciiLower(cleaned.canonical)
  const slugCandidate = cleaned.slug

  const matchedKey =
    SUBJECT_ALIAS_MAP.get(rawLower) ||
    SUBJECT_ALIAS_MAP.get(canonicalLower) ||
    SUBJECT_ALIAS_MAP.get(slugCandidate) ||
    (Object.hasOwn(CURATED_SUBJECTS, slugCandidate) ? slugCandidate : '')

  if (matchedKey && Object.hasOwn(CURATED_SUBJECTS, matchedKey)) {
    const base = CURATED_SUBJECTS[matchedKey]
    const axisObj = COMPETENCY_AXES.find((a) => a.key === base.axisId) || COMPETENCY_AXES[0]
    const profile = {
      ...base,
      axisLabel: axisObj.label,
      rawSubject: cleaned.raw || base.displayTitle,
      qualifier: cleaned.qualifier || '',
      isCurated: true,
      aiPrompt: `/expliquer Les concepts clés de « ${base.displayTitle} » (${base.domainLabel}) avec un exemple concret et 2 points de vigilance`,
    }
    return {
      ...profile,
      visualGallery: buildSubjectVisualGallery(profile, { theme, language }),
    }
  }

  const dynamicProfile = buildDynamicProfile(cleaned)
  return {
    ...dynamicProfile,
    visualGallery: buildSubjectVisualGallery(dynamicProfile, { theme, language }),
  }
}

// Découpe un titre en 1 à 2 lignes sûres pour l'affichage dans le SVG 800x500
function splitSvgTitleLines(title, maxLineLen = 19) {
  const lines = wrapSvgLines(title, maxLineLen, 2)
  if (lines.length === 0) {
    return ['Sujet SkillUp']
  }
  return lines
}

function getSvgPalette(theme = 'dark') {
  if (theme === 'light') {
    return {
      bgStart: '#FFFFFF',
      bgEnd: '#F2F4F8',
      frameStroke: 'rgba(32,35,42,0.14)',
      gridLine: 'rgba(32,35,42,0.08)',
      titlePrimary: '#20232A',
      titleSecondary: '#C64B18',
      mutedText: '#595E6A',
      accent: '#E85A1E',
      accentSoft: '#C64B18',
      accentInk: '#8F3511',
      mint: '#167A5B',
      mintInk: '#116148',
      amber: '#946000',
      amberInk: '#734A00',
      panelFill: '#F7F8FB',
      panelHeadFill: '#EDF0F6',
      panelInnerFill: '#FFFFFF',
      panelStroke: 'rgba(32,35,42,0.14)',
      barNeutral: 'rgba(32,35,42,0.14)',
      barNeutralLight: 'rgba(32,35,42,0.08)',
      badgeBg: 'rgba(255,107,44,0.12)',
      badgeStroke: 'rgba(198,75,24,0.4)',
      mintBadgeBg: 'rgba(22,122,91,0.1)',
      mintBadgeStroke: 'rgba(22,122,91,0.36)',
      amberBadgeBg: 'rgba(148,96,0,0.1)',
      amberBadgeStroke: 'rgba(148,96,0,0.36)',
      footerBannerBg: 'rgba(255,107,44,0.08)',
      footerBannerStroke: 'rgba(198,75,24,0.28)',
      trackBg: 'rgba(32,35,42,0.1)',
    }
  }
  return {
    bgStart: '#0E1016',
    bgEnd: '#07080A',
    frameStroke: 'rgba(255,255,255,0.12)',
    gridLine: 'rgba(255,255,255,0.06)',
    titlePrimary: '#F4F5F7',
    titleSecondary: '#FF9A5E',
    mutedText: '#A6A8AF',
    accent: '#FF6B2C',
    accentSoft: '#FF9A5E',
    accentInk: '#FFB089',
    mint: '#8FE6C9',
    mintInk: '#8FE6C9',
    amber: '#FFC970',
    amberInk: '#FFC970',
    panelFill: '#11131A',
    panelHeadFill: '#181B24',
    panelInnerFill: '#12141C',
    panelStroke: 'rgba(255,255,255,0.12)',
    barNeutral: 'rgba(244,245,247,0.14)',
    barNeutralLight: 'rgba(244,245,247,0.06)',
    badgeBg: 'rgba(255,107,44,0.18)',
    badgeStroke: 'rgba(255,154,94,0.45)',
    mintBadgeBg: 'rgba(143,230,201,0.14)',
    mintBadgeStroke: 'rgba(143,230,201,0.4)',
    amberBadgeBg: 'rgba(255,201,112,0.16)',
    amberBadgeStroke: 'rgba(255,201,112,0.45)',
    footerBannerBg: 'rgba(255,107,44,0.1)',
    footerBannerStroke: 'rgba(255,154,94,0.3)',
    trackBg: 'rgba(255,255,255,0.1)',
  }
}

// Construit le motif visuel vectoriel droit selon l'axe du sujet (zéro rouge, zéro balise interdite)
function buildAxisVisualGeometry(axisId, seed, palette) {
  if (axisId === 'web') {
    return [
      `<rect x="470" y="102" width="270" height="218" rx="18" fill="${palette.panelFill}" stroke="${palette.badgeStroke}" stroke-width="1.5" />`,
      `<rect x="470" y="102" width="270" height="36" rx="18" fill="${palette.panelHeadFill}" />`,
      `<circle cx="494" cy="120" r="5" fill="${palette.accent}" />`,
      `<circle cx="512" cy="120" r="5" fill="${palette.amber}" />`,
      `<circle cx="530" cy="120" r="5" fill="${palette.mint}" />`,
      `<rect x="492" y="156" width="128" height="58" rx="12" fill="${palette.badgeBg}" stroke="${palette.accentSoft}" stroke-width="1.2" />`,
      `<rect x="632" y="156" width="86" height="58" rx="12" fill="${palette.mintBadgeBg}" stroke="${palette.mint}" stroke-width="1.2" />`,
      `<rect x="492" y="228" width="226" height="22" rx="8" fill="${palette.barNeutral}" />`,
      `<rect x="492" y="262" width="174" height="16" rx="8" fill="${palette.barNeutralLight}" />`,
      `<rect x="492" y="288" width="112" height="14" rx="7" fill="${palette.accent}" opacity="0.85" />`,
    ].join('')
  }

  if (axisId === 'db') {
    return [
      `<ellipse cx="605" cy="132" rx="108" ry="26" fill="${palette.panelHeadFill}" stroke="${palette.accentSoft}" stroke-width="1.6" />`,
      `<path d="M497 132 V198 C497 212 545 224 605 224 C665 224 713 212 713 198 V132" fill="${palette.panelInnerFill}" stroke="${palette.badgeStroke}" stroke-width="1.5" />`,
      `<ellipse cx="605" cy="198" rx="108" ry="24" fill="none" stroke="${palette.mint}" stroke-opacity="0.55" stroke-width="1.4" />`,
      `<path d="M497 198 V264 C497 278 545 290 605 290 C665 290 713 278 713 264 V198" fill="${palette.panelFill}" stroke="${palette.mintBadgeStroke}" stroke-width="1.5" />`,
      `<circle cx="534" cy="166" r="5" fill="${palette.accent}" />`,
      `<rect x="550" y="161" width="124" height="10" rx="5" fill="${palette.barNeutral}" />`,
      `<circle cx="534" cy="234" r="5" fill="${palette.mint}" />`,
      `<rect x="550" y="229" width="104" height="10" rx="5" fill="${palette.mintBadgeBg}" />`,
    ].join('')
  }

  if (axisId === 'net') {
    return [
      `<line x1="605" y1="210" x2="514" y2="138" stroke="${palette.accentSoft}" stroke-width="2" stroke-dasharray="5 4" />`,
      `<line x1="605" y1="210" x2="698" y2="138" stroke="${palette.mint}" stroke-width="2" />`,
      `<line x1="605" y1="210" x2="514" y2="282" stroke="${palette.amber}" stroke-width="2" />`,
      `<line x1="605" y1="210" x2="698" y2="282" stroke="${palette.accentSoft}" stroke-width="2" stroke-dasharray="5 4" />`,
      `<circle cx="605" cy="210" r="36" fill="${palette.panelHeadFill}" stroke="${palette.accent}" stroke-width="2.2" />`,
      `<circle cx="605" cy="210" r="14" fill="${palette.accent}" />`,
      `<circle cx="514" cy="138" r="20" fill="${palette.panelInnerFill}" stroke="${palette.accentSoft}" stroke-width="1.6" />`,
      `<circle cx="698" cy="138" r="20" fill="${palette.panelInnerFill}" stroke="${palette.mint}" stroke-width="1.6" />`,
      `<circle cx="514" cy="282" r="20" fill="${palette.panelInnerFill}" stroke="${palette.amber}" stroke-width="1.6" />`,
      `<circle cx="698" cy="282" r="20" fill="${palette.panelInnerFill}" stroke="${palette.accentInk}" stroke-width="1.6" />`,
    ].join('')
  }

  if (axisId === 'ai') {
    const layersX = [505, 605, 705]
    const nodesY = [132, 208, 284]
    const edges = []
    for (const y1 of nodesY) {
      for (const y2 of nodesY) {
        edges[edges.length] = `<line x1="${layersX[0]}" y1="${y1}" x2="${layersX[1]}" y2="${y2}" stroke="${palette.accentSoft}" stroke-opacity="0.38" stroke-width="1.4" />`
        edges[edges.length] = `<line x1="${layersX[1]}" y1="${y1}" x2="${layersX[2]}" y2="${y2}" stroke="${palette.mint}" stroke-opacity="0.38" stroke-width="1.4" />`
      }
    }
    const nodes = []
    layersX.forEach((xPos, colIdx) => {
      nodesY.forEach((yPos, rowIdx) => {
        const fill = colIdx === 1 ? palette.accent : colIdx === 2 ? palette.mint : palette.amber
        const radius = (seed + colIdx + rowIdx) % 2 === 0 ? 13 : 11
        nodes[nodes.length] = `<circle cx="${xPos}" cy="${yPos}" r="${radius}" fill="${palette.panelInnerFill}" stroke="${fill}" stroke-width="2.2" />`
      })
    })
    return edges.concat(nodes).join('')
  }

  if (axisId === 'sys') {
    return [
      `<rect x="488" y="108" width="234" height="50" rx="12" fill="${palette.panelHeadFill}" stroke="${palette.accent}" stroke-width="1.6" />`,
      `<rect x="488" y="176" width="234" height="50" rx="12" fill="${palette.panelInnerFill}" stroke="${palette.mint}" stroke-width="1.6" />`,
      `<rect x="488" y="244" width="234" height="50" rx="12" fill="${palette.panelFill}" stroke="${palette.amber}" stroke-width="1.6" />`,
      `<circle cx="516" cy="133" r="6" fill="${palette.accent}" />`,
      `<rect x="534" y="128" width="118" height="10" rx="5" fill="${palette.barNeutral}" />`,
      `<circle cx="516" cy="201" r="6" fill="${palette.mint}" />`,
      `<rect x="534" y="196" width="144" height="10" rx="5" fill="${palette.mintBadgeBg}" />`,
      `<circle cx="516" cy="269" r="6" fill="${palette.amber}" />`,
      `<rect x="534" y="264" width="96" height="10" rx="5" fill="${palette.amberBadgeBg}" />`,
    ].join('')
  }

  // Défaut ('algo') : graphe orienté & arbre algorithmique
  return [
    `<path d="M605 124 L526 196 M605 124 L684 196 M526 196 L490 278 M526 196 L568 278 M684 196 L646 278 M684 196 L722 278" stroke="${palette.accentSoft}" stroke-opacity="0.58" stroke-width="2" />`,
    `<circle cx="605" cy="124" r="24" fill="${palette.panelHeadFill}" stroke="${palette.accent}" stroke-width="2.4" />`,
    `<circle cx="526" cy="196" r="20" fill="${palette.panelInnerFill}" stroke="${palette.mint}" stroke-width="2" />`,
    `<circle cx="684" cy="196" r="20" fill="${palette.panelInnerFill}" stroke="${palette.amber}" stroke-width="2" />`,
    `<circle cx="490" cy="278" r="14" fill="${palette.panelFill}" stroke="${palette.accentSoft}" stroke-width="1.6" />`,
    `<circle cx="568" cy="278" r="14" fill="${palette.panelFill}" stroke="${palette.mint}" stroke-width="1.6" />`,
    `<circle cx="646" cy="278" r="14" fill="${palette.panelFill}" stroke="${palette.amber}" stroke-width="1.6" />`,
    `<circle cx="722" cy="278" r="14" fill="${palette.panelFill}" stroke="${palette.accentInk}" stroke-width="1.6" />`,
  ].join('')
}

// Construit une illustration vectorielle 800x500 sécurisée (zéro rouge, zéro balise interdite)
export function buildSubjectIllustrationSvg(profile, options = {}) {
  const { theme = 'dark', language = 'fr' } =
    typeof options === 'string' ? { theme: options } : options || {}
  const isRtl = language === 'ar'
  const textDir = isRtl ? 'rtl' : 'ltr'
  const bidiMode = isRtl ? 'embed' : 'plaintext'
  const palette = getSvgPalette(theme)
  const safeProfile = profile || resolveSubjectProfile('', { theme, language })
  const seed = fnv1aHash(safeProfile.slug || safeProfile.displayTitle)
  const translatedTitle = translateText(safeProfile.displayTitle || 'Sujet informatique', language)
  const titleLines = splitSvgTitleLines(
    translatedTitle || translateText('Sujet SkillUp', language),
    19,
  )
  const rawDomainLabel = stripLoneSurrogates(
    translateText(safeProfile.domainLabel || 'Informatique', language),
  ).trim()
  const domainCodePoints = Array.from(rawDomainLabel)
  const truncatedDomain =
    domainCodePoints.length > 38
      ? `${domainCodePoints.slice(0, 37).join('')}…`
      : rawDomainLabel
  const domainPillWidth = Math.max(
    236,
    Math.min(384, 40 + Array.from(truncatedDomain).length * 9),
  )
  const domainText = escapeXml(truncatedDomain)
  const levelLabel = translateText('Niveau', language)
  const durationLabel = translateText('Durée', language)
  const levelText = escapeXml(translateText(safeProfile.level || 'Fondamental', language))
  const durationText = escapeXml(translateText(safeProfile.estimatedDuration || '6 h', language))
  const brandBadge = escapeXml(translateText('SKILLUP · FICHE SUJET', language))
  const rawSub = safeProfile.qualifier || safeProfile.subtitle || ''
  const subLines = wrapSvgLines(rawSub ? translateText(rawSub, language) : '', 42, 2)

  const keywords = (safeProfile.keyConcepts || [])
    .slice(0, 3)
    .map((kc) => ellipsisSlice(translateText(String(kc.term || ''), language), 14))
    .filter(Boolean)

  const chipsSvg = keywords
    .map((kw, idx) => {
      const chipX = 48 + idx * 132
      const accentColor = idx === 1 ? palette.mint : idx === 2 ? palette.amber : palette.accentSoft
      return [
        `<rect x="${chipX}" y="388" width="124" height="34" rx="17" fill="${palette.panelInnerFill}" stroke="${accentColor}" stroke-opacity="0.55" stroke-width="1.2" />`,
        `<text x="${chipX + 62}" y="410" text-anchor="middle" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.titlePrimary}" font-family="Urbanist, system-ui, sans-serif" font-size="13" font-weight="600">${escapeXml(kw)}</text>`,
      ].join('')
    })
    .join('')

  const leftColTextX = isRtl ? 420 : 48
  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="${leftColTextX}" y="${178 + idx * 44}" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${idx === 0 ? palette.titlePrimary : palette.titleSecondary}" font-family="Urbanist, system-ui, sans-serif" font-size="34" font-weight="800">${escapeXml(line)}</text>`,
    )
    .join('')

  const subtitleY = 178 + titleLines.length * 44 + 8
  const subSvg = subLines
    .map(
      (line, idx) =>
        `<text x="${leftColTextX}" y="${subtitleY + idx * 20}" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="15" font-weight="500">${escapeXml(line)}</text>`,
    )
    .join('')
  const metricsY = subtitleY + (subLines.length > 1 ? 54 : subLines.length === 1 ? 38 : 0)
  const geometrySvg = buildAxisVisualGeometry(safeProfile.axisId, seed, palette)

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500"${isRtl ? ' dir="rtl"' : ''}>`,
    '<defs>',
    '<linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
    `<stop offset="0%" stop-color="${palette.bgStart}" />`,
    `<stop offset="100%" stop-color="${palette.bgEnd}" />`,
    '</linearGradient>',
    '<radialGradient id="orangeGlow" cx="78%" cy="22%" r="55%">',
    `<stop offset="0%" stop-color="#FF6B2C" stop-opacity="${theme === 'light' ? '0.14' : '0.28'}" />`,
    '<stop offset="100%" stop-color="#FF6B2C" stop-opacity="0" />',
    '</radialGradient>',
    '<radialGradient id="mintGlow" cx="18%" cy="84%" r="45%">',
    `<stop offset="0%" stop-color="${palette.mint}" stop-opacity="${theme === 'light' ? '0.1' : '0.16'}" />`,
    `<stop offset="100%" stop-color="${palette.mint}" stop-opacity="0" />`,
    '</radialGradient>',
    '</defs>',
    '<rect width="800" height="500" rx="24" fill="url(#bgGrad)" />',
    '<rect width="800" height="500" rx="24" fill="url(#orangeGlow)" />',
    '<rect width="800" height="500" rx="24" fill="url(#mintGlow)" />',
    `<rect x="18" y="18" width="764" height="464" rx="20" fill="none" stroke="${palette.frameStroke}" stroke-width="1" />`,
    // Grille discrète de fond
    `<path d="M440 48 V452 M48 352 H752" stroke="${palette.gridLine}" stroke-width="1" />`,
    // Badge domaine en haut à gauche
    `<rect x="48" y="48" width="${domainPillWidth}" height="32" rx="16" fill="${palette.badgeBg}" stroke="${palette.badgeStroke}" stroke-width="1.2" />`,
    `<text x="${48 + domainPillWidth / 2}" y="69" text-anchor="middle" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.accentInk}" font-family="Urbanist, system-ui, sans-serif" font-size="13" font-weight="700">${domainText}</text>`,
    // Repère marque haut droite
    `<text x="752" y="68" text-anchor="${isRtl ? 'start' : 'end'}" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="12" font-weight="700">${brandBadge}</text>`,
    // Titre bicolore
    titleSvg,
    subSvg,
    // Métriques synthétiques
    `<text x="${leftColTextX}" y="${metricsY}" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mintInk}" font-family="Urbanist, system-ui, sans-serif" font-size="13" font-weight="700">${escapeXml(levelLabel)} : ${levelText}  ·  ${escapeXml(durationLabel)} : ${durationText}</text>`,
    // Géométrie thématique à droite
    geometrySvg,
    // Mots-clés en pied de carte
    chipsSvg,
    `<rect x="520" y="399" width="232" height="10" rx="5" fill="${palette.trackBg}" />`,
    `<rect x="520" y="399" width="154" height="10" rx="5" fill="${palette.accent}" />`,
    '</svg>',
  ].join('')
}

// Assainit un SVG via DOMParser côté navigateur, avec repli regex sûr hors DOM (ex. tests Node)
function sanitizeSvgForGallery(rawSvg) {
  if (typeof rawSvg !== 'string' || !rawSvg.trim()) {
    return ''
  }
  const cleanRaw = stripLoneSurrogates(rawSvg)
  if (typeof DOMParser !== 'undefined' && typeof XMLSerializer !== 'undefined') {
    return sanitizeSvgMarkup(cleanRaw)
  }
  const start = cleanRaw.search(/<svg[\s>]/i)
  const end = cleanRaw.toLowerCase().lastIndexOf('</svg>')
  if (start === -1 || end === -1 || end <= start) {
    return ''
  }
  return cleanRaw
    .slice(start, end + 6)
    .replace(/<(script|foreignobject|iframe|object|embed|style|animate|set)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
}

// Planche 2 (800x500) : Diagramme visuel de flux / architecture en 4 étapes connectées
function buildFlowPlateSvg(profile, options = {}) {
  const { theme = 'dark', language = 'fr' } = options || {}
  const isRtl = language === 'ar'
  const textDir = isRtl ? 'rtl' : 'ltr'
  const bidiMode = isRtl ? 'embed' : 'plaintext'
  const palette = getSvgPalette(theme)
  const safeProfile = profile || {}
  const titleText = escapeXml(
    ellipsisSlice(translateText(safeProfile.displayTitle || 'Sujet SkillUp', language), 34),
  )
  const flowTitle = escapeXml(
    ellipsisSlice(translateText(safeProfile.flowDiagram?.title || 'Architecture & Flux', language), 54),
  )
  const flowBadge = escapeXml(translateText('SCHÉMA DE FLUX · COURS', language))
  const footerFlowLine = escapeXml(
    translateText(
      'Parcours logique : entrée structurée → traitement maîtrisé → contrôle qualité → résultat fiable',
      language,
    ),
  )
  const rawSteps = Array.isArray(safeProfile.flowDiagram?.steps) && safeProfile.flowDiagram.steps.length > 0
    ? safeProfile.flowDiagram.steps.slice(0, 4)
    : (safeProfile.diagramNodes || []).slice(0, 4).map((node, idx) => ({
        stepLabel: translateText(`Étape ${idx + 1}`, language),
        title: node.title,
        detail: node.role,
        metricTag: node.keywords?.[0] || 'Repère',
      }))

  const accents = [palette.accent, palette.mint, palette.amber, palette.accentSoft]
  const textAccents = [palette.accentInk, palette.mintInk, palette.amberInk, palette.accentInk]
  const boxesSvg = rawSteps
    .map((step, idx) => {
      const boxX = 44 + idx * 182
      const boxTextX = isRtl ? boxX + 152 : boxX + 14
      const stepBadgeW = 108
      const stepBadgeX = isRtl ? boxX + 152 - stepBadgeW : boxX + 14
      const stepBadgeTextX = stepBadgeX + stepBadgeW / 2
      const accent = accents[idx % accents.length]
      const textAccent = textAccents[idx % textAccents.length]
      const label = escapeXml(
        ellipsisSlice(translateText(step.stepLabel || `Étape ${idx + 1}`, language), 16),
      )
      const stepTitleLines = wrapSvgLines(translateText(step.title || '', language), 16, 2)
      const stepTitleSvg = stepTitleLines
        .map(
          (line, lineIdx) =>
            `<text x="${boxTextX}" y="${212 + lineIdx * 17}" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.titlePrimary}" font-family="Urbanist, system-ui, sans-serif" font-size="14" font-weight="700">${escapeXml(line)}</text>`,
        )
        .join('')
      const tag = escapeXml(ellipsisSlice(translateText(step.metricTag || '', language), 18))
      const detailLines = wrapSvgLines(translateText(step.detail || '', language), 19, 3)
      const detailBaseY = stepTitleLines.length > 1 ? 252 : 244
      const detailSvg = detailLines
        .map(
          (line, lineIdx) =>
            `<text x="${boxTextX}" y="${detailBaseY + lineIdx * 16}" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="12" font-weight="500">${escapeXml(line)}</text>`,
        )
        .join('')
      const arrowSvg =
        idx < rawSteps.length - 1
          ? `<path d="M${boxX + 168} 252 H${boxX + 182}" stroke="${palette.accentSoft}" stroke-width="2.2" /><circle cx="${boxX + 178}" cy="252" r="3.5" fill="${palette.accent}" />`
          : ''

      return [
        `<rect x="${boxX}" y="148" width="166" height="214" rx="18" fill="${palette.panelInnerFill}" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.5" />`,
        `<rect x="${stepBadgeX}" y="166" width="${stepBadgeW}" height="24" rx="12" fill="${accent}" fill-opacity="0.14" />`,
        `<text x="${stepBadgeTextX}" y="182" text-anchor="middle" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${textAccent}" font-family="Urbanist, system-ui, sans-serif" font-size="11" font-weight="700">${label}</text>`,
        stepTitleSvg,
        detailSvg,
        `<rect x="${boxX + 14}" y="316" width="138" height="28" rx="10" fill="${palette.barNeutralLight}" stroke="${palette.panelStroke}" stroke-width="1" />`,
        `<text x="${boxX + 83}" y="334" text-anchor="middle" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mintInk}" font-family="Urbanist, system-ui, sans-serif" font-size="11" font-weight="700">${tag}</text>`,
        arrowSvg,
      ].join('')
    })
    .join('')

  const headerTextX = isRtl ? 756 : 44
  const footerTextX = isRtl ? 736 : 64

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500"${isRtl ? ' dir="rtl"' : ''}>`,
    '<defs>',
    '<linearGradient id="flowBg" x1="0%" y1="0%" x2="100%" y2="100%">',
    `<stop offset="0%" stop-color="${palette.bgStart}" />`,
    `<stop offset="100%" stop-color="${palette.bgEnd}" />`,
    '</linearGradient>',
    '</defs>',
    '<rect width="800" height="500" rx="24" fill="url(#flowBg)" />',
    `<rect x="18" y="18" width="764" height="464" rx="20" fill="none" stroke="${palette.frameStroke}" stroke-width="1" />`,
    `<rect x="44" y="44" width="196" height="30" rx="15" fill="${palette.mintBadgeBg}" stroke="${palette.mintBadgeStroke}" stroke-width="1.2" />`,
    `<text x="142" y="63" text-anchor="middle" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mintInk}" font-family="Urbanist, system-ui, sans-serif" font-size="12" font-weight="700">${flowBadge}</text>`,
    `<text x="756" y="63" text-anchor="end" direction="ltr" unicode-bidi="plaintext" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="12" font-weight="700">SKILLUP</text>`,
    `<text x="${headerTextX}" y="106" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.titlePrimary}" font-family="Urbanist, system-ui, sans-serif" font-size="24" font-weight="800">${titleText}</text>`,
    `<text x="${headerTextX}" y="130" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="13" font-weight="500">${flowTitle}</text>`,
    boxesSvg,
    `<rect x="44" y="408" width="712" height="44" rx="14" fill="${palette.footerBannerBg}" stroke="${palette.footerBannerStroke}" stroke-width="1" />`,
    `<text x="${footerTextX}" y="435" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.accentInk}" font-family="Urbanist, system-ui, sans-serif" font-size="13" font-weight="600">${footerFlowLine}</text>`,
    '</svg>',
  ].join('')
}

// Planche 3 (800x500) : Feuille de route et repères de maîtrise
function buildRoadmapPlateSvg(profile, options = {}) {
  const { theme = 'dark', language = 'fr' } = options || {}
  const isRtl = language === 'ar'
  const textDir = isRtl ? 'rtl' : 'ltr'
  const bidiMode = isRtl ? 'embed' : 'plaintext'
  const palette = getSvgPalette(theme)
  const safeProfile = profile || {}
  const titleText = escapeXml(
    ellipsisSlice(translateText(safeProfile.displayTitle || 'Sujet SkillUp', language), 34),
  )
  const rawGoldenRule = safeProfile.memoCard?.goldenRule || safeProfile.subtitle || ''
  const goldenRule = escapeXml(
    ellipsisSlice(rawGoldenRule ? translateText(rawGoldenRule, language) : '', 74),
  )
  const roadmapBadge = escapeXml(translateText('REPÈRES & FEUILLE DE ROUTE', language))
  const footerRoadmap = escapeXml(
    translateText('4 piliers structurés · Quiz de validation · Fiche mémo synthétique', language),
  )
  const concepts = (safeProfile.keyConcepts || []).slice(0, 4)
  const accents = [palette.accent, palette.mint, palette.amber, palette.accentSoft]
  const textAccents = [palette.accentInk, palette.mintInk, palette.amberInk, palette.accentInk]

  const cardsSvg = concepts
    .map((concept, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const cardX = 44 + col * 364
      const cardY = 148 + row * 124
      const accent = accents[idx % accents.length]
      const textAccent = textAccents[idx % textAccents.length]
      const term = escapeXml(
        ellipsisSlice(translateText(concept.term || `Concept ${idx + 1}`, language), 28),
      )
      const summaryLines = wrapSvgLines(translateText(concept.summary || '', language), 42, 2)
      const circleCx = isRtl ? cardX + 318 : cardX + 30
      const termX = isRtl ? cardX + 292 : cardX + 56
      const summaryX = isRtl ? cardX + 326 : cardX + 22
      const summarySvg = summaryLines
        .map(
          (line, lineIdx) =>
            `<text x="${summaryX}" y="${cardY + 68 + lineIdx * 18}" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="12" font-weight="500">${escapeXml(line)}</text>`,
        )
        .join('')

      return [
        `<rect x="${cardX}" y="${cardY}" width="348" height="106" rx="16" fill="${palette.panelInnerFill}" stroke="${palette.panelStroke}" stroke-width="1.2" />`,
        `<circle cx="${circleCx}" cy="${cardY + 34}" r="14" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="1.4" />`,
        `<text x="${circleCx}" y="${cardY + 39}" text-anchor="middle" direction="ltr" fill="${textAccent}" font-family="Urbanist, system-ui, sans-serif" font-size="13" font-weight="800">0${idx + 1}</text>`,
        `<text x="${termX}" y="${cardY + 39}" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.titlePrimary}" font-family="Urbanist, system-ui, sans-serif" font-size="15" font-weight="700">${term}</text>`,
        summarySvg,
      ].join('')
    })
    .join('')

  const headerTextX = isRtl ? 756 : 44

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500"${isRtl ? ' dir="rtl"' : ''}>`,
    '<defs>',
    '<linearGradient id="roadBg" x1="0%" y1="0%" x2="100%" y2="100%">',
    `<stop offset="0%" stop-color="${palette.bgStart}" />`,
    `<stop offset="100%" stop-color="${palette.bgEnd}" />`,
    '</linearGradient>',
    '</defs>',
    '<rect width="800" height="500" rx="24" fill="url(#roadBg)" />',
    `<rect x="18" y="18" width="764" height="464" rx="20" fill="none" stroke="${palette.frameStroke}" stroke-width="1" />`,
    `<rect x="44" y="44" width="216" height="30" rx="15" fill="${palette.amberBadgeBg}" stroke="${palette.amberBadgeStroke}" stroke-width="1.2" />`,
    `<text x="152" y="63" text-anchor="middle" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.amberInk}" font-family="Urbanist, system-ui, sans-serif" font-size="12" font-weight="700">${roadmapBadge}</text>`,
    `<text x="756" y="63" text-anchor="end" direction="ltr" unicode-bidi="plaintext" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="12" font-weight="700">SKILLUP</text>`,
    `<text x="${headerTextX}" y="106" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.titlePrimary}" font-family="Urbanist, system-ui, sans-serif" font-size="24" font-weight="800">${titleText}</text>`,
    `<text x="${headerTextX}" y="130" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="13" font-weight="500">${goldenRule}</text>`,
    cardsSvg,
    `<rect x="44" y="416" width="712" height="12" rx="6" fill="${palette.trackBg}" />`,
    `<rect x="44" y="416" width="534" height="12" rx="6" fill="${palette.mint}" />`,
    `<text x="${headerTextX}" y="452" text-anchor="start" direction="${textDir}" unicode-bidi="${bidiMode}" fill="${palette.mutedText}" font-family="Urbanist, system-ui, sans-serif" font-size="12" font-weight="600">${footerRoadmap}</text>`,
    '</svg>',
  ].join('')
}

// Construit la galerie de 3 planches visuelles SVG sécurisées (overview, flow, roadmap)
export function buildSubjectVisualGallery(profile, options = {}) {
  const { theme = 'dark', language = 'fr' } =
    typeof options === 'string' ? { theme: options } : options || {}
  const safeProfile = profile || {}
  const title = safeProfile.displayTitle || 'Sujet informatique'

  const plates = [
    {
      id: 'overview',
      title: 'Vue d’ensemble',
      caption: `Synthèse visuelle, niveau et concepts clés de ${title}`,
      alt: `Illustration de vue d'ensemble pour ${title}`,
      rawSvg: buildSubjectIllustrationSvg(safeProfile, { theme, language }),
    },
    {
      id: 'flow',
      title: 'Architecture & Flux',
      caption: safeProfile.flowDiagram?.title || `Flux d'exécution et couches de ${title}`,
      alt: `Schéma de flux et d'architecture pour ${title}`,
      rawSvg: buildFlowPlateSvg(safeProfile, { theme, language }),
    },
    {
      id: 'roadmap',
      title: 'Feuille de route',
      caption: `Les 4 piliers essentiels à maîtriser sur ${title}`,
      alt: `Planche feuille de route et concepts clés pour ${title}`,
      rawSvg: buildRoadmapPlateSvg(safeProfile, { theme, language }),
    },
  ]

  return plates.map((plate) => {
    const svgMarkup = sanitizeSvgForGallery(plate.rawSvg)
    return {
      id: plate.id,
      title: plate.title,
      caption: plate.caption,
      alt: plate.alt,
      svgMarkup,
      dataUrl: svgToDataUrl(svgMarkup),
    }
  })
}
