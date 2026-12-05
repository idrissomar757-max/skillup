import axios from 'axios'
import { AI_BASE_URL, AI_MODEL, AI_SYSTEM_INSTRUCTION } from '../utils/constants.js'

// Instance Axios dédiée à Gemini avec délai maximal de 30 secondes (Module 4, 8.4.1)
const aiApi = axios.create({
  baseURL: AI_BASE_URL,
  timeout: 30000,
})

// Clé Gemini lue dans .env.local (VITE_AI_API_KEY), sans espaces autour
function getApiKey() {
  return ((typeof import.meta !== 'undefined' && import.meta.env?.VITE_AI_API_KEY) || '').trim()
}

// Vrai si une clé est configurée : la page Assistant le vérifie dès l'ouverture,
// au lieu de laisser l'étudiant écrire une question qui échouera forcément
export function isAssistantConfigured() {
  return Boolean(getApiKey())
}

function getSystemInstruction(language = 'fr') {
  if (language === 'en') {
    return 'You are an educational assistant. Answer clearly and concisely in English for a computer science student. Keep generated learning materials and explanations in English.'
  }
  if (language === 'ar') {
    return 'أنت مساعد تعليمي. أجب باللغة العربية الفصحى بوضوح وإيجاز لطالب في علوم الحاسوب. اجعل الشروحات والمواد التعليمية المُنشأة باللغة العربية.'
  }
  return AI_SYSTEM_INSTRUCTION
}

function getArtifactLanguageInstruction(language = 'fr') {
  if (language === 'en') {
    return 'Write all human-readable titles, explanations, questions, labels, and generated learning content in English. Keep the JSON field names exactly as shown in the required schema.'
  }
  if (language === 'ar') {
    return 'اكتب جميع العناوين والشروحات والأسئلة والتسميات والمحتوى التعليمي المُنشأ باللغة العربية الفصحى. أبقِ أسماء حقول JSON كما هي تماماً في البنية المطلوبة.'
  }
  return 'Rédige tous les titres, explications, questions, libellés et contenus pédagogiques générés en français. Conserve exactement les noms des champs JSON indiqués dans la structure demandée.'
}

