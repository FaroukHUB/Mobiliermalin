/**
 * Helpers Breadcrumbs par silo — cocon sémantique.
 *
 * Chaque fonction retourne un tableau d'items prêt à passer au composant
 * <Breadcrumbs items={…} />. La position "Accueil" est ajoutée par le
 * composant lui-même, pas ici.
 *
 * Règles :
 *   - Chaque silo a son chemin canonique unique
 *   - Le dernier item (page courante) n'a pas de href
 *   - Slug de catégorie inchangé pendant Sprint 2
 */

import type { BreadcrumbItem } from '@/components/seo/Breadcrumbs'

// ─── Silo Produits ──────────────────────────────────────────
/**
 * Product breadcrumb :
 *   Accueil > Boutique > [Catégorie principale] > [Produit]
 * Utilise primaryCategory en priorité (fallback categories[0] ou category legacy).
 */
export function productBreadcrumb(product: {
  name: string
  slug: { current: string }
  primaryCategory?: { name: string; slug: { current: string } } | null
  categories?: Array<{ name: string; slug: { current: string } }>
  category?: { name: string; slug: { current: string } } | null
}): BreadcrumbItem[] {
  const canonicalCat =
    product.primaryCategory ||
    product.categories?.[0] ||
    product.category ||
    null

  const items: BreadcrumbItem[] = [{ name: 'Boutique', href: '/boutique' }]
  if (canonicalCat) {
    items.push({
      name: canonicalCat.name,
      href: `/categorie/${canonicalCat.slug.current}`,
    })
  }
  items.push({ name: product.name }) // dernier, pas de href
  return items
}

// ─── Silo Catégories ────────────────────────────────────────
/**
 * Category breadcrumb :
 *   Accueil > Boutique > [Catégorie parente?] > [Catégorie]
 */
export function categoryBreadcrumb(category: {
  name: string
  slug: { current: string }
  parent?: { name: string; slug: { current: string } } | null
}): BreadcrumbItem[] {
  const items: BreadcrumbItem[] = [{ name: 'Boutique', href: '/boutique' }]
  if (category.parent) {
    items.push({
      name: category.parent.name,
      href: `/categorie/${category.parent.slug.current}`,
    })
  }
  items.push({ name: category.name })
  return items
}
