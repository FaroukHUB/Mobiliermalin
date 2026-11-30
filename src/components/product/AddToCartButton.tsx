'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ShoppingBag, Check, ArrowRight, Plus, Minus } from 'lucide-react'
import { cartLineId, useCart, type CartItem } from '@/lib/cart-context'
import { stockEstUnDecompte } from '@/lib/disponibilite'

type Props = {
  product: Omit<CartItem, 'quantity' | 'lineId'>
  /**
   * primary : gros bouton + quantité sur la fiche produit
   * card    : bouton pleine largeur, permanent, sous le prix d'une carte
   * inline  : pastille discrète en surimpression sur une image
   */
  variant?: 'primary' | 'card' | 'inline'
  /** Combinaison indisponible : le bouton reste visible mais inerte. */
  disabled?: boolean
  className?: string
}

export function AddToCartButton({
  product,
  variant = 'primary',
  disabled = false,
  className = '',
}: Props) {
  const { addItem, hasItem, isReady } = useCart()
  const [justAdded, setJustAdded] = useState(false)
  const [quantity, setQuantity] = useState(1)
  // Le panier raisonne par déclinaison : « déjà au panier » doit parler
  // du canapé d'angle gauche, pas du modèle toutes versions confondues.
  const alreadyInCart = isReady && hasItem(cartLineId(product.id, product.variantValues))

  const maxStock = product.maxStock
  const canIncrement =
    typeof maxStock !== 'number' || quantity < maxStock
  const canDecrement = quantity > 1

  const handleAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Empêche la navigation du <Link> parent quand le bouton est
    // imbriqué dans une carte cliquable (catalogue).
    e.preventDefault()
    e.stopPropagation()
    if (disabled) return
    addItem({ ...product, quantity })
    setJustAdded(true)
    // Reset l'état après 2s pour que le bouton redevienne cliquable normalement
    setTimeout(() => setJustAdded(false), 2000)
  }

  if (variant === 'card') {
    return (
      <button
        type="button"
        onClick={handleAdd}
        aria-label={alreadyInCart ? 'Déjà au panier' : 'Ajouter au panier'}
        className={`w-full inline-flex items-center justify-center gap-2 py-2.5 text-[0.7rem] uppercase tracking-widest font-semibold transition-colors ${
          justAdded || alreadyInCart
            ? 'bg-ink text-ivory'
            : 'bg-gold text-ivory hover:bg-gold-dark'
        } ${className}`}
      >
        {justAdded ? (
          <>
            <Check className="h-4 w-4" strokeWidth={2} /> Ajouté au panier
          </>
        ) : alreadyInCart ? (
          <>
            <Check className="h-4 w-4" strokeWidth={1.5} /> Déjà au panier
          </>
        ) : (
          <>
            <ShoppingBag className="h-4 w-4" strokeWidth={1.5} /> Ajouter au panier
          </>
        )}
      </button>
    )
  }

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={handleAdd}
        aria-label={alreadyInCart ? 'Déjà au panier' : 'Ajouter au panier'}
        className={`inline-flex items-center justify-center gap-1.5 h-8 px-3 bg-ivory/95 backdrop-blur border border-line hover:border-gold text-[0.65rem] uppercase tracking-widest font-medium text-ink hover:text-gold-dark transition ${className}`}
      >
        {justAdded ? (
          <>
            <Check className="h-3.5 w-3.5 text-gold" strokeWidth={2} /> Ajouté
          </>
        ) : alreadyInCart ? (
          <>
            <Check className="h-3.5 w-3.5 text-gold" strokeWidth={1.5} /> Au panier
          </>
        ) : (
          <>
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} /> Ajouter
          </>
        )}
      </button>
    )
  }

  // Variant primary — gros bouton "Ajouter au panier" + sélecteur quantité
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-3">
        {/* Sélecteur de quantité borné par le stock */}
        <div className="inline-flex items-center border border-line bg-ivory h-11">
          <button
            type="button"
            onClick={() => canDecrement && setQuantity(quantity - 1)}
            disabled={!canDecrement}
            aria-label="Diminuer la quantité"
            className="h-full w-11 flex items-center justify-center hover:bg-ivory-dark disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <Minus className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <span
            aria-label={`Quantité ${quantity}`}
            className="w-11 text-center text-sm tabular-nums font-medium"
          >
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => canIncrement && setQuantity(quantity + 1)}
            disabled={!canIncrement}
            aria-label="Augmenter la quantité"
            className="h-full w-11 flex items-center justify-center hover:bg-ivory-dark disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Bouton d'ajout */}
        <button
          type="button"
          onClick={handleAdd}
          disabled={disabled}
          className={`${
            justAdded || alreadyInCart
              ? 'btn-outline inline-flex items-center gap-2'
              : 'btn-gold inline-flex items-center gap-2'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {justAdded ? (
            <>
              <Check className="h-4 w-4" strokeWidth={2} /> Ajouté au panier
            </>
          ) : alreadyInCart ? (
            <>
              <Check className="h-4 w-4" strokeWidth={1.5} /> Dans le panier
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" strokeWidth={1.5} /> Ajouter au panier
            </>
          )}
        </button>

        {(justAdded || alreadyInCart) && (
          <Link
            href="/panier"
            className="inline-flex items-center gap-1.5 text-sm text-gold-dark hover:text-gold underline underline-offset-2 transition"
          >
            Voir le panier <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        )}
      </div>

      {/* Hint stock : seulement quand le nombre veut dire quelque chose */}
      {stockEstUnDecompte(maxStock) && (
        <p className="mt-2 text-xs text-ink-mute">
          {maxStock! <= 3 ? (
            <span className="text-promo font-medium">
              Plus que {maxStock} en stock
            </span>
          ) : (
            <>{maxStock} disponibles</>
          )}
        </p>
      )}
    </div>
  )
}
