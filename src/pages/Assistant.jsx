import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import axios from 'axios'
import AssistantSidebar from '../components/assistant/AssistantSidebar.jsx'
import StudioPanel from '../components/assistant/StudioPanel.jsx'
import useLocalStorage from '../hooks/useLocalStorage.js'
import { useLanguage } from '../i18n/languageCore.js'
import {
  AI_UNAVAILABLE_MESSAGE,
  askAssistant,
  generateStudioArtifact,
  getAIErrorMessage,
  isAssistantConfigured,
} from '../services/aiService.js'
import { EMPTY_LIST, ASSISTANT_TAGS, STORAGE_KEYS, STUDIO_FORMATS } from '../utils/constants.js'
import {
  sanitizeConversations,
  sanitizeEnabledTools,
  sanitizeProjects,
} from '../utils/assistantStorage.js'
import { sanitizeSvgMarkup } from '../utils/mediaExport.js'
import {
  formatShortToday,
  buildConversationTitle,
  createId,
  buildActiveToolsContext,
  serializeArtifactToText,
} from '../utils/assistantHelpers.js'
import AssistantComposer from '../components/assistant/AssistantComposer.jsx'
import AssistantThread from '../components/assistant/AssistantThread.jsx'

const MAX_ATTACHMENT_BYTES = 50 * 1024 // 50 Ko maximum pour un fichier texte/code

// Langue de la dictée vocale pour chaque langue de l'interface
const SPEECH_LANGUAGES = { fr: 'fr-FR', en: 'en-US', ar: 'ar-TN' }

// Page Assistant IA : barre latérale autonome + espace conversationnel + Studio pédagogique
// Clé Gemini présente ? Vérifié une fois au chargement (la clé ne change qu'au redémarrage de Vite)
const AI_AVAILABLE = isAssistantConfigured()
// L'indication technique n'apparaît que dans la console de développement, jamais à l'écran
if (!AI_AVAILABLE && import.meta.env.DEV) {
  console.warn('SkillUp : assistant désactivé. Ajoute VITE_AI_API_KEY dans .env.local puis relance npm run dev.')
}

function Assistant({ favoris = EMPTY_LIST, taches = EMPTY_LIST }) {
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
      // Langue de dictée = langue de l'interface (fr-FR par défaut)
      recognition.lang = SPEECH_LANGUAGES[language] || 'fr-FR'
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

    // Sans clé, on ne crée pas de conversation qui ne contiendrait qu'une erreur
    if (!AI_AVAILABLE) {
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
    if (!AI_AVAILABLE) {
      setStudioError(AI_UNAVAILABLE_MESSAGE)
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

  const isButtonDisabled = !AI_AVAILABLE || (!question.trim() && !attachment) || isLoading
  // Sans clé, l'avertissement reste affiché en permanence au-dessus de la saisie
  const displayedComposerNotice = composerNotice || (AI_AVAILABLE ? '' : AI_UNAVAILABLE_MESSAGE)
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
        <AssistantThread
          activeMessages={activeMessages}
          copiedMessageId={copiedMessageId}
          handleCopyAnswer={handleCopyAnswer}
          isLoading={isLoading}
          loadingLabel={loadingLabel}
          messagesEndRef={messagesEndRef}
          setActiveArtifactId={setActiveArtifactId}
          setComposerNotice={setComposerNotice}
          setIsStudioOpen={setIsStudioOpen}
          showWelcomeStage={showWelcomeStage}
          threadRef={threadRef}
        />

        {/* Boîte de message unifiée .glass : saisie, tags "/", fichier texte, dictée vocale et envoi */}
        <AssistantComposer
          activeTag={activeTag}
          attachment={attachment}
          composerNotice={displayedComposerNotice}
          fileInputRef={fileInputRef}
          filteredTags={filteredTags}
          handleFileChange={handleFileChange}
          handleKeyDown={handleKeyDown}
          handleQuestionChange={handleQuestionChange}
          handleSelectTag={handleSelectTag}
          handleStopGeneration={handleStopGeneration}
          handleSubmit={handleSubmit}
          handleToggleVoice={handleToggleVoice}
          isButtonDisabled={isButtonDisabled}
          isListening={isListening}
          isLoading={isLoading}
          question={question}
          safeTagIndex={safeTagIndex}
          setActiveTag={setActiveTag}
          setAttachment={setAttachment}
          setHighlightedTagIndex={setHighlightedTagIndex}
          showTagMenu={showTagMenu}
          textareaRef={textareaRef}
        />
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
        isAvailable={AI_AVAILABLE}
        unavailableMessage={AI_UNAVAILABLE_MESSAGE}
        hasConversationSource={activeMessagesCount > 0 || Boolean(attachment)}
      />
    </div>
  )
}

const LocalizedAssistant = withLocalization(Assistant)

export default LocalizedAssistant

