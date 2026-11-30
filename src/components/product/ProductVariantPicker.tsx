'use client'

/**
 * Choix de la déclinaison, sur la fiche produit.
 *
 * Un lit TOKYO existe en trois tailles, deux coloris et quatre matelas :
 * vingt-quatre versions, de 690 à 1 652 €. Tant que le client n'a pas
 * choisi, il n'y a pas de prix, et rien à mettre au panier. Ce composant
 * porte donc à la fois le choix, le prix affiché et l'ajout au panier,
 * car les trois ne peuvent pas être séparés.
 *
 * Les combinaisons viennent de Sanity telles que Trust les publie. Si
 * l'une manque à la grille, on le dit et on bloque l'ajout plutôt que
 * d'inventer un tarif.
 */

import { useMemo, useState } from 'react'
import { formatPrice } from '@/lib/utils'
import { AddToCartButton } from './AddToCartButton'

export type VariantOption = { name: string; values: string[] }
export type Variant = {
  values?: string[]
  price: number
  comparePrice?: number
  sku?: string
}

type Props = {
  options: VariantOption[]
  variants: Variant[]
  /** Identité du produit, pour la ligne de panier. */
  product: {
    id: string
    slug: string
    name: string
    imageUrl?: string
    imageAlt?: string
    maxStock?: number
    brand?: string
    conditionLabel?: string
  }
}

/** La variante dont les valeurs correspondent exactement au choix. */
function trouverVariante(variants: Variant[], choix: string[]): Variant | null {
  return (
    variants.find(
      (v) =>
        (v.values?.length ?? 0) === choix.length &&
        (v.values ?? []).every((val, i) => val === choix[i]),
    ) ?? null
  )
}

export function ProductVariantPicker({ options, variants, product }: Props) {
  // Choix initial : la version la moins chère, celle que le catalogue
  // annonce en « à partir de ». Le prix affiché ne change donc pas entre
  // la liste et la fiche.
  const choixInitial = useMemo(() => {
    const moinsChere = variants.reduce<Variant | null>(
      (min, v) => (!min || v.price < min.price ? v : min),
      null,
    )
    return moinsChere?.values?.slice() ?? options.map((o) => o.values[0])
  }, [variants, options])

  const [choix, setChoix] = useState<string[]>(choixInitial)

  const variante = trouverVariante(variants, choix)
  const prixReference =
    variante?.comparePrice && variante.comparePrice > variante.price
      ? variante.comparePrice
      : null

  const choisir = (indexOption: number, valeur: string) => {
    setChoix((actuel) => {
      const suivant = [...actuel]
      suivant[indexOption] = valeur
      return suivant
    })
  }

  /**
   * Prix d'une valeur si le client la choisissait, les autres choix
   * inchangés. Sert à afficher l'écart : « Milan +206 € ». Sans ça, il
   * faut cliquer sur les quatre matelas pour comprendre la grille.
   */
  const prixSi = (indexOption: number, valeur: string): number | null => {
    const hypothese = [...choix]
    hypothese[indexOption] = valeur
    return trouverVariante(variants, hypothese)?.price ?? null
  }

  const libelleChoix = choix.join(' · ')

  return (
    <div>
      {/* ─── Prix de la version choisie ─── */}
      <div className="mt-6">
        {variante ? (
          <div className="flex items-end gap-5 flex-wrap">
            <div>
              {options.length > 0 && (
                <p className="text-[0.65rem] uppercase tracking-widest text-gold-dark font-medium mb-1">
                  Votre version
                </p>
              )}
              <span className="font-serif text-4xl md:text-5xl text-ink leading-none">
                {formatPrice(variante.price)}
                <span className="ml-2 text-[0.4em] font-sans tracking-wider opacity-60 align-baseline uppercase">
                  TTC
                </span>
              </span>
            </div>
            {prixReference && (
              <>
                <div>
                  <p className="text-[0.65rem] uppercase tracking-widest text-ink-mute mb-1">
                    Prix de référence
                  </p>
                  <span className="text-lg text-ink-mute line-through leading-none block">
                    {formatPrice(prixReference)}
                  </span>
                </div>
                <div className="bg-gold/10 text-gold-dark text-[0.7rem] uppercase tracking-widest font-medium px-2.5 py-1">
                  Économie {formatPrice(prixReference - variante.price)}
                </div>
              </>
            )}
          </div>
        ) : (
          <p className="text-ink-soft">
            Cette combinaison n&apos;est pas proposée. Changez un choix
            ci-dessous, ou appelez-nous : nous vérifions auprès de
            l&apos;atelier.
          </p>
        )}
      </div>

      {/* ─── Sélecteurs ─── */}
      {options.map((option, indexOption) => (
        <fieldset key={option.name} className="mt-8">
          <legend className="text-[0.7rem] uppercase tracking-widest text-ink-mute">
            {option.name}
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {option.values.map((valeur) => {
              const actif = choix[indexOption] === valeur
              const prix = prixSi(indexOption, valeur)
              const ecart =
                prix !== null && variante && prix !== variante.price
                  ? prix - variante.price
                  : null
              return (
                <button
                  key={valeur}
                  type="button"
                  onClick={() => choisir(indexOption, valeur)}
                  aria-pressed={actif}
                  className={`border px-4 py-2.5 text-left text-sm transition-colors ${
                    actif
                      ? 'border-gold bg-ivory-light text-ink'
                      : prix === null
                        ? 'border-line bg-ivory text-ink-mute/60 hover:border-gold/40'
                        : 'border-line bg-ivory text-ink-soft hover:border-gold/60 hover:text-ink'
                  }`}
                >
                  <span className="block">{valeur}</span>
                  {ecart !== null && (
                    <span className="block text-[0.7rem] text-ink-mute tabular-nums">
                      {ecart > 0 ? '+' : '−'}
                      {formatPrice(Math.abs(ecart))}
                    </span>
                  )}
                  {prix === null && (
                    <span className="block text-[0.7rem] text-ink-mute">
                      indisponible
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}

      {/* ─── Ajout au panier ─── */}
      <div className="mt-8">
        <AddToCartButton
          disabled={!variante}
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name,
            price: variante?.price ?? 0,
            variantValues: options.length ? choix : undefined,
            variantLabel: options.length ? libelleChoix : undefined,
            sku: variante?.sku,
            imageUrl: product.imageUrl,
            imageAlt: product.imageAlt,
            maxStock: product.maxStock,
            brand: product.brand,
            conditionLabel: product.conditionLabel,
          }}
        />
        {options.length > 0 && variante && (
          <p className="mt-3 text-xs text-ink-mute">
            Version retenue : <span className="text-ink-soft">{libelleChoix}</span>
            {variante.sku ? ` · réf. ${variante.sku}` : ''}
          </p>
        )}
      </div>
    </div>
  )
}
