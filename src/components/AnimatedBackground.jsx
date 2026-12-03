import { withLocalization } from '../i18n/withLocalization.jsx'
import { useEffect, useRef } from 'react'

// Crée un tableau de particules lumineuses aux teintes de la charte SkillUp (orange, ambre, neige/encre)
function createParticles(count, width, height, isLightTheme = false) {
  const palette = [
    { r: 255, g: 107, b: 44 }, // --accent-500 (#FF6B2C)
    { r: 255, g: 154, b: 94 }, // --accent-text (#FF9A5E)
    isLightTheme ? { r: 32, g: 35, b: 42 } : { r: 244, g: 245, b: 247 },
  ]

  return Array.from({ length: count }, (_, idx) => {
    const color = palette[idx % palette.length]
    const radius = idx % 5 === 0 ? 2.2 : 1.1 + (idx % 3) * 0.45
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.36,
      vy: -0.12 - Math.random() * 0.28,
      radius,
      baseAlpha: idx % 3 === 0 ? 0.52 : 0.28,
      phase: Math.random() * Math.PI * 2,
      color,
    }
  })
}

// Arrière-plan Canvas animé 60 FPS (constellation de braises orange & halo réactif au curseur)
// 100 % frontend, zéro dépendance, mise en pause hors onglet et support prefers-reduced-motion.
function AnimatedBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof window === 'undefined') {
      return undefined
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return undefined
    }

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const finePointerQuery = window.matchMedia('(pointer: fine)')

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let particles = []
    let rafId = null
    let isRunning = false
    let tick = 0
    let isLightTheme = document.documentElement.dataset.theme === 'light'

    // Position lissée du curseur sur desktop (halo discret + attraction douce)
    const pointer = {
      active: false,
      targetX: width * 0.5,
      targetY: height * 0.35,
      x: width * 0.5,
      y: height * 0.35,
    }

    function resizeCanvas() {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = width < 768 ? 20 : 38
      particles = createParticles(count, width, height, isLightTheme)
    }

    function renderFrame(animateStep) {
      ctx.clearRect(0, 0, width, height)

      // Halo doux qui suit le curseur sur desktop
      if (pointer.active && finePointerQuery.matches) {
        pointer.x += (pointer.targetX - pointer.x) * 0.08
        pointer.y += (pointer.targetY - pointer.y) * 0.08

        const cursorGlow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          210,
        )
        cursorGlow.addColorStop(0, 'rgba(255, 107, 44, 0.11)')
        cursorGlow.addColorStop(0.55, 'rgba(255, 154, 94, 0.035)')
        cursorGlow.addColorStop(1, isLightTheme ? 'rgba(245, 246, 248, 0)' : 'rgba(7, 8, 10, 0)')
        ctx.fillStyle = cursorGlow
        ctx.beginPath()
        ctx.arc(pointer.x, pointer.y, 210, 0, Math.PI * 2)
        ctx.fill()
      }

      const maxLinkDist = width < 768 ? 95 : 138
      const maxLinkDistSq = maxLinkDist * maxLinkDist

      // Mise à jour des positions et dessin des particules
      for (let a = 0; a < particles.length; a += 1) {
        const p = particles[a]
        if (animateStep) {
          p.x += p.vx
          p.y += p.vy

          // Enveloppement doux aux bords de l'écran
          if (p.x < -20) p.x = width + 20
          if (p.x > width + 20) p.x = -20
          if (p.y < -20) p.y = height + 20
          if (p.y > height + 20) p.y = -20

          // Légère attraction près du curseur
          if (pointer.active && finePointerQuery.matches) {
            const dx = pointer.x - p.x
            const dy = pointer.y - p.y
            const distSq = dx * dx + dy * dy
            if (distSq > 400 && distSq < 32400) {
              p.x += dx * 0.0022
              p.y += dy * 0.0022
            }
          }
        }

        const pulse = 0.72 + 0.28 * Math.sin(tick * 0.018 + p.phase)
        const alpha = p.baseAlpha * pulse

        // Filaments de constellation entre particules voisines (pré-filtre distSq sans sqrt inutile)
        for (let b = a + 1; b < particles.length; b += 1) {
          const other = particles[b]
          const dx = p.x - other.x
          const dy = p.y - other.y
          const distSq = dx * dx + dy * dy
          if (distSq < maxLinkDistSq) {
            const dist = Math.sqrt(distSq)
            const lineAlpha = (1 - dist / maxLinkDist) * 0.14
            ctx.strokeStyle = `rgba(255, 107, 44, ${lineAlpha.toFixed(3)})`
            ctx.lineWidth = 0.85
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(other.x, other.y)
            ctx.stroke()
          }
        }

        // Halo individuel sur les particules les plus grandes
        if (p.radius > 1.8) {
          ctx.fillStyle = `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, ${(alpha * 0.24).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.radius * 3.1, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.fillStyle = `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fill()
      }

      if (animateStep) {
        tick += 1
      }
    }

    function loop() {
      if (!isRunning) {
        return
      }
      renderFrame(true)
      rafId = window.requestAnimationFrame(loop)
    }

    function startLoop() {
      if (reducedMotionQuery.matches || document.visibilityState === 'hidden') {
        renderFrame(false)
        return
      }
      if (!isRunning) {
        isRunning = true
        rafId = window.requestAnimationFrame(loop)
      }
    }

    function stopLoop() {
      isRunning = false
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    function handleMouseMove(event) {
      pointer.active = true
      pointer.targetX = event.clientX
      pointer.targetY = event.clientY
    }

    function handleMouseLeave() {
      pointer.active = false
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        stopLoop()
      } else {
        startLoop()
      }
    }

    function handleMotionChange() {
      stopLoop()
      startLoop()
    }

    resizeCanvas()
    startLoop()

    const themeObserver =
      typeof MutationObserver === 'function'
        ? new MutationObserver(() => {
            const nextIsLight = document.documentElement.dataset.theme === 'light'
            if (nextIsLight !== isLightTheme) {
              isLightTheme = nextIsLight
              const count = width < 768 ? 20 : 38
              particles = createParticles(count, width, height, isLightTheme)
              if (!isRunning) {
                renderFrame(false)
              }
            }
          })
        : null
    themeObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    window.addEventListener('resize', resizeCanvas, { passive: true })
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('mouseleave', handleMouseLeave)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    reducedMotionQuery.addEventListener('change', handleMotionChange)

    return () => {
      stopLoop()
      themeObserver?.disconnect()
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseleave', handleMouseLeave)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      reducedMotionQuery.removeEventListener('change', handleMotionChange)
    }
  }, [])

  return (
    <>
      <div className="page-bg-beams" aria-hidden="true">
        <span className="page-bg-beam page-bg-beam-1"></span>
        <span className="page-bg-beam page-bg-beam-2"></span>
      </div>
      <canvas ref={canvasRef} className="page-bg-canvas" aria-hidden="true" />
    </>
  )
}

const LocalizedAnimatedBackground = withLocalization(AnimatedBackground)

export default LocalizedAnimatedBackground