// Consignes dédiées à chaque format du Studio pédagogique
const STUDIO_FORMAT_INSTRUCTIONS = {
  resume: {
    mode: 'text',
    prompt:
      "Rédige un résumé pédagogique très clair (texte brut sans syntaxe Markdown ** ni #). Structure avec : 1) L'essentiel en 2 phrases, 2) Points clés à retenir (puces avec tirets), 3) Conclusion rapide pour l'examen.",
  },
  rapport: {
    mode: 'text',
    prompt:
      "Rédige un rapport d'étude académique structuré (texte brut lisible sans syntaxe Markdown ** ni #). Inclus : Titre, Introduction, 3 sections numérotées détaillées avec exemples concrets, Bonnes pratiques / Pièges à éviter, et Conclusion.",
  },
  quiz: {
    mode: 'json',
    prompt:
      'Génère un quiz pédagogique de 5 questions QCM pertinentes sous forme d’un objet JSON strict respectant exactement cette structure : {"title":"Titre court du quiz","questions":[{"id":"q1","question":"Énoncé clair ?","options":["Choix A","Choix B","Choix C","Choix D"],"correctIndex":0,"explanation":"Explication pédagogique concise."}]}. Chaque question doit avoir exactement 4 options distinctes et correctIndex compris entre 0 et 3. Renvoie uniquement le JSON valide.',
  },
  flashcards: {
    mode: 'json',
    prompt:
      'Génère un jeu de 6 à 8 flashcards de révision sous forme d’un objet JSON strict respectant exactement cette structure : {"title":"Titre court du jeu de flashcards","cards":[{"id":"c1","front":"Question ou notion clé (recto)","back":"Réponse claire et concise (verso)"}]}. Renvoie uniquement le JSON valide.',
  },
  slides: {
    mode: 'json',
    prompt:
      'Génère une présentation pédagogique (Slide Deck) de 6 à 7 diapositives sous forme d’un objet JSON strict respectant exactement cette structure : {"title":"Titre de la présentation","slides":[{"id":"s1","title":"Titre de la diapositive","subtitle":"Sous-titre court facultatif","bullets":["Point clé 1","Point clé 2","Point clé 3"],"note":"Note de présentation orale pour l’orateur"}]}. Renvoie uniquement le JSON valide.',
  },
  mindmap: {
    mode: 'json',
    prompt:
      'Génère une carte mentale (Mind Map) pédagogique sous forme d’un objet JSON strict respectant exactement cette structure : {"title":"Titre de la carte mentale","center":"Notion centrale","branches":[{"id":"b1","title":"Nom de la branche","items":["Sous-notion 1","Sous-notion 2","Sous-notion 3"]}]}. Crée 4 à 5 branches distinctes avec 3 à 4 sous-notions concises par branche. Renvoie uniquement le JSON valide.',
  },
  infographie: {
    mode: 'json',
    prompt:
      'Génère une infographie pédagogique structurée sous forme d’un objet JSON strict respectant exactement cette structure : {"title":"Titre accrocheur","subtitle":"Phrase de synthèse courte","highlights":[{"id":"h1","value":"Chiffre ou mot-clé court","label":"Explication brève"}],"steps":[{"id":"st1","title":"Étape clé","detail":"Description claire et concise"}],"comparison":{"leftTitle":"Points forts","leftPoints":["Point 1","Point 2"],"rightTitle":"Vigilances","rightPoints":["Point 1","Point 2"]},"takeaway":"Message essentiel à retenir pour l’examen"}. Prévois 3 à 4 highlights et 4 étapes clés. Renvoie uniquement le JSON valide.',
  },
  audio: {
    mode: 'json',
    prompt:
      'Génère un script de podcast pédagogique (Audio Overview façon NotebookLM) entre deux animateurs (« Animateur » et « Experte ») sous forme d’un objet JSON strict respectant exactement cette structure : {"title":"Titre de l’épisode audio","durationEstimate":"2 min","segments":[{"id":"a1","speaker":"Animateur","text":"Réplique naturelle, vivante et pédagogique."}]}. Prévois 6 à 8 répliques alternées, claires et fluides à écouter à voix haute. Renvoie uniquement le JSON valide.',
  },
  video: {
    mode: 'json',
    prompt:
      'Génère un storyboard de capsule vidéo pédagogique (Video Overview) de 5 à 6 scènes sous forme d’un objet JSON strict respectant exactement cette structure : {"title":"Titre de la capsule vidéo","scenes":[{"id":"v1","title":"Titre visuel court","badge":"Introduction","keyPoint":"Message visuel principal affiché à l’écran","bullets":["Repère visuel 1","Repère visuel 2"],"narration":"Voix off naturelle d’environ 2 phrases pour accompagner cette scène."}]}. Renvoie uniquement le JSON valide.',
  },
  image: {
    mode: 'json',
    prompt:
      'Crée un visuel pédagogique vectoriel SVG très soigné et lisible (schéma, illustration conceptuelle, architecture ou poster explicatif) sous forme d’un objet JSON strict : {"title":"Titre court du visuel","caption":"Courte légende pédagogique (1 à 2 phrases).","svg":"<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 800 500\\">...</svg>"}. Contraintes SVG impératives : viewBox="0 0 800 500", fond sombre #07080A, cartes #14161D avec bordures #2B303C (rx="16"), accents orange #FF6B2C et #FF9A5E, accents menthe #8FE6C9, texte blanc #F4F5F7 et gris clair #B8BEC9 en font-family="sans-serif", titres 22-28px, libellés 13-16px bien espacés sans chevauchement, flèches ou formes claires, AUCUNE balise script/style/foreignObject ni lien externe. Renvoie uniquement le JSON valide.',
  },
}

// Extrait et parse un objet JSON de manière sécurisée (gère d'éventuelles balises ```json)
export function parseStudioJson(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1))
      } catch {
        // Repli géré ci-dessous
      }
    }
    // Le modèle a répondu, mais pas avec un JSON exploitable (différent d'une réponse vide)
    const err = new Error('INVALID_RESPONSE')
    err.code = 'INVALID_RESPONSE'
    throw err
  }
}

// Pause annulable entre deux tentatives lors d'un pic 503 temporaire
function waitWithAbort(delayMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new axios.CanceledError('CANCELED'))
      return
    }
    const timer = setTimeout(() => {
      if (signal) {
        signal.removeEventListener('abort', onAbort)
      }
      resolve()
    }, delayMs)

    function onAbort() {
      clearTimeout(timer)
      reject(new axios.CanceledError('CANCELED'))
    }

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true })
    }
  })
}

// Nombre maximal d'essais sur un pic temporaire 5xx (1 essai + 1 nouvelle tentative)
const MAX_ATTEMPTS = 2

