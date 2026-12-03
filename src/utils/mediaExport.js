// Utilitaires 100 % frontend pour sécuriser les visuels SVG, exporter en PNG/SVG
// et rendre une vraie capsule vidéo .webm via HTML5 Canvas + MediaRecorder

const FORBIDDEN_SVG_TAGS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'audio',
  'video',
  'link',
  'meta',
  'base',
  'style',
  'animate',
  'set',
])

// Nettoie un code SVG généré par l'IA avant affichage dans <img> (défense anti-XSS)
export function sanitizeSvgMarkup(rawSvg) {
  if (typeof rawSvg !== 'string' || !rawSvg.trim()) {
    return ''
  }

  const trimmed = rawSvg
    .trim()
    .replace(/^```(?:svg|xml|html)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  const start = trimmed.search(/<svg[\s>]/i)
  const end = trimmed.toLowerCase().lastIndexOf('</svg>')
  if (start === -1 || end === -1 || end <= start) {
    return ''
  }

  const slice = trimmed.slice(start, end + 6)
  // Échappe les "&" bruts dans les libellés (ex. "useState & useEffect") pour éviter un parsererror XML
  const xmlSafeSlice = slice.replace(
    /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g,
    '&amp;',
  )

  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') {
    return ''
  }

  const parser = new DOMParser()
  const doc = parser.parseFromString(xmlSafeSlice, 'image/svg+xml')
  const svgEl = doc.documentElement

  if (!svgEl || svgEl.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
    return ''
  }

  // Supprime récursivement toute balise interdite et tout attribut dangereux
  function cleanNode(node) {
    const children = Array.from(node.childNodes)
    children.forEach((child) => {
      if (child.nodeType === 1) {
        const tag = child.nodeName.toLowerCase()
        if (FORBIDDEN_SVG_TAGS.has(tag)) {
          node.removeChild(child)
          return
        }
        Array.from(child.attributes).forEach((attr) => {
          const name = attr.name.toLowerCase()
          const val = (attr.value || '').trim()
          if (name.startsWith('on')) {
            child.removeAttribute(attr.name)
            return
          }
          if (
            (name === 'href' || name === 'xlink:href' || name === 'src') &&
            !val.startsWith('#')
          ) {
            child.removeAttribute(attr.name)
            return
          }
          if (/javascript:|data:|url\(\s*['"]?https?:/i.test(val)) {
            child.removeAttribute(attr.name)
          }
        })
        cleanNode(child)
      }
    })
  }

  Array.from(svgEl.attributes).forEach((attr) => {
    const name = attr.name.toLowerCase()
    if (name.startsWith('on')) {
      svgEl.removeAttribute(attr.name)
    }
  })

  cleanNode(svgEl)

  if (!svgEl.getAttribute('xmlns')) {
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  }
  if (!svgEl.getAttribute('viewBox')) {
    svgEl.setAttribute('viewBox', '0 0 800 500')
  }

  return new XMLSerializer().serializeToString(svgEl)
}

// Convertit un SVG nettoyé en Data URL sûre utilisable dans <img src="...">
export function svgToDataUrl(cleanSvg) {
  if (!cleanSvg) {
    return ''
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cleanSvg)}`
}

// Normalise un nom de fichier propre pour les téléchargements
export function buildMediaSlug(title, fallback = 'skillup-media') {
  const slug = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9àâéèêëîïôùûç]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 44)
  return slug || fallback
}

// Déclenche le téléchargement navigateur d'un Blob
export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Télécharge le visuel au format .svg
export function downloadSvgFile(cleanSvg, title) {
  if (!cleanSvg) {
    return
  }
  const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' })
  triggerBlobDownload(blob, `skillup-image-${buildMediaSlug(title, 'visuel')}.svg`)
}

