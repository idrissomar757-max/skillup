import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useEffect, useRef, useState } from 'react'
import { exportScenesToWebm, isBrowserVideoExportSupported } from '../../utils/mediaExport.js'

const SCENE_AUTO_DURATION_MS = 5000
const VOICE_START_FALLBACK_MS = 1400

// Lecteur Video Overview (capsule visuelle animée + voix off / sous-titres) dans le Studio SkillUp
function StudioVideoViewer({ artifact, onExport }) {
  const data = artifact?.content && typeof artifact.content === 'object' ? artifact.content : {}

  const scenes = (Array.isArray(data.scenes) ? data.scenes : [])
    .filter((scene) => scene && typeof scene.title === 'string')
    .map((scene, pos) => ({
      uid: scene.id || `vid-${pos}-${scene.title.slice(0, 10)}`,
      title: scene.title,
      badge:
        typeof scene.badge === 'string' && scene.badge.trim()
          ? scene.badge.trim()
          : `Scène ${pos + 1}`,
      keyPoint: typeof scene.keyPoint === 'string' ? scene.keyPoint.trim() : '',
      bullets: Array.isArray(scene.bullets)
        ? scene.bullets.filter((pt) => typeof pt === 'string' && pt.trim())
        : [],
      narration: typeof scene.narration === 'string' ? scene.narration.trim() : '',
    }))

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'

  const videoExportSupported = isBrowserVideoExportSupported()

  const [scenePos, setScenePos] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(!speechSupported)
  const [isExportingVideo, setIsExportingVideo] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [exportMessage, setExportMessage] = useState('')

  const sessionRef = useRef(0)
  const timerRef = useRef(null)
  const fallbackTimerRef = useRef(null)
  const exportAbortRef = useRef(null)

  function clearTimersAndVoice() {
    sessionRef.current += 1
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current)
      fallbackTimerRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }

  // Arrête proprement minuterie, voix off et export vidéo au démontage
  useEffect(() => {
    return () => {
      sessionRef.current += 1
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current)
      }
      exportAbortRef.current?.abort()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function playFromScene(startPos, muted) {
    if (scenes.length === 0) {
      return
    }
    clearTimersAndVoice()
    const sessionId = sessionRef.current

    function runScene(pos) {
      if (sessionRef.current !== sessionId) {
        return
      }
      if (pos >= scenes.length) {
        setIsPlaying(false)
        return
      }

      const activeScene = scenes[pos]
      setScenePos(pos)
      setIsPlaying(true)

      function advance() {
        if (sessionRef.current !== sessionId) {
          return
        }
        if (pos + 1 < scenes.length) {
          runScene(pos + 1)
        } else {
          setIsPlaying(false)
        }
      }

      if (!muted && speechSupported && activeScene.narration) {
        let didStart = false
        const utterance = new window.SpeechSynthesisUtterance(activeScene.narration)
        utterance.lang = 'fr-FR'
        utterance.rate = 1

        utterance.onstart = () => {
          didStart = true
          if (fallbackTimerRef.current) {
            clearTimeout(fallbackTimerRef.current)
            fallbackTimerRef.current = null
          }
        }

        utterance.onend = () => {
          if (sessionRef.current === sessionId) {
            timerRef.current = setTimeout(advance, 650)
          }
        }

        utterance.onerror = (event) => {
          if (sessionRef.current !== sessionId) {
            return
          }
          if (event?.error === 'canceled' || event?.error === 'interrupted') {
            return
          }
          timerRef.current = setTimeout(advance, SCENE_AUTO_DURATION_MS)
        }

        window.speechSynthesis.speak(utterance)

        // Secours si le navigateur n'a pas de voix TTS installée (évite tout blocage de scène)
        fallbackTimerRef.current = setTimeout(() => {
          if (sessionRef.current === sessionId && !didStart) {
            window.speechSynthesis.cancel()
            timerRef.current = setTimeout(advance, SCENE_AUTO_DURATION_MS)
          }
        }, VOICE_START_FALLBACK_MS)
      } else {
        timerRef.current = setTimeout(advance, SCENE_AUTO_DURATION_MS)
      }
    }

    runScene(startPos)
  }

  function handlePlayPause() {
    if (isPlaying) {
      clearTimersAndVoice()
      setIsPlaying(false)
      return
    }
    const startFrom = scenePos >= scenes.length - 1 ? 0 : scenePos
    playFromScene(startFrom, isMuted)
  }

  function handleRestart() {
    playFromScene(0, isMuted)
  }

  function handleJumpToScene(targetPos) {
    if (isPlaying) {
      playFromScene(targetPos, isMuted)
    } else {
      clearTimersAndVoice()
      setScenePos(targetPos)
    }
  }

  function handlePrev() {
    if (scenes.length <= 1) {
      return
    }
    const nextPos = scenePos === 0 ? scenes.length - 1 : scenePos - 1
    handleJumpToScene(nextPos)
  }

  function handleNext() {
    if (scenes.length <= 1) {
      return
    }
    const nextPos = scenePos >= scenes.length - 1 ? 0 : scenePos + 1
    handleJumpToScene(nextPos)
  }

  function handleToggleMute() {
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    if (isPlaying) {
      playFromScene(scenePos, nextMuted)
    }
  }

  // Enregistre la capsule animée en vrai fichier vidéo .webm (1280x720) côté navigateur
  async function handleExportVideo() {
    if (!videoExportSupported || scenes.length === 0 || isExportingVideo) {
      return
    }
    exportAbortRef.current?.abort()
    const controller = new AbortController()
    exportAbortRef.current = controller

    setIsExportingVideo(true)
    setExportProgress(0)
    setExportMessage('')

    try {
      await exportScenesToWebm({
        title: data.title || artifact.title,
        scenes,
        onProgress: setExportProgress,
        signal: controller.signal,
      })
      setExportMessage('Vidéo .webm téléchargée avec succès.')
    } catch (err) {
      if (err?.message !== 'ABORTED') {
        setExportMessage(
          'Export vidéo .webm indisponible sur ce navigateur. Utilise le lecteur ou l’export .txt.',
        )
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsExportingVideo(false)
        setExportProgress(0)
      }
    }
  }

  function handleCancelExportVideo() {
    exportAbortRef.current?.abort()
    exportAbortRef.current = null
    setIsExportingVideo(false)
    setExportProgress(0)
  }

  const safePos = scenes.length > 0 ? Math.min(scenePos, scenes.length - 1) : 0
  const currentScene = scenes[safePos] || null
  const progressPct = scenes.length > 0 ? Math.round(((safePos + 1) / scenes.length) * 100) : 0

  return (
    <div className="glass-inner studio-viewer-card">
      <div className="studio-viewer-toolbar">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="pill-cat">
            <i className={`bi ${artifact.icon} me-1`} aria-hidden="true"></i>
            {artifact.formatLabel}
          </span>
          {scenes.length > 0 && (
            <span className="studio-score-pill tabular-nums">
              Scène {safePos + 1} / {scenes.length}
            </span>
          )}
        </div>

        <button
          type="button"
          className="assistant-icon-btn"
          onClick={() => onExport(artifact)}
          aria-label="Exporter ce storyboard vidéo en .txt"
          title="Exporter .txt"
        >
          <i className="bi bi-download" aria-hidden="true"></i>
        </button>
      </div>

      {!currentScene ? (
        <p className="text-muted-skillup small mb-0">
          Aucune scène exploitable n’a été générée pour ce Video Overview.
        </p>
      ) : (
        <div className="d-flex flex-column gap-3">
          {/* Écran de lecture vidéo animé SkillUp */}
          <div className="studio-video-stage">
            <div className="studio-video-ambient" aria-hidden="true" />
            <div className="studio-video-topbar">
              <span className="studio-video-badge">{currentScene.badge}</span>
              <span className={`studio-video-status ${isPlaying ? 'is-live' : ''}`}>
                <span className="studio-video-dot" aria-hidden="true" />
                {isPlaying ? 'Lecture' : 'Pause'}
              </span>
            </div>

            <div key={currentScene.uid} className="studio-video-content">
              <h3 className="h5 fw-bold mb-2">{currentScene.title}</h3>
              {currentScene.keyPoint && (
                <div className="studio-video-keypoint mb-2">{currentScene.keyPoint}</div>
              )}
              {currentScene.bullets.length > 0 && (
                <div className="d-flex flex-wrap gap-1">
                  {currentScene.bullets.map((bulletText, bPos) => (
                    <span
                      key={`${currentScene.uid}-vb-${bPos}-${bulletText.slice(0, 8)}`}
                      className="studio-video-chip"
                    >
                      {bulletText}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {currentScene.narration && (
              <div className="studio-video-subtitles">
                <i className="bi bi-badge-cc me-2 text-accent" aria-hidden="true"></i>
                <span>{currentScene.narration}</span>
              </div>
            )}
          </div>

          {/* Barre de progression et contrôles vidéo */}
          <div>
            <div className="studio-progress-track mb-2" aria-hidden="true">
              <div className="studio-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>

            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div className="d-flex align-items-center gap-1">
                <button
                  type="button"
                  className="btn-skillup btn-sm"
                  onClick={handlePlayPause}
                >
                  <i
                    className={`bi ${isPlaying ? 'bi-pause-fill' : 'bi-play-fill'} me-1`}
                    aria-hidden="true"
                  ></i>
                  {isPlaying ? 'Pause' : 'Lire'}
                </button>
                <button
                  type="button"
                  className="assistant-icon-btn"
                  onClick={handlePrev}
                  disabled={scenes.length <= 1}
                  aria-label="Scène précédente"
                  title="Scène précédente"
                >
                  <i className="bi bi-skip-backward-fill" aria-hidden="true"></i>
                </button>
                <button
                  type="button"
                  className="assistant-icon-btn"
                  onClick={handleNext}
                  disabled={scenes.length <= 1}
                  aria-label="Scène suivante"
                  title="Scène suivante"
                >
                  <i className="bi bi-skip-forward-fill" aria-hidden="true"></i>
                </button>
                <button
                  type="button"
                  className="assistant-icon-btn"
                  onClick={handleRestart}
                  aria-label="Recommencer la capsule"
                  title="Recommencer"
                >
                  <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
                </button>
              </div>

              <button
                type="button"
                className="assistant-icon-btn"
                onClick={handleToggleMute}
                disabled={!speechSupported}
                aria-pressed={isMuted}
                aria-label={isMuted ? 'Activer la voix off' : 'Couper la voix off'}
                title={
                  !speechSupported
                    ? 'Voix off indisponible (défilement minuté actif)'
                    : isMuted
                      ? 'Activer la voix off'
                      : 'Couper la voix off'
                }
              >
                <i
                  className={`bi ${isMuted ? 'bi-volume-mute-fill' : 'bi-volume-up-fill'}`}
                  aria-hidden="true"
                ></i>
              </button>
            </div>

            {/* Export vidéo réel (.webm 1280x720 via Canvas + MediaRecorder) */}
            {videoExportSupported && (
              <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mt-2 pt-2 studio-video-export-row">
                {isExportingVideo ? (
                  <>
                    <span className="small text-accent fw-semibold tabular-nums">
                      <i className="bi bi-record-circle me-1" aria-hidden="true"></i>
                      Rendu vidéo .webm… {exportProgress} %
                    </span>
                    <button
                      type="button"
                      className="btn-glass btn-sm"
                      onClick={handleCancelExportVideo}
                    >
                      <i className="bi bi-stop-fill me-1 text-accent" aria-hidden="true"></i>
                      Annuler
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn-glass btn-sm w-100"
                    onClick={handleExportVideo}
                  >
                    <i className="bi bi-film me-1 text-accent" aria-hidden="true"></i>
                    Télécharger la vidéo (.webm HD)
                  </button>
                )}
              </div>
            )}

            {exportMessage && (
              <p className="text-subtle-skillup mb-0 mt-2" role="status">
                {exportMessage}
              </p>
            )}
          </div>

          {/* Chapitres / Storyboard cliquable */}
          <div>
            <div className="eyebrow mb-2">Chapitres de la capsule</div>
            <div className="d-flex flex-column gap-1">
              {scenes.map((sceneEntry, pos) => (
                <button
                  key={sceneEntry.uid}
                  type="button"
                  className={`studio-video-chapter ${pos === safePos ? 'is-active' : ''}`}
                  onClick={() => handleJumpToScene(pos)}
                >
                  <span className="studio-mindmap-index tabular-nums">
                    {String(pos + 1).padStart(2, '0')}
                  </span>
                  <span className="small fw-semibold text-truncate flex-grow-1 text-start">
                    {sceneEntry.title}
                  </span>
                  <span className="text-subtle-skillup">{sceneEntry.badge}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const LocalizedStudioVideoViewer = withLocalization(StudioVideoViewer)

export default LocalizedStudioVideoViewer

