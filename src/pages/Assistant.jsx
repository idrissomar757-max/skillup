import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import axios from 'axios'
import ErrorMessage from '../components/ErrorMessage.jsx'
import SkillUpLogo from '../components/SkillUpLogo.jsx'
import AssistantSidebar from '../components/assistant/AssistantSidebar.jsx'
import AssistantThinkingLoader from '../components/assistant/AssistantThinkingLoader.jsx'
import StudioPanel from '../components/assistant/StudioPanel.jsx'
import useLocalStorage from '../hooks/useLocalStorage.js'
import { useLanguage } from '../i18n/languageCore.js'
import {
  askAssistant,
  generateStudioArtifact,
  getAIErrorMessage,
} from '../services/aiService.js'
import { ASSISTANT_TAGS, STORAGE_KEYS, STUDIO_FORMATS } from '../utils/constants.js'
import { formatDate, getUpcomingTasks } from '../utils/helpers.js'
import {
  sanitizeConversations,
  sanitizeEnabledTools,
  sanitizeProjects,
} from '../utils/assistantStorage.js'
import {
  downloadSvgAsPng,
  downloadSvgFile,
  sanitizeSvgMarkup,
  svgToDataUrl,
} from '../utils/mediaExport.js'

// Valeur initiale stable (même référence à chaque rendu) pour les listes du localStorage
const EMPTY_LIST = []

const MAX_ATTACHMENT_BYTES = 50 * 1024 // 50 Ko maximum pour un fichier texte/code

