import type { PhotoSource } from '@/assets/photos'
import { cn } from '@/lib/utils'

function Picture({ src, className, eager }: { src: PhotoSource; className?: string; eager?: boolean }) {
  return (
    <picture>
      <source srcSet={src.webp} type="image/webp" />
      <img
        src={src.jpg}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        className={cn('h-full w-full object-cover grayscale', className)}
      />
    </picture>
  )
}

/** Decorative photo with orange "+" marks on its top corners, as on futotempo. */
export function Photo({ src, className }: { src: PhotoSource; className?: string }) {
  return (
    <div className={cn('plus-corners', className)}>
      <div className="photo-grain bg-header h-full w-full overflow-hidden">
        <Picture src={src} />
      </div>
    </div>
  )
}

/** Full-bleed photo behind a dark hero band, darkened from the left so white text stays legible. */
export function HeroPhoto({ src }: { src: PhotoSource }) {
  return (
    <div aria-hidden="true" className="photo-grain absolute! inset-0 -z-10 overflow-hidden">
      {/* keyed by the parent per photo, so a tab switch replays the settle-in */}
      <Picture src={src} eager className="hero-photo opacity-90" />
      <div className="from-header/90 via-header/55 to-header/10 absolute inset-0 bg-gradient-to-r" />
    </div>
  )
}
