import type { PhotoSource } from '@/assets/photos'
import { useParallax } from '@/hooks/useParallax'
import { cn } from '@/lib/utils'

/**
 * Decorative photo with orange "+" marks on its top corners, as on futotempo; it opens
 * from a clip mask and drifts (parallax) while scrolled past. The marks sit on the outer
 * box so the clip cannot hide them.
 */
export function Photo({ src, className }: { src: PhotoSource; className?: string }) {
  const parallaxRef = useParallax<HTMLImageElement>(12)
  return (
    <div className={cn('plus-corners', className)}>
      <div className="photo-reveal photo-grain bg-header h-full w-full overflow-hidden">
        <picture>
          <source srcSet={src.webp} type="image/webp" />
          <img
            ref={parallaxRef}
            src={src.jpg}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover grayscale"
          />
        </picture>
      </div>
    </div>
  )
}

/** Full-bleed photo behind a dark hero band, darkened from the left so white text stays legible. */
export function HeroPhoto({ src }: { src: PhotoSource }) {
  const parallaxRef = useParallax<HTMLImageElement>(14)
  return (
    <div aria-hidden="true" className="photo-grain absolute! inset-0 -z-10 overflow-hidden">
      <picture>
        <source srcSet={src.webp} type="image/webp" />
        <img
          ref={parallaxRef}
          src={src.jpg}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="hero-photo h-full w-full object-cover opacity-90 grayscale"
        />
      </picture>
      <div className="from-header/90 via-header/55 to-header/10 absolute inset-0 bg-gradient-to-r" />
    </div>
  )
}