// Appelle Gemini avec une seule nouvelle tentative courte sur pic 5xx.
// Les essais partagent le même budget de temps (timeoutMs) : l'attente totale
// ne dépasse donc jamais le délai maximal prévu (30 s, section 8.4.1).
async function postGenerateContentWithRetry(payload, apiKey, signal, timeoutMs) {
  const deadline = Date.now() + timeoutMs

  let lastError = null
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    if (signal?.aborted) {
      throw lastError || new axios.CanceledError('CANCELED')
    }
    const remainingMs = deadline - Date.now()
    try {
      return await aiApi.post(`/models/${AI_MODEL}:generateContent`, payload, {
        headers: {
          'x-goog-api-key': apiKey.trim(),
        },
        timeout: Math.max(remainingMs, 1000),
        signal,
      })
    } catch (err) {
      lastError = err
      if (axios.isCancel(err)) {
        throw err
      }
      const status = err?.response?.status
      const isTransient = status === 500 || status === 502 || status === 503 || status === 504
      const retryDelayMs = 1000
      // Pas de nouvelle tentative si l'erreur est définitive ou s'il ne reste pas assez de temps
      if (!isTransient || attempt === MAX_ATTEMPTS || deadline - Date.now() < retryDelayMs + 5000) {
        throw err
      }
      await waitWithAbort(retryDelayMs, signal)
    }
  }

  throw lastError
}

// Lit tous les fragments texte d'une réponse Gemini (hors fragments thought)
function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts
  return Array.isArray(parts)
    ? parts
        .filter((part) => !part?.thought && typeof part?.text === 'string')
        .map((part) => part.text)
        .join('')
    : ''
}

// Nombre maximal de messages précédents transmis pour le suivi de conversation (4 échanges)
const MAX_HISTORY_MESSAGES = 8

// Construit un historique propre et alterné (user -> model) pour le suivi de conversation
function buildHistoryContents(history) {
  if (!Array.isArray(history) || history.length === 0) {
    return []
  }

  const validMessages = history.filter(
    (msg) =>
      (msg?.role === 'user' || msg?.role === 'assistant') &&
      typeof msg?.text === 'string' &&
      msg.text.trim(),
  )

  const alternating = validMessages.reduce((acc, msg) => {
    const geminiRole = msg.role === 'assistant' ? 'model' : 'user'
    const text =
      msg.role === 'user' && msg.tag
        ? `${msg.tag} ${msg.text.trim()}`
        : msg.text.trim()
    const last = acc[acc.length - 1]

    // L'historique doit toujours commencer par un message étudiant (user)
    if (!last && geminiRole !== 'user') {
      return acc
    }

    // Évite deux tours consécutifs du même rôle (ex. après un tour en erreur)
    if (last && last.role === geminiRole) {
      return [...acc.slice(0, -1), { role: geminiRole, parts: [{ text }] }]
    }

    return [...acc, { role: geminiRole, parts: [{ text }] }]
  }, [])

  // L'historique envoyé avant la nouvelle question doit se terminer par une réponse du modèle
  const completedTurns =
    alternating.length > 0 && alternating[alternating.length - 1].role === 'user'
      ? alternating.slice(0, -1)
      : alternating

  return completedTurns.slice(-MAX_HISTORY_MESSAGES)
}

// Pose une question à l'assistant IA Gemini (signal, historique et contexte d'outils facultatifs)
export async function askAssistant(
  question,
  signal,
  history = [],
  extraSystemContext = '',
  language = 'fr',
) {
  const apiKey = getApiKey()

  // Cas 1 : clé absente ou non configurée
  if (!apiKey) {
    const error = new Error('MISSING_KEY')
    error.code = 'MISSING_KEY'
    throw error
  }

  const baseInstruction = getSystemInstruction(language)
  const systemText = extraSystemContext
    ? `${baseInstruction}\n\n${extraSystemContext}`
    : baseInstruction

  const historyContents = buildHistoryContents(history)
  const payload =
    historyContents.length > 0
      ? {
          system_instruction: {
            parts: [{ text: systemText }],
          },
          contents: [
            ...historyContents,
            {
              role: 'user',
              parts: [{ text: question }],
            },
          ],
        }
      : {
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemText}\n\nQuestion de l'étudiant : ${question}`,
                },
              ],
            },
          ],
        }

  const response = await postGenerateContentWithRetry(payload, apiKey, signal, 30000)

  // Lecture sécurisée de tous les fragments de texte renvoyés (évite les réponses coupées)
  const text = extractGeminiText(response.data)
  if (!text || !text.trim()) {
    const error = new Error('EMPTY_RESPONSE')
    error.code = 'EMPTY_RESPONSE'
    throw error
  }

  return text
}

