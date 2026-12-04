'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import useEmblaCarousel from 'embla-carousel-react'
import Autoplay from 'embla-carousel-autoplay'
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react'
import { cn } from '@/lib/utils'

export type HeroSlide = {
  id: string | number
  title: string
  subtitle?: string
  image: { url: string; alt?: string; width?: number; height?: number; focal?: string }
  imageMobile?: { url: string; alt?: string; width?: number; height?: number; focal?: string }
  ctaPrimaryLabel?: string
  ctaPrimaryHref?: string
  ctaSecondaryLabel?: string
  ctaSecondaryHref?: string
  textPosition?: 'left' | 'center' | 'right'
  textColor?: 'light' | 'dark'
  overlayOpacity?: number
  /**
   * Mode "bannière complète" : quand true, aucun voile ni texte du site
   * n'est superposé, et la bannière entière est cliquable vers
   * ctaPrimaryHref. À utiliser pour les bannières Canva / Photoshop dont
   * le texte est déjà intégré. L'image occupe toute la largeur à sa
   * proportion naturelle, sans recadrage.
   */
  fullBanner?: boolean
  /**
   * Vidéo mp4 : si présente, elle remplace l'image. Elle joue une fois,
   * sans son, et se fige sur sa dernière image ; les textes du slide
   * apparaissent en rythme pendant la lecture. L'image sert d'affiche.
   */
  videoUrl?: string
}

/**
 * Hauteur du hero, identique dans les deux modes : lisible, sans
 * occuper tout l'écran. 560 px au plus sur PC, 60 % de l'écran sur
 * mobile, jamais moins de 380 px pour garder les textes à l'aise.
 */
const HERO_HEIGHT = 'h-[60vh] min-h-[380px] max-h-[560px]'

interface HeroSliderProps {
  slides: HeroSlide[]
  autoplayEnabled?: boolean
  autoplayDelay?: number
  stopOnHover?: boolean
}

