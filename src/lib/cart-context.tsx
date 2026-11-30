'use client'

/**
 * Contexte panier — état global + persistance localStorage.
 *
 * Un panier = un tableau de lignes. Une ligne n'est pas un produit mais
 * un produit dans une déclinaison précise : le lit TOKYO en 160 × 200
 * avec matelas Milan et le même lit en 140 × 190 sans matelas sont deux
 * lignes, à deux prix. C'est `lineId` qui porte cette identité, et non
 * l'_id Sanity, commun à toutes les déclinaisons d'un même modèle.
 *
 * Les prix stockés sont les prix effectifs (prix de la variante choisie,
 * ou salePrice/price pour un produit sans déclinaison). Ils servent à
 * l'affichage : le serveur les recalcule depuis Sanity au moment du
 * paiement, un panier bricolé ne décide pas du montant encaissé.
 *
 * Persistance : localStorage clé "mobilier-malin-cart-v2". Le passage en
 * v2 abandonne volontairement les paniers de l'ancien catalogue bureau.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

const STORAGE_KEY = 'mobilier-malin-cart-v2'

export type CartItem = {
  /** Identité de la ligne : produit + déclinaison choisie. */
  lineId: string
  id: string // Sanity _id du produit
  slug: string
  name: string
  price: number // Prix effectif TTC de la déclinaison choisie
  /** Valeurs retenues, dans l'ordre des options du produit. */
  variantValues?: string[]
  /** Les mêmes, prêtes à afficher : « Gauche · Velours ». */
  variantLabel?: string
  sku?: string
  imageUrl?: string
  imageAlt?: string
  quantity: number
  maxStock?: number
  brand?: string
  conditionLabel?: string
}

type AddInput = Omit<CartItem, 'quantity' | 'lineId'> & { quantity?: number }

/**
 * Clé d'une ligne de panier. Deux déclinaisons d'un même produit doivent
 * donner deux clés différentes, sans quoi la seconde viendrait gonfler la
 * quantité de la première, au prix de la première.
 */
export function cartLineId(id: string, variantValues?: string[]): string {
  return variantValues && variantValues.length
    ? `${id}::${variantValues.join('|')}`
    : id
}

type CartContextValue = {
  items: CartItem[]
  itemCount: number // somme des quantités
  distinctCount: number // nombre de lignes
  subtotal: number // total TTC
  isReady: boolean // true dès que localStorage est chargé (évite hydration mismatch)
  addItem: (item: AddInput) => void
  removeItem: (lineId: string) => void
  updateQuantity: (lineId: string, quantity: number) => void
  clear: () => void
  hasItem: (lineId: string) => boolean
}

const CartContext = createContext<CartContextValue | null>(null)

function clampQuantity(quantity: number, maxStock?: number): number {
  const q = Math.max(1, Math.floor(quantity))
  if (typeof maxStock === 'number' && maxStock > 0) {
    return Math.min(q, maxStock)
  }
  return q
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [isReady, setIsReady] = useState(false)

  // Hydratation depuis localStorage — 1 fois au mount côté client
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as unknown
        if (Array.isArray(parsed)) {
          // Filtre défensif : garde uniquement les items bien formés
          const clean = parsed
            .filter(
              (it): it is CartItem =>
                typeof it === 'object' &&
                it !== null &&
                typeof (it as CartItem).id === 'string' &&
                typeof (it as CartItem).slug === 'string' &&
                typeof (it as CartItem).name === 'string' &&
                typeof (it as CartItem).price === 'number' &&
                typeof (it as CartItem).quantity === 'number',
            )
            // lineId recalculé : un panier écrit par une version
            // antérieure du site n'en a pas.
            .map((it) => ({
              ...it,
              lineId: it.lineId || cartLineId(it.id, it.variantValues),
            }))
          setItems(clean)
        }
      }
    } catch {
      // localStorage indisponible ou corrompu — on démarre avec un panier vide
    }
    setIsReady(true)
  }, [])

  // Persistance à chaque changement (après hydratation)
  useEffect(() => {
    if (!isReady) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Quota localStorage dépassé ou mode privé — silencieux
    }
  }, [items, isReady])

  const addItem = useCallback((input: AddInput) => {
    const requestedQty = input.quantity ?? 1
    const lineId = cartLineId(input.id, input.variantValues)
    setItems((prev) => {
      const existingIdx = prev.findIndex((it) => it.lineId === lineId)
      if (existingIdx >= 0) {
        // Déjà présent → incrémente la quantité (borné par le stock)
        const next = [...prev]
        const merged: CartItem = {
          ...next[existingIdx],
          // Le prix du catalogue peut avoir bougé depuis la première
          // mise au panier : c'est celui de maintenant qui compte.
          price: input.price,
          quantity: clampQuantity(
            next[existingIdx].quantity + requestedQty,
            input.maxStock ?? next[existingIdx].maxStock,
          ),
        }
        next[existingIdx] = merged
        return next
      }
      // Nouvelle ligne
      const newItem: CartItem = {
        lineId,
        id: input.id,
        slug: input.slug,
        name: input.name,
        price: input.price,
        variantValues: input.variantValues,
        variantLabel: input.variantLabel,
        sku: input.sku,
        imageUrl: input.imageUrl,
        imageAlt: input.imageAlt,
        quantity: clampQuantity(requestedQty, input.maxStock),
        maxStock: input.maxStock,
        brand: input.brand,
        conditionLabel: input.conditionLabel,
      }
      return [...prev, newItem]
    })
  }, [])

  const removeItem = useCallback((lineId: string) => {
    setItems((prev) => prev.filter((it) => it.lineId !== lineId))
  }, [])

  const updateQuantity = useCallback((lineId: string, quantity: number) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.lineId !== lineId) return it
        if (quantity <= 0) return it // on empêche le passage à 0 depuis ici
        return { ...it, quantity: clampQuantity(quantity, it.maxStock) }
      }),
    )
  }, [])

  const clear = useCallback(() => {
    setItems([])
  }, [])

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((sum, it) => sum + it.quantity, 0)
    const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0)
    return {
      items,
      itemCount,
      distinctCount: items.length,
      subtotal,
      isReady,
      addItem,
      removeItem,
      updateQuantity,
      clear,
      hasItem: (lineId: string) => items.some((it) => it.lineId === lineId),
    }
  }, [items, isReady, addItem, removeItem, updateQuantity, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used inside <CartProvider>')
  }
  return ctx
}
