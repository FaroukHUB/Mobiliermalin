'use client'

/**
 * L'invitation à la visite, au milieu de la page d'accueil.
 *
 * Avant, une photo fixe et deux phrases. Le problème : la villa est
 * une idée qui ne se raconte pas, elle se montre. On met donc Léa à
 * l'image — vingt et une secondes qui disent le principe : on entre,
 * on traverse les salons, on monte, les suites sont à l'étage.
 *
 * Trois décisions qui comptent :
 *
 * - La vidéo part toute seule quand elle entre dans l'écran, en
 *   silence, et ne joue qu'une fois. Un son qui démarre sans prévenir
 *   fait fermer l'onglet.
 * - Les sous-titres sont incrustés dans l'image : sans eux, le message
 *   serait perdu pour tout le monde, puisque personne n'entend rien.
 *   Le bouton de son est là pour qui veut la voix.
 * - Le clip n'annonce aucun prix. Les clips produits en citent un et
 *   deviendraient faux à la première remise ; ceux-là restent dans la
 *   visite, où ils sont surveillés.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Reveal } from '@/components/animations/Reveal'

export function InvitationVilla() {
  const video = useRef<HTMLVideoElement>(null)
  const section = useRef<HTMLElement>(null)
  const [son, setSon] = useState(false)
  const [finie, setFinie] = useState(false)

  // Démarrage à l'entrée dans l'écran, une seule fois. Sur les
  // connexions lentes ou si le navigateur refuse la lecture
  // automatique, l'affiche reste : on ne montre jamais un cadre noir.
  useEffect(() => {
    const el = section.current
    const v = video.current
    if (!el || !v) return
    const obs = new IntersectionObserver(
      (entrees) => {
        if (entrees[0]?.isIntersecting) {
          v.play().catch(() => {})
          obs.disconnect()
        }
      },
      { threshold: 0.4 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const basculerSon = useCallback(() => {
    const v = video.current
    if (!v) return
    v.muted = !v.muted
    setSon(!v.muted)
    if (v.paused) v.play().catch(() => {})
  }, [])

  const rejouer = useCallback(() => {
    const v = video.current
    if (!v) return
    v.currentTime = 0
    setFinie(false)
    v.play().catch(() => {})
  }, [])

  return (
    <section ref={section} className="relative isolate overflow-hidden bg-ink">
      <div className="container py-16 md:py-24">
        <div className="grid items-center gap-10 md:grid-cols-12 md:gap-14">
          <Reveal className="md:col-span-5">
            <div>
              <p className="eyebrow text-gold">La visite guidée</p>
              <h2 className="text-display mt-4 font-serif leading-[1.1] text-ivory">
                Léa vous fait visiter
              </h2>
              <div className="mt-7 h-px w-12 bg-gold" />
              <p className="mt-7 leading-relaxed text-ivory/80">
                Onze salons au rez-de-chaussée, huit suites à l&apos;étage. Vous
                traversez la villa pièce par pièce, au rythme de votre doigt,
                et Léa vous présente chaque modèle. Le canapé qui vous arrête
                s&apos;achète sans quitter la visite.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-ivory/55">
                Comptez dix minutes pour tout voir, ou deux pour une pièce.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                {/* Lien brut : la visite est un fichier servi tel quel,
                    le routeur de Next ne sait pas y aller. */}
                <a href="/villa" className="btn-gold">
                  Entrer dans la villa
                </a>
                <button
                  type="button"
                  onClick={basculerSon}
                  className="btn-outline-light"
                  aria-pressed={son}
                >
                  {son ? 'Couper le son' : 'Écouter Léa'}
                </button>
              </div>
            </div>
          </Reveal>

          <Reveal className="md:col-span-7" delay={120}>
            <div className="relative overflow-hidden bg-ink shadow-2xl ring-1 ring-ivory/10">
              <video
                ref={video}
                className="block aspect-video w-full object-cover"
                poster="/villa/visite-guidee.jpg"
                preload="none"
                muted
                playsInline
                onEnded={() => setFinie(true)}
              >
                <source src="/villa/visite-guidee.mp4" type="video/mp4" />
                {/* Les sous-titres sont déjà incrustés dans l'image ;
                    cette piste existe pour les lecteurs d'écran et pour
                    qui active les sous-titres du navigateur. */}
                <track
                  kind="captions"
                  src="/villa/visite-guidee.vtt"
                  srcLang="fr"
                  label="Français"
                  default
                />
              </video>

              {finie && (
                <button
                  type="button"
                  onClick={rejouer}
                  className="absolute inset-0 flex items-center justify-center bg-ink/45 text-sm uppercase tracking-[0.2em] text-ivory backdrop-blur-[2px] transition hover:bg-ink/55"
                >
                  Revoir
                </button>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