// Formate la date courte du jour (JJ/MM/AAAA) pour l'historique des conversations
function formatShortToday() {
  const now = new Date()
  const day = String(now.getDate()).padStart(2, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const year = now.getFullYear()
  return `${day}/${month}/${year}`
}

// Crée un titre court à partir de la première question posée
function buildConversationTitle(text) {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (cleaned.length <= 42) {
    return cleaned
  }
  return `${cleaned.slice(0, 42)}…`
}

let nextIdSeq = 1

// Génère un identifiant unique stable même après rechargement localStorage
function createId(prefix) {
  const seq = nextIdSeq
  nextIdSeq += 1
  return `${prefix}-${Date.now()}-${seq}`
}

// Construit le contexte système issu des Outils IA activés dans la barre latérale
function buildActiveToolsContext(enabledTools, favoris, taches) {
  const revisionsBlock = enabledTools.includes('revisions')
    ? (() => {
        const enCours = getUpcomingTasks(taches, 8)
        if (enCours.length === 0) {
          return ["L'étudiant n'a actuellement aucune tâche de révision en cours."]
        }
        const lignes = enCours
          .map((t) => {
            const date = formatDate(t.dueDate)
            return date ? `- ${t.title} (échéance : ${date})` : `- ${t.title}`
          })
          .join('\n')
        return [`Tâches de révision en cours de l'étudiant :\n${lignes}`]
      })()
    : []

  const favorisBlock = enabledTools.includes('favoris')
    ? favoris.length > 0
      ? [
          `Ressources favorites de l'étudiant :\n${favoris
            .slice(0, 8)
            .map((f) => `- ${f.title} (${f.author}, ${f.category})`)
            .join('\n')}`,
        ]
      : ["L'étudiant n'a actuellement aucun favori enregistré."]
    : []

  const tuteurBlock = enabledTools.includes('tuteur')
    ? [
        "Mode Tuteur actif : guide l'étudiant pas à pas avec des indices et des questions courtes avant de donner la solution complète.",
      ]
    : []

  const syntheseBlock = enabledTools.includes('synthese')
    ? [
        'Mode Synthèse actif : réponds de façon très concise, directement en points clés essentiels faciles à réviser.',
      ]
    : []

  return [...revisionsBlock, ...favorisBlock, ...tuteurBlock, ...syntheseBlock].join('\n\n')
}

// Convertit n'importe quel artefact du Studio (texte ou structuré) en texte lisible pour export .txt
function serializeArtifactToText(artifact) {
  const header = `SkillUp Studio — ${artifact.formatLabel}\nTitre : ${artifact.title}\nDate : ${artifact.createdAt}\n${'─'.repeat(48)}\n\n`
  if (typeof artifact.content === 'string') {
    return `${header}${artifact.content}`
  }
  const data = artifact.content || {}
  if (Array.isArray(data.questions)) {
    const body = data.questions
      .map(
        (q, idx) =>
          `Question ${idx + 1} : ${q.question}\n${(q.options || [])
            .map((opt, oi) => `  ${String.fromCharCode(65 + oi)}. ${opt}`)
            .join('\n')}\nRéponse : ${q.options?.[q.correctIndex] || ''}\nExplication : ${q.explanation || ''}`,
      )
      .join('\n\n')
    return `${header}${body}`
  }
  if (Array.isArray(data.cards)) {
    const body = data.cards
      .map((c, idx) => `Carte ${idx + 1}\nRecto : ${c.front}\nVerso : ${c.back}`)
      .join('\n\n')
    return `${header}${body}`
  }
  if (Array.isArray(data.slides)) {
    const body = data.slides
      .map(
        (s, idx) =>
          `Slide ${idx + 1} — ${s.title}\n${(s.bullets || []).map((b) => `- ${b}`).join('\n')}${
            s.note ? `\nNote : ${s.note}` : ''
          }`,
      )
      .join('\n\n')
    return `${header}${body}`
  }
  if (Array.isArray(data.branches)) {
    const body = [
      `Centre : ${data.center || artifact.title}`,
      ...data.branches.map(
        (b) => `\n[ ${b.title} ]\n${(b.items || []).map((sub) => `  - ${sub}`).join('\n')}`,
      ),
    ].join('\n')
    return `${header}${body}`
  }
  if (Array.isArray(data.steps) || Array.isArray(data.highlights)) {
    const highlights = (data.highlights || [])
      .map((h) => `- ${h.value} : ${h.label}`)
      .join('\n')
    const steps = (data.steps || [])
      .map((s, idx) => `${idx + 1}. ${s.title} — ${s.detail}`)
      .join('\n')
    return `${header}${data.subtitle || ''}\n\nPoints clés :\n${highlights}\n\nÉtapes :\n${steps}\n\nÀ retenir : ${data.takeaway || ''}`
  }
  if (Array.isArray(data.segments)) {
    const body = data.segments.map((s) => `${s.speaker} : ${s.text}`).join('\n\n')
    return `${header}${body}`
  }
  if (Array.isArray(data.scenes)) {
    const body = data.scenes
      .map(
        (s, idx) =>
          `Scène ${idx + 1} — ${s.title}\nPoint clé : ${s.keyPoint}\nNarration : ${s.narration}`,
      )
      .join('\n\n')
    return `${header}${body}`
  }
  if (typeof data.svg === 'string') {
    return `${header}${data.caption || 'Visuel pédagogique généré par SkillUp Studio.'}`
  }
  return `${header}${JSON.stringify(data, null, 2)}`
}

// Page Assistant IA : barre latérale autonome + espace conversationnel + Studio pédagogique
function Assistant({ favoris = [], taches = [] }) {
  const { language } = useLanguage()
  const location = useLocation()
  // Données validées à la lecture : une valeur corrompue est ignorée au lieu de faire planter la page
  const [conversations, setConversations] = useLocalStorage(
    STORAGE_KEYS.CONVERSATIONS,
    EMPTY_LIST,
    sanitizeConversations,
  )
  const [projects, setProjects] = useLocalStorage(STORAGE_KEYS.PROJECTS, EMPTY_LIST, sanitizeProjects)
  const [enabledTools, setEnabledTools] = useLocalStorage(
    STORAGE_KEYS.ASSISTANT_TOOLS,
    EMPTY_LIST,
    sanitizeEnabledTools,
  )
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  const [activeConversationId, setActiveConversationId] = useState(
    () => location.state?.conversationId || null,
  )
  const [question, setQuestion] = useState(() =>
    typeof location.state?.initialPrompt === 'string' ? location.state.initialPrompt : '',
  )
  const [activeTag, setActiveTag] = useState(null)
  const [highlightedTagIndex, setHighlightedTagIndex] = useState(0)
  const [isTagMenuDismissed, setIsTagMenuDismissed] = useState(false)
  const [attachment, setAttachment] = useState(null)
  const [composerNotice, setComposerNotice] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [loadingLabel, setLoadingLabel] = useState("L'assistant réfléchit…")
  const [isListening, setIsListening] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [copiedMessageId, setCopiedMessageId] = useState(null)

  // États du panneau Studio pédagogique (façon NotebookLM)
  const [isStudioOpen, setIsStudioOpen] = useState(false)
  const [isStudioExpanded, setIsStudioExpanded] = useState(false)
  const [activeArtifactId, setActiveArtifactId] = useState(null)
  const [isGeneratingArtifact, setIsGeneratingArtifact] = useState(false)
  const [generatingFormatId, setGeneratingFormatId] = useState(null)
  const [studioError, setStudioError] = useState('')

  const abortControllerRef = useRef(null)
  const studioAbortRef = useRef(null)
  const recognitionRef = useRef(null)
  const copyTimerRef = useRef(null)
  const fileInputRef = useRef(null)
  const textareaRef = useRef(null)
  const threadRef = useRef(null)
  const messagesEndRef = useRef(null)

  const activeConversation =
    conversations.find((conv) => conv.id === activeConversationId) || null
  const activeMessages = activeConversation ? activeConversation.messages : []
  const activeArtifacts = activeConversation?.artifacts || []
  const activeMessagesCount = activeMessages.length

  // Détection d'un tag "/" saisi en début de requête ou après un espace
  const slashMatch = question.match(/(?:^|\s)\/([a-zA-ZÀ-ÿ]*)$/)
  const slashQuery = slashMatch ? slashMatch[1].toLowerCase() : ''
  const filteredTags = slashMatch
    ? ASSISTANT_TAGS.filter(
        (item) =>
          item.tag.slice(1).startsWith(slashQuery) ||
          item.label.toLowerCase().startsWith(slashQuery),
      )
    : []
  const showTagMenu = !isTagMenuDismissed && slashMatch !== null && filteredTags.length > 0
  const safeTagIndex = highlightedTagIndex < filteredTags.length ? highlightedTagIndex : 0

  // Annule toute requête Gemini (chat ou Studio), dictée vocale ou minuterie au démontage
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
      studioAbortRef.current?.abort()
      recognitionRef.current?.stop()
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  // Copie le texte brut d'une réponse dans le presse-papiers avec retour visuel pendant 2 s
  async function handleCopyAnswer(msg) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(msg.text)
      } else {
        const tempArea = document.createElement('textarea')
        tempArea.value = msg.text
        tempArea.setAttribute('readonly', '')
        tempArea.style.position = 'fixed'
        tempArea.style.opacity = '0'
        document.body.appendChild(tempArea)
        tempArea.select()
        document.execCommand('copy')
        document.body.removeChild(tempArea)
      }

      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
      setCopiedMessageId(msg.id)
      copyTimerRef.current = setTimeout(() => {
        setCopiedMessageId(null)
      }, 2000)
    } catch {
      setComposerNotice('Impossible de copier la réponse dans le presse-papiers.')
    }
  }

  // Auto-scroll fluide à chaque requête envoyée, pendant le chargement et à chaque réponse reçue
  useEffect(() => {
    if (activeMessagesCount === 0 && !isLoading) {
      return undefined
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior = prefersReduced ? 'auto' : 'smooth'

    const frameId = requestAnimationFrame(() => {
      const thread = threadRef.current
      if (thread) {
        thread.scrollTo({ top: thread.scrollHeight, behavior })
      } else {
        messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' })
      }
    })

    return () => cancelAnimationFrame(frameId)
  }, [activeMessagesCount, isLoading, activeConversationId])

  // Démarre une nouvelle conversation vierge
  function handleNewConversation() {
    abortControllerRef.current?.abort()
    studioAbortRef.current?.abort()
    recognitionRef.current?.stop()
    setIsListening(false)
    setIsLoading(false)
    setIsGeneratingArtifact(false)
    setGeneratingFormatId(null)
    setStudioError('')
    setActiveArtifactId(null)
    setActiveConversationId(null)
    setQuestion('')
    setActiveTag(null)
    setIsTagMenuDismissed(false)
    setHighlightedTagIndex(0)
    setAttachment(null)
    setComposerNotice('')
    setIsSidebarOpen(false)
  }

  // Active un tag "/" choisi dans la liste et retire le préfixe "/..." du champ
  function handleSelectTag(selectedTag) {
    const cleaned = question.replace(/(?:^|\s)\/[a-zA-ZÀ-ÿ]*$/, (match) =>
      match.startsWith(' ') ? ' ' : '',
    )
    setQuestion(cleaned)
    setActiveTag(selectedTag)
    setIsTagMenuDismissed(false)
    setHighlightedTagIndex(0)
    textareaRef.current?.focus()
  }

  // Met à jour la saisie et convertit automatiquement un tag exact suivi d'un espace (ex. "/quiz ")
  function handleQuestionChange(nextValue) {
    setIsTagMenuDismissed(false)
    setHighlightedTagIndex(0)

    const completedMatch = nextValue.match(/(?:^|\s)(\/[a-zA-Z]+)\s$/)
    if (completedMatch) {
      const matchedTag = ASSISTANT_TAGS.find(
        (item) => item.tag === completedMatch[1].toLowerCase(),
      )
      if (matchedTag) {
        const cleaned = nextValue.replace(/(?:^|\s)\/[a-zA-Z]+\s$/, (match) =>
          match.startsWith(' ') ? ' ' : '',
        )
        setActiveTag(matchedTag)
        setQuestion(cleaned)
        return
      }
    }

    setQuestion(nextValue)
  }

  // Sélectionne une conversation de l'historique
  function handleSelectConversation(id) {
    if (id !== activeConversationId) {
      abortControllerRef.current?.abort()
      studioAbortRef.current?.abort()
      setIsLoading(false)
      setIsGeneratingArtifact(false)
      setGeneratingFormatId(null)
      setStudioError('')
      setActiveArtifactId(null)
      setActiveConversationId(id)
    }
    setComposerNotice('')
    setIsSidebarOpen(false)
  }

  // Active ou désactive un outil IA de manière immuable
  function handleToggleTool(toolId) {
    setEnabledTools((prev) =>
      prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId],
    )
  }

  // Crée un nouveau dossier / projet d'étude de manière immuable
  function handleCreateProject(name) {
    const newProject = {
      id: createId('proj'),
      name,
    }
    setProjects((prev) => [...prev, newProject])
    setSelectedProjectId(newProject.id)
  }

  // Supprime un dossier / projet et détache ses conversations sans les perdre
  function handleDeleteProject(projectId) {
    setProjects((prev) => prev.filter((p) => p.id !== projectId))
    setConversations((prev) =>
      prev.map((conv) => (conv.projectId === projectId ? { ...conv, projectId: null } : conv)),
    )
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null)
    }
  }

  // Épingle ou désépingle une conversation de manière immuable
  function handleTogglePinConversation(id) {
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, pinned: !conv.pinned } : conv)),
    )
  }

  // Renomme une conversation de manière immuable
  function handleRenameConversation(id, newTitle) {
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, title: newTitle } : conv)),
    )
  }

  // Exporte une conversation complète en fichier texte (.txt) côté client
  function handleExportConversation(conv) {
    if (!conv) {
      return
    }
    const header = `SkillUp — Assistant pédagogique\nConversation : ${conv.title}\nDate : ${conv.updatedAt}\n${'─'.repeat(48)}\n\n`
    const body = (conv.messages || [])
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => {
        const speaker = m.role === 'user' ? 'Vous' : 'Assistant SkillUp'
        const tagPrefix = m.tag ? `[${m.tag}] ` : ''
        return `${speaker} :\n${tagPrefix}${m.text}\n`
      })
      .join('\n')

    const blob = new Blob([`${header}${body}`], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const slug = conv.title
      .toLowerCase()
      .replace(/[^a-z0-9àâéèêëîïôùûç]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40)
    link.href = url
    link.download = `skillup-${slug || 'conversation'}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Active un tag "/" depuis l'aide-mémoire de la barre latérale
  function handleActivateTagFromSidebar(tagObj) {
    setActiveTag(tagObj)
    setIsTagMenuDismissed(false)
    textareaRef.current?.focus()
  }

  // Supprime de manière immuable une conversation de l'historique
  function handleDeleteConversation(id) {
    setConversations((prev) => prev.filter((conv) => conv.id !== id))
    if (activeConversationId === id) {
      abortControllerRef.current?.abort()
      setIsLoading(false)
      setActiveConversationId(null)
    }
  }

  // Lecture d'un fichier texte ou code côté client via FileReader
  function handleFileChange(e) {
    const file = e.target.files?.[0]
    // Réinitialise l'input pour pouvoir re-sélectionner le même fichier si besoin
    e.target.value = ''
    if (!file) {
      return
    }

    setComposerNotice('')

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setComposerNotice('Fichier trop volumineux (maximum 50 Ko pour un fichier texte ou code).')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : ''
      if (!content.trim()) {
        setComposerNotice('Le fichier sélectionné est vide.')
        return
      }
      setAttachment({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        content,
      })
    }
    reader.onerror = () => {
      setComposerNotice('Impossible de lire ce fichier. Choisis un fichier texte ou code.')
    }
    reader.readAsText(file)
  }

  // Active ou arrête la dictée vocale (Web Speech API native du navigateur)
  function handleToggleVoice() {
    setComposerNotice('')

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    const SpeechRecognitionAPI =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition)

    if (!SpeechRecognitionAPI) {
      setComposerNotice("La dictée vocale n'est pas prise en charge par ce navigateur.")
      return
    }

    try {
      const recognition = new SpeechRecognitionAPI()
      recognition.lang = 'fr-FR'
      recognition.interimResults = false
      recognition.continuous = false

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim()
        if (transcript) {
          setQuestion((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript))
        }
      }

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setComposerNotice("Accès au microphone refusé par le navigateur.")
        } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
          setComposerNotice('Impossible de transcrire la dictée vocale. Réessaie.')
        }
        setIsListening(false)
      }

      recognition.onend = () => {
        setIsListening(false)
      }

      recognitionRef.current = recognition
      setIsListening(true)
      recognition.start()
    } catch {
      setComposerNotice('Impossible de démarrer la dictée vocale.')
      setIsListening(false)
    }
  }

  // Envoie la question (avec son éventuel tag "/" et fichier joint) à Gemini de manière immuable
  async function sendQuestion() {
    let rawQuestion = question.trim()
    let effectiveTag = activeTag

    // Si un tag exact a été collé directement en début de requête (ex. "/quiz les hooks")
    if (!effectiveTag && rawQuestion) {
      const inlineMatch = rawQuestion.match(/^(\/[a-zA-Z]+)\s+([\s\S]+)$/)
      if (inlineMatch) {
        const matched = ASSISTANT_TAGS.find(
          (item) => item.tag === inlineMatch[1].toLowerCase(),
        )
        if (matched) {
          effectiveTag = matched
          rawQuestion = inlineMatch[2].trim()
        }
      }
    }

    const currentAttachment = attachment
    if ((!rawQuestion && !currentAttachment) || isLoading) {
      return
    }

    // Historique des échanges précédents de la conversation active (mémoire de suivi)
    const previousMessages = activeMessages

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    }

    const displayQuestion =
      rawQuestion || `Analyse et explique le fichier ${currentAttachment.name}`
    const basePrompt = currentAttachment
      ? `${displayQuestion}\n\nContenu du fichier joint (${currentAttachment.name}) :\n${currentAttachment.content}`
      : displayQuestion
    const promptForAI = effectiveTag
      ? `Mode demandé (${effectiveTag.tag}) : ${effectiveTag.instruction}\n\n${basePrompt}`
      : basePrompt

    // Effacement automatique du champ, du tag et de la pièce jointe dès l'envoi
    setQuestion('')
    setActiveTag(null)
    setIsTagMenuDismissed(false)
    setHighlightedTagIndex(0)
    setAttachment(null)
    setComposerNotice('')

    const userMessage = {
      id: createId('user'),
      role: 'user',
      text: displayQuestion,
      tag: effectiveTag ? effectiveTag.tag : null,
      attachmentName: currentAttachment ? currentAttachment.name : null,
    }

    let targetConversationId = activeConversation?.id || null
    const todayLabel = formatShortToday()

    if (!targetConversationId) {
      targetConversationId = createId('conv')
      const newConversation = {
        id: targetConversationId,
        title: buildConversationTitle(displayQuestion),
        projectId: selectedProjectId,
        updatedAt: todayLabel,
        messages: [userMessage],
      }
      setConversations((prev) => [newConversation, ...prev])
      setActiveConversationId(targetConversationId)
    } else {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetConversationId
            ? {
                ...conv,
                updatedAt: todayLabel,
                messages: [...conv.messages, userMessage],
              }
            : conv,
        ),
      )
    }

    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller
    const nextLoadingLabel =
      effectiveTag?.studioFormatId === 'image'
        ? 'Création du visuel…'
        : effectiveTag?.studioFormatId === 'video'
          ? 'Création de la capsule vidéo…'
          : "L'assistant réfléchit…"
    setLoadingLabel(nextLoadingLabel)
    setIsLoading(true)

    const extraSystemContext = buildActiveToolsContext(enabledTools, favoris, taches)

    try {
      const studioMediaFormatId = effectiveTag?.studioFormatId || null

      if (studioMediaFormatId) {
        const formatMeta = STUDIO_FORMATS.find((fmt) => fmt.id === studioMediaFormatId) || {
          id: studioMediaFormatId,
          label: studioMediaFormatId === 'image' ? 'Image / Visuel' : 'Video Overview',
          icon: studioMediaFormatId === 'image' ? 'bi-image' : 'bi-play-btn',
        }

        const mediaContent = await generateStudioArtifact({
          formatId: studioMediaFormatId,
          topic: displayQuestion,
          history: previousMessages,
          attachment: currentAttachment,
          extraSystemContext,
          signal: controller.signal,
          language,
        })

        const artifactTitle =
          (typeof mediaContent === 'object' && mediaContent?.title) ||
          `${formatMeta.label} — ${buildConversationTitle(displayQuestion)}`

        const newArtifact = {
          id: createId(`art-${formatMeta.id}`),
          formatId: formatMeta.id,
          formatLabel: formatMeta.label,
          icon: formatMeta.icon,
          title: artifactTitle,
          createdAt: formatShortToday(),
          content: mediaContent,
        }

        const cleanSvg =
          studioMediaFormatId === 'image' ? sanitizeSvgMarkup(mediaContent?.svg) : ''
        const sceneCount = Array.isArray(mediaContent?.scenes) ? mediaContent.scenes.length : 0

        const assistantMessage =
          studioMediaFormatId === 'image'
            ? {
                id: createId('assistant'),
                role: 'assistant',
                text:
                  (typeof mediaContent?.caption === 'string' && mediaContent.caption.trim()) ||
                  `Visuel « ${artifactTitle} » généré.`,
                imageSvg: cleanSvg,
                imageTitle: artifactTitle,
                artifactId: newArtifact.id,
                mediaKind: 'image',
              }
            : {
                id: createId('assistant'),
                role: 'assistant',
                text: `Capsule vidéo « ${artifactTitle} » générée (${sceneCount} scènes). Tu peux la lire ou la télécharger en vidéo .webm HD depuis le Studio.`,
                artifactId: newArtifact.id,
                mediaKind: 'video',
              }

        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === targetConversationId
              ? {
                  ...conv,
                  updatedAt: formatShortToday(),
                  messages: [...conv.messages, assistantMessage],
                  artifacts: [newArtifact, ...(conv.artifacts || [])],
                }
              : conv,
          ),
        )

        if (studioMediaFormatId === 'video') {
          setIsStudioOpen(true)
          setActiveArtifactId(newArtifact.id)
        }
      } else {
        const responseText = await askAssistant(
          promptForAI,
          controller.signal,
          previousMessages,
          extraSystemContext,
          language,
        )
        const assistantMessage = {
          id: createId('assistant'),
          role: 'assistant',
          text: responseText,
        }
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === targetConversationId
              ? {
                  ...conv,
                  updatedAt: formatShortToday(),
                  messages: [...conv.messages, assistantMessage],
                }
              : conv,
          ),
        )
      }
    } catch (err) {
      if (axios.isCancel(err) || err?.name === 'AbortError' || controller.signal.aborted) {
        return
      }
      const errorMessage = {
        id: createId('error'),
        role: 'error',
        text: getAIErrorMessage(err),
      }
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetConversationId
            ? {
                ...conv,
                messages: [...conv.messages, errorMessage],
              }
            : conv,
        ),
      )
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }

  // Interrompt la requête Gemini en cours via l'AbortController (façon ChatGPT / Gemini)
  function handleStopGeneration() {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    setIsLoading(false)
    textareaRef.current?.focus()
  }

  // Génère un artefact du Studio pédagogique et le sauvegarde dans la conversation (localStorage)
  async function handleGenerateArtifact(format, topicInput) {
    if (isGeneratingArtifact) {
      return
    }

    const effectiveTopic = topicInput || activeConversation?.title || attachment?.name || ''
    if (!effectiveTopic && activeMessages.length === 0 && !attachment) {
      setStudioError(
        'Pose d’abord une question, importe un fichier ou saisis un sujet dans le Studio.',
      )
      return
    }

    studioAbortRef.current?.abort()
    const controller = new AbortController()
    studioAbortRef.current = controller

    setIsGeneratingArtifact(true)
    setGeneratingFormatId(format.id)
    setStudioError('')

    const extraSystemContext = buildActiveToolsContext(enabledTools, favoris, taches)

    try {
      const content = await generateStudioArtifact({
        formatId: format.id,
        topic: topicInput,
        history: activeMessages,
        attachment,
        extraSystemContext,
        signal: controller.signal,
        language,
      })

      const todayLabel = formatShortToday()
      const artifactTitle =
        (typeof content === 'object' && content?.title) ||
        `${format.label} — ${buildConversationTitle(effectiveTopic || 'Cours SkillUp')}`

      const newArtifact = {
        id: createId(`art-${format.id}`),
        formatId: format.id,
        formatLabel: format.label,
        icon: format.icon,
        title: artifactTitle,
        createdAt: todayLabel,
        content,
      }

      let targetConversationId = activeConversation?.id || null
      if (!targetConversationId) {
        targetConversationId = createId('conv')
        const newConversation = {
          id: targetConversationId,
          title: buildConversationTitle(effectiveTopic || format.label),
          projectId: selectedProjectId,
          updatedAt: todayLabel,
          messages: [],
          artifacts: [newArtifact],
        }
        setConversations((prev) => [newConversation, ...prev])
        setActiveConversationId(targetConversationId)
      } else {
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === targetConversationId
              ? {
                  ...conv,
                  updatedAt: todayLabel,
                  artifacts: [newArtifact, ...(conv.artifacts || [])],
                }
              : conv,
          ),
        )
      }

      setActiveArtifactId(newArtifact.id)
    } catch (err) {
      if (axios.isCancel(err)) {
        return
      }
      setStudioError(getAIErrorMessage(err))
    } finally {
      if (!controller.signal.aborted) {
        setIsGeneratingArtifact(false)
        setGeneratingFormatId(null)
      }
    }
  }

  // Supprime un artefact du Studio de manière immuable
  function handleDeleteArtifact(artifactId) {
    if (!activeConversation) {
      return
    }
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversation.id
          ? {
              ...conv,
              artifacts: (conv.artifacts || []).filter((art) => art.id !== artifactId),
            }
          : conv,
      ),
    )
    if (activeArtifactId === artifactId) {
      setActiveArtifactId(null)
    }
  }

  // Exporte un artefact du Studio en fichier texte (.txt)
  function handleExportArtifact(artifact) {
    if (!artifact) {
      return
    }
    const text = serializeArtifactToText(artifact)
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const slug = artifact.title
      .toLowerCase()
      .replace(/[^a-z0-9àâéèêëîïôùûç]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40)
    link.href = url
    link.download = `skillup-studio-${slug || artifact.formatId}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  function handleSubmit(e) {
    e.preventDefault()
    sendQuestion()
  }

  // Navigation dans la liste des tags "/" ou envoi sur Entrée (Maj + Entrée = nouvelle ligne)
  function handleKeyDown(e) {
    if (showTagMenu) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setHighlightedTagIndex((prev) => (prev + 1) % filteredTags.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHighlightedTagIndex((prev) => (prev - 1 + filteredTags.length) % filteredTags.length)
        return
      }
      if ((e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) || e.key === 'Tab') {
        e.preventDefault()
        handleSelectTag(filteredTags[safeTagIndex])
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setIsTagMenuDismissed(true)
        return
      }
    }

    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      sendQuestion()
    }
  }

  const isButtonDisabled = (!question.trim() && !attachment) || isLoading
  const showWelcomeStage = activeMessagesCount === 0 && !isLoading

  return (
    <div className="assistant-workspace">
      {/* Voile d'arrière-plan pour fermer la barre latérale ou le Studio en mode tiroir */}
      {(isSidebarOpen || isStudioOpen) && (
        <div
          className={`assistant-sidebar-backdrop ${isSidebarOpen ? 'd-lg-none' : 'd-xl-none'}`}
          onClick={() => {
            setIsSidebarOpen(false)
            setIsStudioOpen(false)
          }}
          aria-hidden="true"
        ></div>
      )}

      {/* Barre latérale autonome : projets/dossiers, outils IA, aide-mémoire et historique */}
      <AssistantSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={setSelectedProjectId}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        enabledTools={enabledTools}
        onToggleTool={handleToggleTool}
        onActivateTag={handleActivateTagFromSidebar}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewConversation={handleNewConversation}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onTogglePinConversation={handleTogglePinConversation}
        onRenameConversation={handleRenameConversation}
        onExportConversation={handleExportConversation}
      />

      {/* Zone centrale : accueil étoile orange ou fil de conversation + boîte d'envoi unifiée */}
      <div className="assistant-main">
        {/* Barre d'actions supérieure : tiroir Historique (< 992 px), titre actif et bouton Studio */}
        <div className="assistant-topbar mb-3">
          <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0 overflow-hidden">
            <button
              type="button"
              className="btn-glass assistant-mobile-toggle d-lg-none flex-shrink-0"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Ouvrir l'historique et les projets"
              aria-expanded={isSidebarOpen}
              aria-controls="assistant-sidebar"
            >
              <i className="bi bi-layout-sidebar-inset" aria-hidden="true"></i>
              <span className="d-none d-sm-inline">Historique</span>
            </button>

            {!showWelcomeStage && (
              <h1 className="visually-hidden">Assistant pédagogique</h1>
            )}
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            {!showWelcomeStage && (
              <button
                type="button"
                className="btn-glass assistant-mobile-toggle d-lg-none"
                onClick={handleNewConversation}
                aria-label="Nouvelle conversation"
                title="Nouvelle conversation"
              >
                <i className="bi bi-plus-lg" aria-hidden="true"></i>
              </button>
            )}

            <button
              type="button"
              className={`btn-glass assistant-studio-toggle ${isStudioOpen ? 'is-active' : ''}`}
              onClick={() => setIsStudioOpen((prev) => !prev)}
              aria-expanded={isStudioOpen}
              aria-controls="assistant-studio-panel"
            >
              <i className="bi bi-grid-1x2-fill" aria-hidden="true"></i>
              <span>Studio</span>
            </button>
          </div>
        </div>

        {/* Fil de conversation défilant avec auto-scroll et scrollbar invisible */}
        <section
          ref={threadRef}
          className={`assistant-thread ${showWelcomeStage ? 'is-welcome' : ''}`}
          aria-label="Conversation avec l'assistant"
        >
          {showWelcomeStage ? (
            <div className="assistant-welcome">
              {/* Logo officiel SkillUp lumineux au centre de l'écran d'accueil */}
              <div className="assistant-ember-emblem" aria-hidden="true">
                <div className="assistant-ember-aura"></div>
                <SkillUpLogo size={72} className="position-relative" />
              </div>

              <h1 className="assistant-welcome-title">Assistant pédagogique</h1>
              <p className="assistant-welcome-subtitle">
                Comment puis-je t&apos;aider dans tes cours aujourd&apos;hui ?
              </p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {activeMessages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="chat-row is-user">
                      <div className="chat-bubble-user">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <span className="chat-bubble-meta">Vous</span>
                          {msg.tag && <span className="chat-tag-badge">{msg.tag}</span>}
                        </div>
                        {msg.attachmentName && (
                          <div className="chat-attachment-tag mb-2">
                            <i className="bi bi-paperclip" aria-hidden="true"></i>
                          <span className="text-truncate" translate="no">{msg.attachmentName}</span>
                          </div>
                        )}
                        <div className="chat-bubble-text" translate="no" dir="auto">{msg.text}</div>
                      </div>
                    </div>
                  )
                }

                if (msg.role === 'error') {
                  return (
                    <div key={msg.id} className="chat-row is-assistant">
                      <div className="chat-bubble-error">
                        <ErrorMessage message={msg.text} />
                      </div>
                    </div>
                  )
                }

                const isCopied = copiedMessageId === msg.id

                return (
                  <div key={msg.id} className="chat-row is-assistant">
                    <article className="glass ai-answer chat-bubble-assistant">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <SkillUpLogo size={34} />
                          <span className="fw-bold">Assistant SkillUp</span>
                        </div>
                        <span className="text-subtle-skillup">
                          Générée par l&apos;IA · vérifie les points importants
                        </span>
                      </div>

                      {msg.imageSvg && (
                        <div className="chat-image-frame mb-3">
                          <img
                            src={svgToDataUrl(msg.imageSvg)}
                            alt={msg.imageTitle || 'Visuel pédagogique SkillUp'}
                            translate="no"
                            className="studio-image-preview"
                          />
                        </div>
                      )}

                      <div translate="no" dir="auto">{msg.text}</div>

                      {(msg.imageSvg || msg.mediaKind === 'video') && (
                        <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
                          {msg.imageSvg && (
                            <>
                              <button
                                type="button"
                                className="btn-skillup btn-sm"
                                onClick={() => {
                                  downloadSvgAsPng(msg.imageSvg, msg.imageTitle || 'visuel').catch(
                                    () => {
                                      setComposerNotice(
                                        "Impossible d'exporter le PNG. Essaie l'export .svg.",
                                      )
                                    },
                                  )
                                }}
                              >
                                <i className="bi bi-download me-1" aria-hidden="true"></i>
                                PNG
                              </button>
                              <button
                                type="button"
                                className="btn-glass btn-sm"
                                onClick={() =>
                                  downloadSvgFile(msg.imageSvg, msg.imageTitle || 'visuel')
                                }
                              >
                                <i className="bi bi-filetype-svg me-1" aria-hidden="true"></i>
                                SVG
                              </button>
                            </>
                          )}
                          {msg.artifactId && (
                            <button
                              type="button"
                              className="btn-glass btn-sm"
                              onClick={() => {
                                setIsStudioOpen(true)
                                setActiveArtifactId(msg.artifactId)
                              }}
                            >
                              <i
                                className={`bi ${
                                  msg.mediaKind === 'video' ? 'bi-play-btn' : 'bi-grid-1x2'
                                } me-1 text-accent`}
                                aria-hidden="true"
                              ></i>
                              {msg.mediaKind === 'video'
                                ? 'Ouvrir la vidéo dans le Studio'
                                : 'Ouvrir dans le Studio'}
                            </button>
                          )}
                        </div>
                      )}

                      <div className="chat-answer-actions">
                        <button
                          type="button"
                          className={`chat-copy-btn ${isCopied ? 'is-copied' : ''}`}
                          onClick={() => handleCopyAnswer(msg)}
                          aria-label={
                            isCopied
                              ? 'Réponse copiée dans le presse-papiers'
                              : 'Copier la réponse'
                          }
                          title={isCopied ? 'Copié' : 'Copier'}
                        >
                          <i
                            className={`bi ${isCopied ? 'bi-check2' : 'bi-copy'}`}
                            aria-hidden="true"
                          ></i>
                        </button>
                      </div>
                    </article>
                  </div>
                )
              })}

              {/* Animation vectorielle sans fond (logo SkillUp animé + texte shimmer + barre lumineuse) */}
              {isLoading && (
                <div className="chat-row is-assistant">
                  <AssistantThinkingLoader label={loadingLabel} />
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </section>

        {/* Boîte de message unifiée .glass : saisie, tags "/", fichier texte, dictée vocale et envoi */}
        <div className="assistant-composer-wrap">
          {/* Petite liste contextuelle des tags ouverte automatiquement quand l'utilisateur tape "/" */}
          {showTagMenu && (
            <div
              className="glass assistant-tag-menu"
              role="listbox"
              aria-label="Commandes disponibles"
            >
              <div className="assistant-tag-menu-header">
                <span className="eyebrow">Tags /</span>
                <span className="text-subtle-skillup">↑↓ · Entrée · Échap</span>
              </div>
              <div className="assistant-tag-menu-list">
                {filteredTags.map((command, idx) => {
                  const isHighlighted = idx === safeTagIndex
                  return (
                    <button
                      key={command.tag}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      className={`assistant-tag-option ${isHighlighted ? 'is-highlighted' : ''}`}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        handleSelectTag(command)
                      }}
                      onMouseEnter={() => setHighlightedTagIndex(idx)}
                    >
                      <span className="assistant-tag-option-icon" aria-hidden="true">
                        <i className={`bi ${command.icon}`}></i>
                      </span>
                      <span className="min-w-0 flex-grow-1 text-start">
                        <span className="d-block fw-bold small text-accent">{command.tag}</span>
                        <span className="d-block text-muted-skillup small text-truncate">
                          {command.description}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="glass assistant-composer">
            {/* Pilules actives : tag "/" sélectionné et/ou pièce jointe */}
            {(activeTag || attachment) && (
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                {activeTag && (
                  <span className="assistant-tag-pill">
                    <i className={`bi ${activeTag.icon}`} aria-hidden="true"></i>
                    <span>{activeTag.tag}</span>
                    <button
                      type="button"
                      className="assistant-attachment-remove"
                      onClick={() => setActiveTag(null)}
                      aria-label={`Retirer le tag ${activeTag.tag}`}
                    >
                      <i className="bi bi-x" aria-hidden="true"></i>
                    </button>
                  </span>
                )}

                {attachment && (
                  <span className="glass-inner assistant-attachment-pill">
                    <i className="bi bi-file-earmark-text text-accent" aria-hidden="true"></i>
                    <span className="text-truncate" style={{ maxWidth: '220px' }}>
                      {attachment.name}
                    </span>
                    <span className="text-subtle-skillup tabular-nums">({attachment.sizeKb} Ko)</span>
                    <button
                      type="button"
                      className="assistant-attachment-remove"
                      onClick={() => setAttachment(null)}
                      aria-label="Retirer le fichier joint"
                    >
                      <i className="bi bi-x" aria-hidden="true"></i>
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* Message d'information éventuel (fichier invalide ou micro indisponible) */}
            {composerNotice && (
              <div className="skillup-field-error mb-2 mt-0" role="alert">
                <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                <span>{composerNotice}</span>
              </div>
            )}

            <label htmlFor="ai-question" className="visually-hidden">
              Ta question
            </label>

            <div className="assistant-input-row">
              <SkillUpLogo size={22} className="mt-1" />
              <textarea
                ref={textareaRef}
                id="ai-question"
                className="assistant-textarea"
                rows="2"
                placeholder="Pose ta question ou tape / pour choisir un tag…"
                value={question}
                onChange={(e) => handleQuestionChange(e.target.value)}
                onKeyDown={handleKeyDown}
              ></textarea>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              className="visually-hidden"
              accept=".txt,.md,.js,.jsx,.ts,.tsx,.html,.css,.json,.py,.sql,.java,.c,.cpp,.csv,.xml"
              onChange={handleFileChange}
              aria-label="Importer un fichier texte ou code"
            />

            <div className="assistant-composer-bar">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <button
                  type="button"
                  className="composer-tool-btn"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Joindre un fichier texte ou code"
                  title="Joindre un fichier texte ou code (max 50 Ko)"
                >
                  <i className="bi bi-paperclip" aria-hidden="true"></i>
                  <span className="d-none d-sm-inline">Fichier</span>
                </button>

                <button
                  type="button"
                  className={`composer-tool-btn ${isListening ? 'is-listening' : ''}`}
                  onClick={handleToggleVoice}
                  aria-label={
                    isListening ? 'Arrêter la dictée vocale' : 'Démarrer la dictée vocale'
                  }
                  aria-pressed={isListening}
                  title="Dictée vocale (français)"
                >
                  <i
                    className={`bi ${isListening ? 'bi-mic-fill' : 'bi-mic'}`}
                    aria-hidden="true"
                  ></i>
                  <span className="d-none d-sm-inline">
                    {isListening ? 'Écoute…' : 'Vocal'}
                  </span>
                </button>
              </div>

              {isLoading ? (
                <button
                  type="button"
                  className="assistant-stop-btn"
                  onClick={handleStopGeneration}
                  aria-label="Arrêter la génération en cours"
                >
                  <i className="bi bi-stop-fill" aria-hidden="true"></i>
                  <span>Arrêter</span>
                </button>
              ) : (
                <button
                  type="submit"
                  className="btn-skillup assistant-send-btn"
                  disabled={isButtonDisabled}
                >
                  <span>Poser la question</span>
                  <i className="bi bi-arrow-up" aria-hidden="true"></i>
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Panneau Studio pédagogique (façon NotebookLM, docké à droite sur >= 1200 px, tiroir sinon) */}
      <StudioPanel
        isOpen={isStudioOpen}
        isExpanded={isStudioExpanded}
        onClose={() => {
          setIsStudioOpen(false)
          setIsStudioExpanded(false)
        }}
        onToggleExpand={() => setIsStudioExpanded((prev) => !prev)}
        artifacts={activeArtifacts}
        activeArtifactId={activeArtifactId}
        onSelectArtifact={setActiveArtifactId}
        onDeleteArtifact={handleDeleteArtifact}
        onGenerateArtifact={handleGenerateArtifact}
        onExportArtifact={handleExportArtifact}
        isGenerating={isGeneratingArtifact}
        generatingFormatId={generatingFormatId}
        studioError={studioError}
        hasConversationSource={activeMessagesCount > 0 || Boolean(attachment)}
      />
    </div>
  )
}

const LocalizedAssistant = withLocalization(Assistant)

export default LocalizedAssistant

