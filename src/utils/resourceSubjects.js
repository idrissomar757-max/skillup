import { COMPETENCY_AXES } from './helpers.js'

const TOPIC_KEYWORD_RULES = [
  { regex: /\breact\b|jsx|hooks?\b/i, subject: 'React' },
  { regex: /\bjavascript\b|\becmascript\b|\bnode\.?js\b/i, subject: 'JavaScript' },
  { regex: /\btypescript\b/i, subject: 'TypeScript' },
  { regex: /\bhtml5?\b|\bcss3?\b|\bweb\b|\bfrontend\b|\bfront-end\b/i, subject: 'Web development' },
  { regex: /\bpython\b/i, subject: 'Python' },
  { regex: /\balgorithm|\bdata\s+structure|\bgraph\b|\bsorting\b/i, subject: 'Algorithms' },
  { regex: /\bdatabase|\bsql\b|\bnosql\b|\bpostgres|\bmysql\b|\bmongo/i, subject: 'Databases' },
  { regex: /\bnetwork|\btcp\b|\bhttp|\bdns\b|\bprotocol|\br[ée]seau/i, subject: 'Computer networks' },
  { regex: /\bsecurity|\bcyber|\bcryptograph|\bowasp|\bauth/i, subject: 'Cybersecurity' },
  { regex: /\bartificial\s+intelligence|\bmachine\s+learning|\bdeep\s+learning|\bneural|\bdata\s+science|\bllm\b/i, subject: 'Artificial intelligence' },
  { regex: /\bmath|\balgebra|\bprobability|\bstatistic|\bdiscrete/i, subject: 'Mathematics' },
  { regex: /\boperating\s+system|\blinux\b|\bunix\b|\bkernel\b|\bprocess|\bconcurrency/i, subject: 'Operating systems' },
  { regex: /\bsoftware\s+engineering|\barchitecture\b|\btesting\b|\bdesign\s+pattern|\bgit\b/i, subject: 'Software engineering' },
  { regex: /\bcompiler|\binterpreter|\bparsing\b|\bast\b/i, subject: 'Compilers' },
  { regex: /\bprogramming\s+language|\bfunctional\s+programming/i, subject: 'Programming Languages' },
  { regex: /\bprogramming\b|\bcoding\b|\bprogrammation\b/i, subject: 'Programming' },
  { regex: /\bcomputer\s+science|\binformatique\b/i, subject: 'Computer science' },
]

const RELATED_DEFAULTS_BY_AXIS = {
  web: ['JavaScript', 'Web development', 'React', 'Computer networks'],
  algo: ['Algorithms', 'Programming Languages', 'Computer science', 'Programming'],
  db: ['Databases', 'Algorithms', 'Computer science', 'Software engineering'],
  net: ['Computer networks', 'Cybersecurity', 'Operating systems', 'Web development'],
  ai: ['Artificial intelligence', 'Mathematics', 'Python', 'Algorithms'],
  sys: ['Operating systems', 'Software engineering', 'Computer science', 'Databases'],
}

const NOISY_SUBJECT_PATTERNS = [
  /^[a-z]{1,3}\s*\d/i,
  /^\d{3}(?:\.\d+)?(?:\/\d+)?$/,
  /\bprotected\s+daisy\b/i,
  /\baccessible\s+book\b/i,
  /\bin\s+library\b/i,
  /\binternet\s+archive\b/i,
  /\boverdrive\b/i,
  /\blarge\s+type\s+books?\b/i,
  /\bstaff\s+picks\b/i,
  /\blending\s+library\b/i,
  /\bnon[\s-]?fiction\b/i,
  /\bfiction\b/i,
  /\bjuvenile\b/i,
  /\bbibliograph/i,
  // Balises techniques d'Open Library (ex. open_syllabus_project, nyt:...)
  /[_:]/,
  // Sujets hors alphabet latin (cyrillique, arabe, CJK…) : pas de fiche de cours possible
  /[^ -ɏ‘’–—]/,
  // Genres de critique littéraire, sans rapport avec un cours
  /\bcriticism\b|\binterpretation\b|\bhistory\s+and\s+criticism\b/i,
  /\bstudy\s+and\s+teaching\b|\bexaminations?\b|\bproblems,\s+exercises\b/i,
]

