import { withLocalization } from '../../i18n/withLocalization.jsx'
import { useId } from 'react'

// Indicateur de réflexion vectoriel SVG + CSS sans fond (inspiré d'Antigravity × SkillUp)
// Logo SkillUp détouré animé (3 barres en vague + point ember flottant), texte shimmer et barre lumineuse
function AssistantThinkingLoader({ label = "L'assistant réfléchit…", compact = false }) {
  const cleanId = useId().replace(/:/g, '')
  const glowId = `thinking-ember-glow-${cleanId}`
  const dotGradId = `thinking-dot-grad-${cleanId}`

  return (
    <div
      className={`assistant-thinking-loader ${compact ? 'is-compact' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      {/* Logo SkillUp 100 % détouré (aucun cadre ni fond) */}
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className="assistant-thinking-logo"
      >
        <defs>
          <radialGradient id={glowId}>
            <stop offset="0%" stopColor="#FF6B2C" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FF9A5E" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FF6B2C" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={dotGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFD2B3" />
            <stop offset="45%" stopColor="#FF9A5E" />
            <stop offset="100%" stopColor="#FF6B2C" />
          </linearGradient>
        </defs>

        {/* Halo radial doux autour du point ember */}
        <circle
          cx="86"
          cy="26"
          r="26"
          fill={`url(#${glowId})`}
          className="thinking-logo-aura"
        />

        {/* 3 barres montantes blanches en vague échelonnée */}
        <rect
          x="22"
          y="68"
          width="19"
          height="32"
          rx="9.5"
          fill="#F4F5F7"
          className="thinking-logo-bar bar-1"
        />
        <rect
          x="50"
          y="53"
          width="19"
          height="47"
          rx="9.5"
          fill="#F4F5F7"
          className="thinking-logo-bar bar-2"
        />
        <rect
          x="78"
          y="38"
          width="19"
          height="62"
          rx="9.5"
          fill="#F4F5F7"
          className="thinking-logo-bar bar-3"
        />

        {/* Point orange ember en flottement léger */}
        <circle
          cx="87.5"
          cy="22"
          r="10.5"
          fill={`url(#${dotGradId})`}
          className="thinking-logo-dot"
        />
      </svg>

      {/* Libellé shimmer + fine barre de chargement lumineuse */}
      <div className="assistant-thinking-meta">
        <span className="assistant-thinking-shimmer" data-text={label}>
          {label}
        </span>
        <div className="assistant-thinking-track" aria-hidden="true">
          <div className="assistant-thinking-beam"></div>
        </div>
      </div>
    </div>
  )
}

const LocalizedAssistantThinkingLoader = withLocalization(AssistantThinkingLoader)

export default LocalizedAssistantThinkingLoader