// Convertit le SVG nettoyé en PNG HD (1600x1000) via HTML5 Canvas et lance le téléchargement
export function downloadSvgAsPng(
  cleanSvg,
  title,
  width = 1600,
  height = 1000,
  backgroundColor = '#07080A',
) {
  return new Promise((resolve, reject) => {
    if (!cleanSvg) {
      reject(new Error('SVG invalide'))
      return
    }
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas indisponible'))
          return
        }
        ctx.fillStyle = backgroundColor
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('Export PNG impossible'))
            return
          }
          triggerBlobDownload(blob, `skillup-image-${buildMediaSlug(title, 'visuel')}.png`)
          resolve()
        }, 'image/png')
      } catch (err) {
        reject(err)
      }
    }
    img.onerror = () => reject(new Error('Chargement du visuel impossible'))
    img.src = svgToDataUrl(cleanSvg)
  })
}

// Découpe un texte en lignes adaptées à une largeur Canvas maximale (100 % immuable)
function wrapCanvasText(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) {
    return []
  }

  const lines = words.reduce((acc, word) => {
    if (acc.length === 0) {
      return [word]
    }
    const last = acc[acc.length - 1]
    const candidate = `${last} ${word}`
    if (ctx.measureText(candidate).width <= maxWidth) {
      return [...acc.slice(0, -1), candidate]
    }
    return [...acc, word]
  }, [])

  if (lines.length <= maxLines) {
    return lines
  }

  const kept = lines.slice(0, maxLines)
  const lastLine = kept[kept.length - 1]
  return [...kept.slice(0, -1), `${lastLine.slice(0, Math.max(0, lastLine.length - 1))}…`]
}