// Génère un artefact structuré pour le Studio pédagogique (façon NotebookLM)
export async function generateStudioArtifact({
  formatId,
  topic = '',
  history = [],
  attachment = null,
  extraSystemContext = '',
  signal,
  language = 'fr',
}) {
  const apiKey = getApiKey()
  if (!apiKey) {
    const error = new Error('MISSING_KEY')
    error.code = 'MISSING_KEY'
    throw error
  }

  const spec = STUDIO_FORMAT_INSTRUCTIONS[formatId]
  if (!spec) {
    const error = new Error('EMPTY_RESPONSE')
    error.code = 'EMPTY_RESPONSE'
    throw error
  }

  const historyLines = (history || [])
    .filter(
      (m) =>
        (m?.role === 'user' || m?.role === 'assistant') &&
        typeof m?.text === 'string' &&
        m.text.trim(),
    )
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Étudiant' : 'Assistant'} : ${m.text.trim()}`)
    .join('\n')

  const sourceBlocks = [
    topic.trim() ? `Sujet cible : ${topic.trim()}` : '',
    historyLines ? `Extraits de la conversation :\n${historyLines}` : '',
    attachment?.content
      ? `Fichier joint (${attachment.name}) :\n${attachment.content}`
      : '',
  ].filter(Boolean)

  if (sourceBlocks.length === 0) {
    const error = new Error('MISSING_SOURCE')
    error.code = 'MISSING_SOURCE'
    throw error
  }

  const baseInstruction = getSystemInstruction(language)
  const systemText = extraSystemContext
    ? `${baseInstruction}\n\n${extraSystemContext}`
    : baseInstruction

  const payload = {
    system_instruction: {
      parts: [{ text: systemText }],
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `${spec.prompt}\n\n${getArtifactLanguageInstruction(language)}\n\nStudy sources:\n${sourceBlocks.join('\n\n')}`,
          },
        ],
      },
    ],
  }

  const response = await postGenerateContentWithRetry(payload, apiKey, signal, 25000)

  const rawText = extractGeminiText(response.data)
  if (!rawText || !rawText.trim()) {
    const error = new Error('EMPTY_RESPONSE')
    error.code = 'EMPTY_RESPONSE'
    throw error
  }

  return spec.mode === 'json' ? parseStudioJson(rawText) : rawText.trim()
}

export const AI_UNAVAILABLE_MESSAGE =
  "L'assistant IA n'est pas disponible pour le moment. Le catalogue, tes favoris et tes révisions restent accessibles."

// Renvoie le message convivial correspondant aux cas de la section 8.4.2 (+ source Studio vide)
export function getAIErrorMessage(error) {
  if (error?.code === 'MISSING_SOURCE') {
    return 'Pose d’abord une question, importe un fichier ou saisis un sujet dans le Studio.'
  }
  if (error?.code === 'MISSING_KEY') {
    return AI_UNAVAILABLE_MESSAGE
  }

  if (error?.code === 'EMPTY_RESPONSE') {
    return "L'assistant n'a pas pu répondre à cette question. Essaie de la reformuler."
  }

  if (error?.code === 'INVALID_RESPONSE') {
    return 'La réponse générée est incomplète ou mal formée. Relance la génération.'
  }

  const status = error?.response?.status
  if (status === 400 || status === 403) {
    // Gemini précise la cause dans error.status (et error.details[].reason)
    const apiError = error?.response?.data?.error
    const apiStatus = apiError?.status
    const isKeyProblem =
      status === 403 ||
      apiStatus === 'PERMISSION_DENIED' ||
      apiStatus === 'UNAUTHENTICATED' ||
      (Array.isArray(apiError?.details) &&
        apiError.details.some((detail) => detail?.reason === 'API_KEY_INVALID'))

    if (!isKeyProblem && apiStatus === 'FAILED_PRECONDITION') {
      return "L'API Gemini n'est pas disponible pour ce compte ou cette région."
    }
    if (!isKeyProblem && apiStatus === 'INVALID_ARGUMENT') {
      return 'La demande envoyée est invalide (texte ou fichier trop long ?). Essaie de la raccourcir.'
    }
    return 'L’assistant IA est indisponible : sa configuration est invalide.'
  }

  if (status === 404) {
    return 'L’assistant IA est indisponible : le modèle demandé est introuvable.'
  }

  if (status === 429) {
    return 'Trop de requêtes. Réessaie dans quelques instants.'
  }

  // 5xx, timeout, coupure réseau
  return 'Le service est momentanément indisponible. Réessaie plus tard.'
}
