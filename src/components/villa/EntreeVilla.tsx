'use client'

/**
 * L'entrée de la villa, à l'arrivée sur le site.
 *
 * Le visiteur tombe d'abord sur la porte ouverte de la villa, et choisit
 * d'entrer ou d'aller droit au catalogue. C'est volontairement un voile
 * posé par-dessus la page d'accueil, et non une page à part : la page
 * dessous reste celle que Google lit, avec ses titres et son catalogue.
 * Une porte d'entrée ne doit pas coûter le référencement.
 *
 * Montré une seule fois par visiteur. Qui a déjà choisi n'est pas
 * arrêté une deuxième fois.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

const MEMOIRE = 'mm-entree-villa'

export function EntreeVilla() {
  // `null` = on ne sait pas encore : on n'affiche rien, pour ne pas
  // faire clignoter le voile pendant l'hydratation.
  const [ouvert, setOuvert] = useState<boolean | null>(null)
  const voile = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let dejaVu = false
    try {
      dejaVu = window.localStorage.getItem(MEMOIRE) === 'vu'
    } catch {
      /* navigation privée : on montre l'entrée, c'est le moindre mal */
    }
    setOuvert(!dejaVu)
  }, [])

  const fermer = useCallback(() => {
    try {
      window.localStorage.setItem(MEMOIRE, 'vu')
    } catch {
      /* sans mémoire, l'entrée reviendra : ce n'est pas grave */
    }
    setOuvert(false)
  }, [])

  // Pendant que le voile est là, la page dessous ne défile pas, et
  // Échap permet de passer son chemin.
  useEffect(() => {
    if (!ouvert) return
    const avant = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // On donne le focus au voile, pas au bouton : le lecteur d'écran
    // annonce l'entrée, et aucun anneau de focus ne s'affiche à la
    // souris sur le bouton doré.
    voile.current?.focus()
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fermer()
    }
    window.addEventListener('keydown', touche)
    return () => {
      document.body.style.overflow = avant
      window.removeEventListener('keydown', touche)
    }
  }, [ouvert, fermer])

  if (!ouvert) return null

  return (
    <div
      ref={voile}
      role="dialog"
      aria-modal="true"
      aria-labelledby="entree-villa-titre"
      tabIndex={-1}
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-ink outline-none"
    >
      {/* Le seuil de la villa. L'image est l'une des vues du parcours,
          pour que l'entrée et la visite soient visiblement le même lieu. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/villa/seq/00_entree/040.avif"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-ink/75 via-ink/45 to-ink/85"
      />

      <div className="relative mx-auto max-w-2xl px-6 text-center">
        <p className="text-[0.65rem] uppercase tracking-[0.3em] text-gold">
          Mobilier Malin
        </p>
        <h1
          id="entree-villa-titre"
          className="mt-6 font-serif text-4xl leading-[1.1] text-ivory sm:text-5xl md:text-6xl"
        >
          Entrez dans la villa
        </h1>
        <div className="mx-auto mt-7 h-px w-12 bg-gold" />
        <p className="mt-7 text-base leading-relaxed text-ivory/80 sm:text-lg">
          Onze salons, huit suites. Vous les traversez comme si vous y étiez,
          Léa vous accompagne, et chaque meuble qui vous plaît s&apos;achète
          en deux clics.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {/* Lien brut : la visite est un fichier servi tel quel, pas
              une page Next. */}
          <a href="/villa" onClick={fermer} className="btn-gold w-full sm:w-auto">
            Commencer la visite
          </a>
          <button type="button" onClick={fermer} className="btn-outline-light w-full sm:w-auto">
            Aller au catalogue
          </button>
        </div>

        <p className="mt-6 text-xs text-ivory/50 sm:hidden">
          La visite se regarde en tenant le téléphone à l&apos;horizontale.
        </p>
      </div>
    </div>
  )
}