// Dessine un rectangle aux coins arrondis sur le contexte Canvas
function fillRoundRect(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

// Dessine une frame HD 1280x720 de la capsule vidéo SkillUp
function drawVideoSceneFrame(ctx, width, height, { deckTitle, scene, sceneIndex, totalScenes, sceneProgress, overallProgress }) {
  // Fond sombre SkillUp
  const bgGrad = ctx.createLinearGradient(0, 0, width, height)
  bgGrad.addColorStop(0, '#0D0F14')
  bgGrad.addColorStop(1, '#07080A')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, width, height)

  // Halo radial orange animé en haut à droite
  const glowX = width * 0.84 + Math.sin(overallProgress * Math.PI * 2) * 30
  const glowY = height * 0.16
  const glow = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, 340)
  glow.addColorStop(0, 'rgba(255, 107, 44, 0.32)')
  glow.addColorStop(1, 'rgba(255, 107, 44, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)

  // Halo mint discret en bas à gauche
  const mintGlow = ctx.createRadialGradient(140, height - 110, 10, 140, height - 110, 260)
  mintGlow.addColorStop(0, 'rgba(143, 230, 201, 0.14)')
  mintGlow.addColorStop(1, 'rgba(143, 230, 201, 0)')
  ctx.fillStyle = mintGlow
  ctx.fillRect(0, 0, width, height)

  // Animation douce d'entrée de scène (fade + légère montée)
  const enterAlpha = Math.min(1, sceneProgress * 4.5)
  const exitAlpha = sceneProgress > 0.9 ? Math.max(0, (1 - sceneProgress) * 10) : 1
  const alpha = Math.min(enterAlpha, exitAlpha)
  const slideOffset = (1 - enterAlpha) * 18

  // En-tête fixe : marque SkillUp + compteur de scènes
  ctx.save()
  ctx.font = '700 20px Urbanist, system-ui, sans-serif'
  ctx.fillStyle = '#FF9A5E'
  ctx.fillText('SKILLUP STUDIO · VIDEO', 64, 62)

  const counterText = `SCÈNE ${String(sceneIndex + 1).padStart(2, '0')} / ${String(totalScenes).padStart(2, '0')}`
  ctx.font = '700 18px Urbanist, system-ui, sans-serif'
  ctx.fillStyle = 'rgba(244, 245, 247, 0.72)'
  const counterWidth = ctx.measureText(counterText).width
  ctx.fillText(counterText, width - 64 - counterWidth, 62)

  // Sous-titre global discret
  if (deckTitle) {
    ctx.font = '500 16px Urbanist, system-ui, sans-serif'
    ctx.fillStyle = 'rgba(244, 245, 247, 0.45)'
    ctx.fillText(deckTitle.slice(0, 72), 64, 90)
  }

  // Contenu animé de la scène
  ctx.globalAlpha = alpha
  ctx.translate(0, slideOffset)

  // Pilule badge de chapitre
  const badgeLabel = (scene.badge || `Scène ${sceneIndex + 1}`).toUpperCase()
  ctx.font = '700 15px Urbanist, system-ui, sans-serif'
  const badgeW = Math.min(340, ctx.measureText(badgeLabel).width + 36)
  fillRoundRect(ctx, 64, 128, badgeW, 34, 17)
  ctx.fillStyle = 'rgba(255, 107, 44, 0.22)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 154, 94, 0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = '#FFB585'
  ctx.fillText(badgeLabel, 82, 150)

  // Titre de la scène
  ctx.font = '800 42px Urbanist, system-ui, sans-serif'
  ctx.fillStyle = '#F4F5F7'
  const titleLines = wrapCanvasText(ctx, scene.title, width - 128, 2)
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, 64, 218 + idx * 50)
  })

  const afterTitleY = 218 + titleLines.length * 50 + 14

  // Encadré Point Clé
  let nextY = afterTitleY
  if (scene.keyPoint) {
    ctx.font = '600 24px Urbanist, system-ui, sans-serif'
    const kpLines = wrapCanvasText(ctx, scene.keyPoint, width - 190, 3)
    const boxH = Math.max(70, kpLines.length * 34 + 34)

    fillRoundRect(ctx, 64, nextY, width - 128, boxH, 18)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.055)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
    ctx.lineWidth = 1
    ctx.stroke()

    // Barre latérale orange
    fillRoundRect(ctx, 64, nextY, 6, boxH, 3)
    ctx.fillStyle = '#FF6B2C'
    ctx.fill()

    ctx.fillStyle = '#F4F5F7'
    kpLines.forEach((line, idx) => {
      ctx.fillText(line, 92, nextY + 42 + idx * 34)
    })

    nextY += boxH + 22
  }

  // Puces repères visuels
  const bullets = Array.isArray(scene.bullets) ? scene.bullets.slice(0, 3) : []
  if (bullets.length > 0 && nextY < height - 185) {
    ctx.font = '600 19px Urbanist, system-ui, sans-serif'
    bullets.forEach((bullet, idx) => {
      const y = nextY + idx * 36
      if (y > height - 170) {
        return
      }
      ctx.fillStyle = '#8FE6C9'
      ctx.beginPath()
      ctx.arc(76, y - 6, 4.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(244, 245, 247, 0.86)'
      const singleLine = wrapCanvasText(ctx, bullet, width - 170, 1)[0] || bullet
      ctx.fillText(singleLine, 94, y)
    })
  }

  // Bandeau sous-titres [CC] en bas
  if (scene.narration) {
    ctx.font = '500 19px Urbanist, system-ui, sans-serif'
    const subLines = wrapCanvasText(ctx, scene.narration, width - 180, 2)
    const subH = subLines.length * 28 + 26
    const subY = height - 42 - subH

    fillRoundRect(ctx, 64, subY, width - 128, subH, 14)
    ctx.fillStyle = 'rgba(7, 8, 10, 0.84)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = '#F4F5F7'
    subLines.forEach((line, idx) => {
      ctx.fillText(line, 88, subY + 32 + idx * 28)
    })
  }
  ctx.restore()

  // Barre de progression globale tout en bas
  const barY = height - 20
  fillRoundRect(ctx, 64, barY, width - 128, 6, 3)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
  ctx.fill()

  const filledW = Math.max(12, (width - 128) * Math.min(1, overallProgress))
  fillRoundRect(ctx, 64, barY, filledW, 6, 3)
  ctx.fillStyle = '#FF6B2C'
  ctx.fill()
}

