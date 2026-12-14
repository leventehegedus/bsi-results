import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/**
 * Ref for an element that should drift vertically at a fraction of scroll speed
 * while its parent section passes through the viewport (classic parallax).
 * Travel is centered on 0 (-yPercent/2 to +yPercent/2); GSAP also pins the
 * element's scale (enough overscan to cover that travel) so no CSS animation
 * on the same element — e.g. an entrance keyframe — can leave a stale scale
 * baked into GSAP's transform matrix. No-ops under prefers-reduced-motion.
 */
export function useParallax<T extends HTMLElement>(yPercent = 15) {
  const ref = useRef<T>(null)
  const half = yPercent / 2
  // Overscan per side must cover the full `half` travel, plus a safety margin.
  const scale = 1 + (yPercent * 1.3) / 100

  useGSAP(
    () => {
      if (!ref.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.fromTo(
        ref.current,
        { yPercent: -half, scale },
        {
          yPercent: half,
          scale,
          ease: 'none',
          scrollTrigger: {
            trigger: ref.current.parentElement ?? ref.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      )
    },
    { scope: ref },
  )

  return ref
}