const GLOBAL_FALLBACK_SUBJECTS = [
  'Computer science',
  'Programming',
  'Algorithms',
  'Software engineering',
]

function normalizeAsciiLower(value) {
  if (typeof value !== 'string') {
    return ''
  }
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function fnv1aHash(input) {
  let hash = 2166136261
  const text = String(input || '')
  for (let idx = 0; idx < text.length; idx += 1) {
    hash ^= text.charCodeAt(idx)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function inferAxisForSubject(normalizedText, hashValue) {
  for (const axis of COMPETENCY_AXES) {
    const tokens = [...axis.exactTokens, ...axis.prefixTokens]
    for (const token of tokens) {
      const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const pattern = new RegExp(`(?:^|[^a-z0-9])${escaped}`)
      if (pattern.test(normalizedText)) {
        return axis
      }
    }
  }
  return COMPETENCY_AXES[hashValue % COMPETENCY_AXES.length]
}

function isNoisySubjectTag(rawTag) {
  if (typeof rawTag !== 'string') {
    return true
  }
  const trimmed = rawTag.replace(/\s+/g, ' ').trim()
  if (!trimmed || trimmed.length > 90) {
    return true
  }
  const lower = normalizeAsciiLower(trimmed)
  if (lower === 'general' || lower === 'sans titre' || lower === 'tous les domaines') {
    return true
  }
  return NOISY_SUBJECT_PATTERNS.some((pattern) => pattern.test(trimmed))
}

// Garantit au moins 3 sujets connexes pertinents, uniques et sans cotes LC pour toute ressource.
export function buildGuaranteedResourceSubjects({
  workSubjects = [],
  baseSubjects = [],
  category = '',
  title = '',
  description = '',
  limit = 6,
} = {}) {
  const targetLimit = Number.isFinite(limit) ? Math.max(3, Math.min(Math.trunc(limit), 12)) : 6
  const seenLower = new Set()
  const subjects = []

  function tryAddSubject(candidate) {
    if (subjects.length >= targetLimit || isNoisySubjectTag(candidate)) {
      return
    }
    const clean = candidate.replace(/\s+/g, ' ').trim()
    const key = normalizeAsciiLower(clean)
    if (!key || seenLower.has(key)) {
      return
    }
    seenLower.add(key)
    subjects[subjects.length] = clean
  }

  if (Array.isArray(workSubjects)) {
    for (const item of workSubjects) {
      tryAddSubject(item)
    }
  }

  if (Array.isArray(baseSubjects)) {
    for (const item of baseSubjects) {
      tryAddSubject(item)
    }
  }

  if (subjects.length < targetLimit && typeof category === 'string' && category.trim()) {
    tryAddSubject(category)
  }

  const combinedContext = `${typeof title === 'string' ? title : ''} ${typeof description === 'string' ? description : ''} ${typeof category === 'string' ? category : ''}`.trim()
  if (subjects.length < targetLimit && combinedContext) {
    for (const rule of TOPIC_KEYWORD_RULES) {
      if (subjects.length >= targetLimit) {
        break
      }
      if (rule.regex.test(combinedContext)) {
        tryAddSubject(rule.subject)
      }
    }
  }

  if (subjects.length < targetLimit) {
    const inferredAxis = inferAxisForSubject(
      normalizeAsciiLower(combinedContext),
      fnv1aHash(combinedContext || 'skillup'),
    )
    const relatedDefaults = RELATED_DEFAULTS_BY_AXIS[inferredAxis.key] || RELATED_DEFAULTS_BY_AXIS.algo
    for (const topic of relatedDefaults) {
      tryAddSubject(topic)
    }
  }

  for (const fallbackTopic of GLOBAL_FALLBACK_SUBJECTS) {
    if (subjects.length >= Math.max(3, targetLimit)) {
      break
    }
    tryAddSubject(fallbackTopic)
  }

  return subjects
}