// Vérifie si l'export vidéo navigateur (.webm) est pris en charge
export function isBrowserVideoExportSupported() {
  return (
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    typeof window.MediaRecorder === 'function' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'
  )
}

// Choisit le meilleur format WebM pris en charge par le navigateur
function pickSupportedVideoMime() {
  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
  if (typeof window.MediaRecorder?.isTypeSupported !== 'function') {
    return 'video/webm'
  }
  return candidates.find((mime) => window.MediaRecorder.isTypeSupported(mime)) || ''
}

// Génère un vrai fichier vidéo .webm (1280x720) à partir des scènes du Video Overview
export function exportScenesToWebm({
  title,
  scenes,
  sceneDurationMs = 3400,
  onProgress,
  signal,
}) {
  return new Promise((resolve, reject) => {
    if (!isBrowserVideoExportSupported()) {
      reject(new Error('UNSUPPORTED_VIDEO_EXPORT'))
      return
    }
    if (!Array.isArray(scenes) || scenes.length === 0) {
      reject(new Error('EMPTY_SCENES'))
      return
    }

    const width = 1280
    const height = 720
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      reject(new Error('CANVAS_UNAVAILABLE'))
      return
    }

    const mimeType = pickSupportedVideoMime()
    const stream = canvas.captureStream(30)
    const recorder = mimeType
      ? new window.MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 })
      : new window.MediaRecorder(stream)

    let chunks = []
    let frameId = null
    let finished = false
    const totalDurationMs = scenes.length * sceneDurationMs
    const startTime = performance.now()

    function cleanupStream() {
      if (frameId) {
        cancelAnimationFrame(frameId)
        frameId = null
      }
      stream.getTracks().forEach((track) => track.stop())
    }

    function handleAbort() {
      if (finished) {
        return
      }
      finished = true
      cleanupStream()
      if (recorder.state !== 'inactive') {
        recorder.stop()
      }
      reject(new Error('ABORTED'))
    }

    if (signal) {
      if (signal.aborted) {
        handleAbort()
        return
      }
      signal.addEventListener('abort', handleAbort, { once: true })
    }

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunks = [...chunks, event.data]
      }
    }

    recorder.onerror = () => {
      if (finished) {
        return
      }
      finished = true
      cleanupStream()
      if (signal) {
        signal.removeEventListener('abort', handleAbort)
      }
      reject(new Error('RECORDER_ERROR'))
    }

    recorder.onstop = () => {
      if (signal) {
        signal.removeEventListener('abort', handleAbort)
      }
      if (finished) {
        return
      }
      finished = true
      cleanupStream()
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' })
      triggerBlobDownload(blob, `skillup-video-${buildMediaSlug(title, 'capsule')}.webm`)
      resolve(blob)
    }

    recorder.start(250)

    function renderFrame(now) {
      if (finished) {
        return
      }
      const elapsed = now - startTime
      const overallProgress = Math.min(1, elapsed / totalDurationMs)
      const sceneIndex = Math.min(scenes.length - 1, Math.floor(elapsed / sceneDurationMs))
      const sceneElapsed = elapsed - sceneIndex * sceneDurationMs
      const sceneProgress = Math.min(1, Math.max(0, sceneElapsed / sceneDurationMs))

      drawVideoSceneFrame(ctx, width, height, {
        deckTitle: title,
        scene: scenes[sceneIndex],
        sceneIndex,
        totalScenes: scenes.length,
        sceneProgress,
        overallProgress,
      })

      if (typeof onProgress === 'function') {
        onProgress(Math.round(overallProgress * 100))
      }

      if (elapsed >= totalDurationMs) {
        if (recorder.state !== 'inactive') {
          recorder.stop()
        }
        return
      }

      frameId = requestAnimationFrame(renderFrame)
    }

    frameId = requestAnimationFrame(renderFrame)
  })
}
