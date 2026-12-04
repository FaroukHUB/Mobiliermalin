import Link from 'next/link'
import { Reveal } from '@/components/animations/Reveal'
import { formatPrice } from '@/lib/utils'
import type { Rayon } from '@/lib/sanity'

/**
 * Les rayons, en pleine largeur.
 *
 * Ils étaient présentés en trois vignettes de 150 px centrées dans du
 * blanc : pour deux rayons, ça ressemblait à un catalogue vide plutôt
 * qu'à une boutique. Ici chaque rayon prend la moitié de l'écran, avec
 * la photo de la villa derrière et le prix plancher calculé sur les
 * produits réellement en ligne.
 *
 * Les visuels viennent de la visite : le visiteur reconnaît le lieu
 * quand il y entre.
 */

const VISUEL: Record<string, { image: string; mot: string }> = {
  canapes: { image: '/villa/seq/11_lana/045.avif', mot: 'Le salon' },
  lits: { image: '/villa/seq/40_tokyo/030.avif', mot: 'La suite' },
}

const SECOURS = { image: '/villa/seq/00_entree/040.avif', mot: 'La villa' }

export function DeuxRayons({ rayons }: { rayons: Rayon[] }) {
  if (!rayons.length) return null

  return (
    <section aria-labelledby="rayons-titre" className="relative">
      <h2 id="rayons-titre" className="sr-only">
        Nos rayons
      </h2>

      <div className="grid md:grid-cols-2">
        {rayons.map((r, i) => {
          const v = VISUEL[r.slug] || SECOURS
          return (
            <Reveal key={r.slug} delay={i * 120}>
              <Link
                href={`/categorie/${r.slug}`}
                className="group relative isolate block h-[62vh] min-h-[420px] overflow-hidden md:h-[78vh]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={v.image}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-ink/10 transition-opacity duration-500 group-hover:from-ink/90"
                />

                <div className="absolute inset-x-0 bottom-0 p-8 md:p-12">
                  <p className="text-[0.65rem] uppercase tracking-[0.3em] text-gold">
                    {v.mot}
                  </p>
                  <p className="text-display mt-3 font-serif leading-[1.05] text-ivory">
                    {r.name}
                  </p>

                  <div className="mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-ivory/80">
                    <span>
                      {r.nb} modèle{r.nb > 1 ? 's' : ''}
                    </span>
                    {r.apartir != null && (
                      <span>à partir de {formatPrice(r.apartir)}</span>
                    )}
                  </div>

                  <span className="mt-7 inline-flex items-center gap-3 text-sm uppercase tracking-[0.2em] text-ivory">
                    Découvrir
                    <span
                      aria-hidden="true"
                      className="inline-block h-px w-10 bg-gold transition-all duration-500 group-hover:w-16"
                    />
                  </span>
                </div>
              </Link>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}
