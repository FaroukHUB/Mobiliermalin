import { Reveal } from '@/components/animations/Reveal'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { CategoriesSlider } from '@/components/sections/CategoriesSlider'
import {
  CATEGORIES as STATIC_CATEGORIES,
  getCategoryBySlug,
} from '@/lib/categories-data'
import { urlFor, type SanityCategory } from '@/lib/sanity'

type DisplayCategory = {
  slug: string
  label: string
  href: string
  fromPrice: string
  image: string
  imageAlt: string
}

interface CategoriesGridProps {
  categories?: SanityCategory[]
}

/**
 * Convertit une catégorie Sanity en données d'affichage.
 * Si une catégorie hardcodée correspond au slug, on enrichit avec ses prix/desc.
 * Sinon, valeurs par défaut.
 */
function sanityToDisplay(c: SanityCategory): DisplayCategory {
  const slug = c.slug.current
  const staticData = getCategoryBySlug(slug)
  return {
    slug,
    label: c.name,
    href: `/categorie/${slug}`,
    fromPrice: staticData?.fromPriceLabel || 'Découvrir',
    image: c.image
      ? urlFor(c.image).width(800).height(800).fit('crop').url()
      : staticData?.fallbackImage ||
        // Dernier recours : le seuil de la villa, plutôt qu'une photo
        // de bureau empruntée à une banque d'images.
        '/villa/seq/00_entree/040.avif',
    imageAlt: c.image?.alt || staticData?.fallbackImageAlt || c.name,
  }
}

function staticToDisplay(c: (typeof STATIC_CATEGORIES)[number]): DisplayCategory {
  return {
    slug: c.slug,
    label: c.name,
    href: `/categorie/${c.slug}`,
    fromPrice: c.fromPriceLabel,
    image: c.fallbackImage,
    imageAlt: c.fallbackImageAlt,
  }
}

export function CategoriesGrid({ categories = [] }: CategoriesGridProps = {}) {
  // Si on a des catégories Sanity, on les affiche.
  // Sinon, on fallback sur les 7 catégories hardcodées (avant que le client n'ait rempli Sanity).
  const displayed: DisplayCategory[] =
    categories.length > 0
      ? categories.map(sanityToDisplay)
      : STATIC_CATEGORIES.map(staticToDisplay)

  return (
    <section className="container pt-20 md:pt-28 pb-10 md:pb-14">
      <Reveal>
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="eyebrow">Catalogue</p>
          <h2 className="text-display mt-3 font-serif">
            {displayed.length === 1
              ? 'Notre rayon'
              : `Nos ${displayed.length} rayons`}
          </h2>
          <div className="gold-divider mt-6" />
          <p className="mt-6 text-ink-mute">
            Du mobilier neuf, livré partout en France. Chaque modèle se
            décline, et chaque version affiche son prix.
          </p>
        </div>
      </Reveal>

      {/* Deux rayons ne remplissent pas un carrousel prévu pour cinq
          vignettes : ils se tassaient à gauche avec un grand vide à
          droite. En dessous de quatre, on pose une vraie grille, plus
          large et centrée. Le carrousel reste pour le jour où le
          catalogue en comptera davantage. */}
      {displayed.length <= 3 ? (
        <Reveal>
          <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {displayed.map((c) => (
              <Link
                key={c.slug}
                href={c.href}
                className="group block border border-line bg-ivory-light transition-colors duration-300 hover:border-gold"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-ivory-dark">
                  <Image
                    src={c.image}
                    alt={c.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="absolute bottom-3 right-3 flex h-10 w-10 translate-y-2 items-center justify-center bg-ivory opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    <ArrowUpRight className="h-4 w-4 text-ink" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-[0.7rem] font-medium uppercase tracking-widest text-gold-dark">
                    {c.fromPrice}
                  </p>
                  <h3 className="mt-1.5 font-serif text-lg leading-tight text-ink">
                    {c.label}
                  </h3>
                </div>
              </Link>
            ))}
            <Link
              href="/boutique"
              className="group flex flex-col border border-ink bg-ink text-ivory transition-colors duration-300 hover:border-gold-dark hover:bg-gold-dark"
            >
              <div className="flex aspect-[4/3] items-center justify-center">
                <ArrowRight
                  className="h-10 w-10 text-gold transition group-hover:translate-x-1 group-hover:text-ivory"
                  strokeWidth={1.25}
                />
              </div>
              <div className="mt-auto p-5">
                <p className="text-[0.7rem] font-medium uppercase tracking-widest text-gold group-hover:text-ivory">
                  Catalogue complet
                </p>
                <h3 className="mt-1.5 font-serif text-lg leading-tight text-ivory">
                  Voir tous nos produits
                </h3>
              </div>
            </Link>
          </div>
        </Reveal>
      ) : (
        <CategoriesSlider items={displayed} />
      )}

    </section>
  )
}
