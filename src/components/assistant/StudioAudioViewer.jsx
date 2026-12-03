import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useEffect, useRef, useState } from 'react'

const PLAYBACK_RATES = [0.9, 1, 1.25]
const WAVE_BARS = ['w1', 'w2', 'w3', 'w4', 'w5']

// Lecteur Audio Overview (podcast pédagogique dialogué via Web Speech API) dans le Studio SkillUp
function StudioAudioViewer({ artifact, onExport }) {
  const data = artifact?.content && typeof artifact.content === 'object' ? artifact.content : {}
  const durationEstimate =
    typeof data.durationEstimate === 'string' && data.durationEstimate.trim()
      ? data.durationEstimate.trim()
      : '2 min'

  const segments = (Array.isArray(data.segments) ? data.segments : [])
    .filter((seg) => seg && typeof seg.text === 'string' && seg.text.trim())
    .map((seg, pos) => ({
      uid: seg.id || `aud-${pos}-${seg.text.slice(0, 10)}`,
      speaker:
        typeof seg.speaker === 'string' && seg.speaker.trim()
          ? seg.speaker.trim()
          : pos % 2 === 0
            ? 'Animateur'
            : 'Experte',
      text: seg.text.trim(),
    }))

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'

  const [playbackState, setPlaybackState] = useState('idle')
  const [activePos, setActivePos] = useState(0)
  const [rate, setRate] = useState(1)
  const [speechNotice, setSpeechNotice] = useState('')

  const playSessionRef = useRef(0)

  // Arrête proprement la synthèse vocale si l'utilisateur quitte l'artefact ou la page
  useEffect(() => {
    return () => {
      playSessionRef.current += 1
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function stopPlayback(resetIndex = false) {
    playSessionRef.current += 1
    if (speechSupported) {
      window.speechSynthesis.cancel()
    }
    setPlaybackState(resetIndex ? 'idle' : 'paused')
    if (resetIndex) {
      setActivePos(0)
    }
  }

  function speakFromPosition(startPos, playbackRate) {
    if (!speechSupported || segments.length === 0) {
      setSpeechNotice('La synthèse vocale n’est pas disponible sur ce navigateur.')
      return
    }

    playSessionRef.current += 1
    const sessionId = playSessionRef.current
    window.speechSynthesis.cancel()
    setSpeechNotice('')

    function playNext(pos) {
      if (playSessionRef.current !== sessionId) {
        return
      }
      if (pos >= segments.length) {
        setPlaybackState('idle')
        setActivePos(0)
        return
      }

      const currentSeg = segments[pos]
      setActivePos(pos)
      setPlaybackState('playing')

      const utterance = new window.SpeechSynthesisUtterance(currentSeg.text)
      utterance.lang = 'fr-FR'
      utterance.rate = playbackRate
      utterance.pitch = pos % 2 === 1 ? 1.06 : 0.96

      utterance.onend = () => {
        if (playSessionRef.current === sessionId) {
          playNext(pos + 1)
        }
      }

      utterance.onerror = (event) => {
        if (playSessionRef.current !== sessionId) {
          return
        }
        if (event?.error === 'canceled' || event?.error === 'interrupted') {
          return
        }
        setPlaybackState('idle')
        setSpeechNotice('La lecture audio a été interrompue par le navigateur.')
      }

      window.speechSynthesis.speak(utterance)
    }

    playNext(startPos)
  }

  function handlePlayPause() {
    if (playbackState === 'playing') {
      stopPlayback(false)
      return
    }
    const targetPos = activePos >= segments.length ? 0 : activePos
    speakFromPosition(targetPos, rate)
  }

  function handleRateChange(nextRate) {
    setRate(nextRate)
    if (playbackState === 'playing') {
      speakFromPosition(activePos, nextRate)
    }
  }

  function handleSelectSegment(pos) {
    setActivePos(pos)
    if (speechSupported) {
      speakFromPosition(pos, rate)
    }
  }

  const safePos = segments.length > 0 ? Math.min(activePos, segments.length - 1) : 0
  const progressPct =
    segments.length > 0
      ? Math.round(
          ((playbackState === 'idle' && safePos === 0 ? 0 : safePos + 1) / segments.length) * 100,
        )
      : 0

  return (
    <div className="glass-inner studio-viewer-card">
      <div className="studio-viewer-toolbar">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="pill-cat">
            <i className={`bi ${artifact.icon} me-1`} aria-hidden="true"></i>
            {artifact.formatLabel}
          </span>
          <span className="studio-score-pill tabular-nums">
            <i className="bi bi-clock me-1" aria-hidden="true"></i>
            {durationEstimate}
          </span>
        </div>

        <button
          type="button"
          className="assistant-icon-btn"
          onClick={() => onExport(artifact)}
          aria-label="Exporter ce script audio en .txt"
          title="Exporter .txt"
        >
          <i className="bi bi-download" aria-hidden="true"></i>
        </button>
      </div>

      {segments.length === 0 ? (
        <p className="text-muted-skillup small mb-0">
          Aucun dialogue exploitable n’a été généré pour cet Audio Overview.
        </p>
      ) : (
        <div className="d-flex flex-column gap-3">
          {/* Lecteur podcast SkillUp */}
          <div className="studio-audio-player">
            <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
              <div className="d-flex align-items-center gap-2 min-w-0">
                <div
                  className={`studio-audio-wave ${playbackState === 'playing' ? 'is-playing' : ''}`}
                  aria-hidden="true"
                >
                  {WAVE_BARS.map((barId) => (
                    <span key={barId} className="studio-audio-bar" />
                  ))}
                </div>
                <div className="min-w-0">
                  <div className="small fw-bold text-truncate">
                    {playbackState === 'playing'
                      ? `En écoute · ${segments[safePos].speaker}`
                      : playbackState === 'paused'
                        ? 'En pause'
                        : 'Prêt à écouter'}
                  </div>
                  <div className="text-subtle-skillup tabular-nums">
                    Réplique {safePos + 1} / {segments.length}
                  </div>
                </div>
              </div>

              {/* Sélecteur de vitesse */}
              <div className="d-flex align-items-center gap-1" role="group" aria-label="Vitesse">
                {PLAYBACK_RATES.map((speedVal) => (
                  <button
                    key={`rate-${speedVal}`}
                    type="button"
                    className={`studio-speed-btn tabular-nums ${rate === speedVal ? 'is-active' : ''}`}
                    onClick={() => handleRateChange(speedVal)}
                    aria-pressed={rate === speedVal}
                  >
                    {speedVal}×
                  </button>
                ))}
              </div>
            </div>

            <div className="studio-progress-track mb-3" aria-hidden="true">
              <div className="studio-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>

            <div className="d-flex align-items-center gap-2 flex-wrap">
              <button
                type="button"
                className="btn-skillup btn-sm"
                onClick={handlePlayPause}
                disabled={!speechSupported}
              >
                <i
                  className={`bi ${
                    playbackState === 'playing' ? 'bi-pause-fill' : 'bi-play-fill'
                  } me-1`}
                  aria-hidden="true"
                ></i>
                {playbackState === 'playing'
                  ? 'Pause'
                  : playbackState === 'paused'
                    ? 'Reprendre'
                    : 'Écouter'}
              </button>

              <button
                type="button"
                className="btn-glass btn-sm"
                onClick={() => stopPlayback(true)}
                disabled={playbackState === 'idle' && safePos === 0}
                aria-label="Arrêter la lecture audio"
              >
                <i className="bi bi-stop-fill me-1" aria-hidden="true"></i>
                Arrêter
              </button>
            </div>

            {(!speechSupported || speechNotice) && (
              <p className="text-subtle-skillup mb-0 mt-2">
                {speechNotice ||
                  'La synthèse vocale n’est pas prise en charge sur ce navigateur : tu peux lire le script dialogué ci-dessous.'}
              </p>
            )}
          </div>

          {/* Script dialogué synchronisé */}
          <div>
            <div className="eyebrow mb-2">Transcription dialoguée</div>
            <div className="d-flex flex-column gap-2">
              {segments.map((seg, pos) => {
                const isCurrent = pos === safePos && playbackState !== 'idle'
                const isSecondarySpeaker = pos % 2 === 1
                return (
                  <button
                    key={seg.uid}
                    type="button"
                    className={`studio-audio-segment ${isCurrent ? 'is-active' : ''}`}
                    onClick={() => handleSelectSegment(pos)}
                  >
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                      <span
                        className={`studio-speaker-tag ${isSecondarySpeaker ? 'is-mint' : ''}`}
                      >
                        {seg.speaker}
                      </span>
                      <span className="text-subtle-skillup tabular-nums">
                        {String(pos + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="small text-start">{seg.text}</div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const LocalizedStudioAudioViewer = withLocalization(StudioAudioViewer)

export default LocalizedStudioAudioViewer

