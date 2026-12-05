import { withLocalization } from '../i18n/withLocalization.jsx'
import { useId } from 'react'

// Logo officiel SkillUp : squircle verre + 3 barres montantes + point orange ember
function SkillUpLogo({ size = 32, className = '' }) {
  const cleanId = useId().replace(/:/g, '')
  const glassId = `skillup-logo-glass-${cleanId}`
  const glowId = `skillup-logo-glow-${cleanId}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`flex-shrink-0 ${className}`.trim()}
    >
      <defs>
        <linearGradient id={glassId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.3" />
          <stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.16" />
        </linearGradient>
        <radialGradient id={glowId}>
          <stop offset="0" stopColor="#FF6B2C" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FF6B2C" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Fond plein du carré : transparent en thème sombre, encre foncée en thème clair
          (variable --logo-tile), sinon les barres blanches disparaissent sur fond clair */}
      <rect width="120" height="120" rx="34" style={{ fill: 'var(--logo-tile, transparent)' }} />
      <rect width="120" height="120" rx="34" fill={`url(#${glassId})`} />
      <rect
        x="1"
        y="1"
        width="118"
        height="118"
        rx="33"
        stroke="#FFFFFF"
        strokeOpacity="0.35"
        strokeWidth="2"
      />
      <circle cx="86" cy="24" r="22" fill={`url(#${glowId})`} />
      <rect x="25" y="68" width="18" height="27" rx="9" fill="#FFFFFF" />
      <rect x="51" y="54" width="18" height="41" rx="9" fill="#FFFFFF" />
      <rect x="77" y="40" width="18" height="55" rx="9" fill="#FFFFFF" />
      <circle cx="86" cy="24" r="10" fill="#FF6B2C" />
    </svg>
  )
}

const LocalizedSkillUpLogo = withLocalization(SkillUpLogo)

export default LocalizedSkillUpLogo