export function HeroSlider({
  slides,
  autoplayEnabled = true,
  autoplayDelay = 5000,
  stopOnHover = false,
}: HeroSliderProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: 'start', skipSnaps: false },
    autoplayEnabled
      ? [
          Autoplay({
            // Un slide vidéo a besoin de jouer sa scène : le carrousel
            // attend au moins 15 s avant de passer au suivant.
            delay: slides.some((s) => s.videoUrl) ? Math.max(autoplayDelay, 15000) : autoplayDelay,
            // L'autoplay reprend apres une interaction (clic / swipe).
            stopOnInteraction: false,
            // Configurable côté Sanity : sur desktop, laisser à false
            // sinon le survol accidentel de la souris met en pause.
            stopOnMouseEnter: stopOnHover,
            playOnInit: true,
          }),
        ]
      : [],
  )
  const [selectedIndex, setSelectedIndex] = useState(0)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on('select', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
    }
  }, [emblaApi, onSelect])

  if (!slides.length) return null

  return (
    <section
      aria-roledescription="carrousel"
      aria-label="Mises en avant"
      className="relative w-full"
    >
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {slides.map((slide, index) => (
            <SlideItem key={slide.id} slide={slide} isFirst={index === 0} />
          ))}
        </div>
      </div>

      {slides.length > 1 && (
        <>
          {/* Les deux flèches ensemble, en bas à droite. Au milieu des
              bords, celle de gauche se posait en plein sur le titre et
              le sous-titre, qui sont alignés à gauche. */}
          <div className="hidden md:flex absolute bottom-6 right-6 lg:right-8 z-20 items-center gap-2">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              aria-label="Slide précédente"
              className="flex h-11 w-11 items-center justify-center border border-ivory/40 bg-ink/30 text-ivory backdrop-blur transition hover:border-gold hover:text-gold"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              aria-label="Slide suivante"
              className="flex h-11 w-11 items-center justify-center border border-ivory/40 bg-ink/30 text-ivory backdrop-blur transition hover:border-gold hover:text-gold"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="absolute bottom-7 left-1/2 -translate-x-1/2 md:left-auto md:right-44 md:translate-x-0 z-20 flex items-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => emblaApi?.scrollTo(i)}
                aria-label={`Aller à la slide ${i + 1}`}
                aria-current={i === selectedIndex}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  i === selectedIndex ? 'w-10 bg-gold' : 'w-2 bg-ivory/60 hover:bg-ivory',
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}

/**
 * Bouton son du hero vidéo. La vidéo démarre muette, c'est la règle des
 * navigateurs ; ce bouton rend le son, et relance la scène depuis le
 * début si elle est déjà terminée.
 */
function SoundToggle({ videoRef }: { videoRef: React.RefObject<HTMLVideoElement | null> }) {
  const [muted, setMuted] = useState(true)
  const toggle = () => {
    const v = videoRef.current
    if (!v) return
    const next = !v.muted
    v.muted = next
    setMuted(next)
    if (!next && v.ended) {
      v.currentTime = 0
    }
    if (!next && (v.paused || v.ended)) {
      v.play().catch(() => {})
    }
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={muted ? 'Activer le son' : 'Couper le son'}
      className="absolute bottom-5 right-5 z-20 h-10 w-10 rounded-full bg-ink/55 text-ivory backdrop-blur-sm flex items-center justify-center hover:bg-ink/80 transition-colors"
    >
      {muted ? (
        <VolumeX className="h-4 w-4" strokeWidth={1.75} />
      ) : (
        <Volume2 className="h-4 w-4" strokeWidth={1.75} />
      )}
    </button>
  )
}

function SlideItem({ slide, isFirst }: { slide: HeroSlide; isFirst: boolean }) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  // La scène de la villa est rendue en 1280 × 720 : net en mouvement,
  // mais la vidéo se fige sur sa dernière image et le hero fait plus de
  // 2000 px de large. On fond donc vers la photo du slide, qui fait
  // 2752 px, dès que la lecture est finie. Le visiteur ne voit pas la
  // bascule, il voit une image qui se précise.
  const [sceneFinie, setSceneFinie] = useState(false)
  const position = slide.textPosition || 'left'
  const positionClass = {
    left: 'items-start text-left',
    center: 'items-center text-center',
    right: 'items-end text-right',
  }[position]

  const textColorClass = slide.textColor === 'dark' ? 'text-ink' : 'text-ivory'
  const overlay = Math.min(80, Math.max(0, slide.overlayOpacity ?? 35)) / 100
  const TitleTag = isFirst ? 'h1' : 'h2'

  // ─── MODE BANNIÈRE COMPLÈTE ────────────────────────────────────
  // L'image contient déjà tout le contenu marketing (texte, CTA
  // visuel, prix). Aucun voile ni texte du site superposé, la bannière
  // entière est cliquable vers ctaPrimaryHref.
  //
  // Plein écran en largeur : l'image occupe toute la largeur à sa
  // proportion naturelle, jamais recadrée, jamais réduite. C'est la
  // bannière qui fixe la hauteur du hero. Sur mobile, l'image mobile
  // dédiée (Réglages du slide) prend le relais si elle existe.
  if (slide.fullBanner && !slide.videoUrl) {
    const bannerImage = (img: NonNullable<HeroSlide['imageMobile']>, extra: string) => (
      <Image
        src={img.url}
        alt={img.alt || slide.title}
        width={img.width || 2560}
        height={img.height || 1000}
        priority={isFirst}
        sizes="100vw"
        className={cn('block w-full h-auto', extra)}
      />
    )

    const bannerContent = (
      <div className="relative flex-[0_0_100%] min-w-0 bg-ivory-dark">
        {slide.imageMobile ? (
          <>
            {bannerImage(slide.imageMobile, 'md:hidden')}
            {bannerImage(slide.image, 'hidden md:block')}
          </>
        ) : (
          bannerImage(slide.image, '')
        )}
      </div>
    )
    // Si CTA principal → toute la bannière est cliquable
    if (slide.ctaPrimaryHref) {
      return (
        <Link
          href={slide.ctaPrimaryHref}
          aria-label={slide.title}
          className="flex-[0_0_100%] min-w-0"
        >
          {bannerContent}
        </Link>
      )
    }
    return bannerContent
  }
  // ─── FIN MODE BANNIÈRE COMPLÈTE ────────────────────────────────

  // Gradient directionnel : sombre du cote du texte, transparent de l'autre cote.
  // Pour textColor=light on assombrit, pour textColor=dark on eclaircit.
  const overlayBase = slide.textColor === 'dark' ? '255, 255, 255' : '26, 26, 26'
  const a1 = overlay
  const a2 = overlay * 0.7
  const a3 = overlay * 0.35
  const overlayGradient =
    position === 'right'
      ? `linear-gradient(to left, rgba(${overlayBase}, ${a1}) 0%, rgba(${overlayBase}, ${a2}) 30%, rgba(${overlayBase}, ${a3}) 55%, rgba(${overlayBase}, 0) 75%)`
      : position === 'center'
        ? `linear-gradient(to bottom, rgba(${overlayBase}, ${a3}) 0%, rgba(${overlayBase}, ${a1}) 100%)`
        : `linear-gradient(to right, rgba(${overlayBase}, ${a1}) 0%, rgba(${overlayBase}, ${a2}) 30%, rgba(${overlayBase}, ${a3}) 55%, rgba(${overlayBase}, 0) 75%)`

  // ─── MODE VIDÉO ──────────────────────────────────────────────
  // La vidéo joue une fois, muette, et se fige sur sa dernière image
  // (pas de boucle : la scène se construit, repartir de la pièce vide
  // casserait l'effet). Un très lent zoom continue dessus. Les textes du
  // slide arrivent en rythme avec la scène : titre quand le mobilier se
  // pose, sous-titre ensuite, boutons quand la scène est complète.
  if (slide.videoUrl) {
    const stage = (delayMs: number) => ({ animationDelay: `${delayMs}ms` })
    return (
      <div className="relative flex-[0_0_100%] min-w-0">
        <div className="relative h-[72vh] min-h-[480px] max-h-[820px] w-full overflow-hidden bg-ivory-dark">
          <video
            ref={videoRef}
            src={slide.videoUrl}
            poster={slide.image.url}
            autoPlay
            muted
            playsInline
            preload={isFirst ? 'auto' : 'metadata'}
            aria-label={slide.title}
            onEnded={() => setSceneFinie(true)}
            onPlay={() => setSceneFinie(false)}
            className="hero-video absolute inset-0 h-full w-full object-cover"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.image.url}
            alt=""
            aria-hidden="true"
            className={cn(
              'absolute inset-0 h-full w-full object-cover transition-opacity duration-700',
              sceneFinie ? 'opacity-100' : 'opacity-0',
            )}
          />
          <div className="absolute inset-0" style={{ background: overlayGradient }} aria-hidden />

          <div className="relative z-10 h-full container">
            <div className={cn('flex flex-col justify-center h-full max-w-2xl gap-6', positionClass, textColorClass)}>
              <p
                className={cn('eyebrow hero-rise', slide.textColor === 'dark' ? 'text-gold-dark' : 'text-gold')}
                style={stage(3600)}
              >
                Mobilier Malin
              </p>
              <TitleTag className={cn('text-display-xl font-serif hero-rise', textColorClass)} style={stage(4200)}>
                {slide.title}
              </TitleTag>
              {slide.subtitle && (
                <p
                  className={cn('text-base md:text-lg max-w-xl hero-rise', slide.textColor === 'dark' ? 'text-ink/80' : 'text-ivory/90')}
                  style={stage(6200)}
                >
                  {slide.subtitle}
                </p>
              )}
              {(slide.ctaPrimaryLabel || slide.ctaSecondaryLabel) && (
                <div className="flex flex-wrap gap-3 pt-2 hero-rise" style={stage(9600)}>
                  {slide.ctaPrimaryLabel && slide.ctaPrimaryHref && (
                    <Link href={slide.ctaPrimaryHref} className="btn-gold">
                      {slide.ctaPrimaryLabel}
                    </Link>
                  )}
                  {slide.ctaSecondaryLabel && slide.ctaSecondaryHref && (
                    <Link
                      href={slide.ctaSecondaryHref}
                      className={slide.textColor === 'dark' ? 'btn-outline' : 'btn-outline-light'}
                    >
                      {slide.ctaSecondaryLabel}
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          <SoundToggle videoRef={videoRef} />
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex-[0_0_100%] min-w-0">
      <div className={cn('relative w-full', HERO_HEIGHT)}>
        {slide.imageMobile && (
          <Image
            src={slide.imageMobile.url}
            alt={slide.imageMobile.alt || slide.title}
            fill
            priority={isFirst}
            sizes="100vw"
            className="object-cover md:hidden"
          />
        )}
        <Image
          src={slide.image.url}
          alt={slide.image.alt || slide.title}
          fill
          priority={isFirst}
          sizes="100vw"
          className={cn('object-cover', slide.imageMobile && 'hidden md:block')}
        />

        <div
          className="absolute inset-0"
          style={{ background: overlayGradient }}
          aria-hidden
        />

        <div className="relative z-10 h-full container">
          <div className={cn('flex flex-col justify-center h-full max-w-2xl gap-6', positionClass, textColorClass)}>
            <p
              className={cn(
                'eyebrow',
                slide.textColor === 'dark' ? 'text-gold-dark' : 'text-gold',
              )}
            >
              Mobilier Malin
            </p>
            <TitleTag className={cn('text-display-xl font-serif', textColorClass)}>
              {slide.title}
            </TitleTag>
            {slide.subtitle && (
              <p className={cn('text-base md:text-lg max-w-xl', slide.textColor === 'dark' ? 'text-ink/80' : 'text-ivory/90')}>
                {slide.subtitle}
              </p>
            )}
            {(slide.ctaPrimaryLabel || slide.ctaSecondaryLabel) && (
              <div className="flex flex-wrap gap-3 pt-2">
                {slide.ctaPrimaryLabel && slide.ctaPrimaryHref && (
                  <Link href={slide.ctaPrimaryHref} className="btn-gold">
                    {slide.ctaPrimaryLabel}
                  </Link>
                )}
                {slide.ctaSecondaryLabel && slide.ctaSecondaryHref && (
                  <Link
                    href={slide.ctaSecondaryHref}
                    className={slide.textColor === 'dark' ? 'btn-outline' : 'btn-outline-light'}
                  >
                    {slide.ctaSecondaryLabel}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
