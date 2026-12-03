// Fonctions utilitaires de la page Assistant (titres, identifiants, contexte des outils, export texte)
import { formatDate, getUpcomingTasks } from './helpers.js'

// Formate la date courte du jour (JJ/MM/AAAA) pour l'historique des conversations
export function formatShortToday() {
  const now = new Date()
  const day = String(now.getDate()).padStart(2, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const year = now.getFullYear()
  return `${day}/${month}/${year}`
}

// Crée un titre court à partir de la première question posée
export function buildConversationTitle(text) {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (cleaned.length <= 42) {
    return cleaned
  }
  return `${cleaned.slice(0, 42)}…`
}

let nextIdSeq = 1

// Génère un identifiant unique stable même après rechargement localStorage
export function createId(prefix) {
  const seq = nextIdSeq
  nextIdSeq += 1
  return `${prefix}-${Date.now()}-${seq}`
}

// Construit le contexte système issu des Outils IA activés dans la barre latérale
export function buildActiveToolsContext(enabledTools, favoris, taches) {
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
export function serializeArtifactToText(artifact) {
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
