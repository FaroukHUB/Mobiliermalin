/**
 * Flux produit XML pour Google Merchant Center / Google Shopping.
 *
 * URL publique : https://mobiliermalin.com/google-feed.xml
 *
 * À coller dans Google Merchant Center → Produits → Flux → Ajouter → URL
 * planifiée (récupération quotidienne recommandée).
 *
 * Format : RSS 2.0 avec namespace Google (g:) — celui documenté par
 * Google Merchant : https://support.google.com/merchants/answer/160589
 *
 * Cache Vercel edge : 1 heure (s-maxage=3600), stale-while-revalidate
 * jusqu'à 24 h → le flux reste servi rapidement même quand Sanity change.
 */

import { NextResponse } from 'next/server'
import {
  getAllProducts,
  urlFor,
  type SanityProduct,
} from '@/lib/sanity'

// Revalidation ISR (bonus pour les rebuilds statiques ; le cache HTTP
// ci-dessous fait le vrai boulot pour la mise en cache CDN)
export const revalidate = 3600

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://mobiliermalin.com'

const STORE_NAME = 'Mobilier Malin'
const STORE_DESCRIPTION =
  'Canapés d\u2019angle, convertibles et modulables, lits coffres avec sommier et tête de lit. Mobilier de maison neuf, livré partout en France.'

// ─── Utilitaires ───────────────────────────────────────────────────

/** Échappement XML — évite les crashs Google si un titre contient <, >, & etc. */
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Condition Google. Le catalogue est entièrement neuf ; les autres
 * valeurs ne subsistent que pour d'anciennes fiches qui porteraient
 * encore un état d'occasion.
 */
function mapCondition(
  sanityCondition?: string,
): 'new' | 'refurbished' | 'used' {
  if (!sanityCondition || sanityCondition === 'new') return 'new'
  return 'refurbished'
}

/**
 * Catégorie Google Shopping. Le catalogue ne compte que deux rayons ;
 * on garde une détection par mot-clé pour rester juste si un troisième
 * apparaît, mais le repli est désormais le mobilier de maison, pas le
 * mobilier de bureau.
 */
function mapGoogleCategory(
  categorySlug?: string,
  categoryName?: string,
): string {
  const s = (categorySlug || '').toLowerCase()
  const n = (categoryName || '').toLowerCase()

  if (s.includes('canape') || n.includes('canapé') || n.includes('canape'))
    return 'Furniture > Sofas'
  if (s.includes('lit') || n.includes('lit'))
    return 'Furniture > Beds & Accessories > Beds & Bed Frames'
  if (s.includes('matelas') || n.includes('matelas'))
    return 'Furniture > Beds & Accessories > Mattresses'
  if (s.includes('table') || n.includes('table'))
    return 'Furniture > Tables'
  if (s.includes('rangement') || n.includes('rangement') || n.includes('armoire'))
    return 'Furniture > Cabinets & Storage'
  // Repli : du mobilier de maison.
  return 'Furniture'
}

/** Convertit Portable Text en texte brut si shortDescription est vide */
function portableTextToPlain(blocks?: unknown[]): string {
  if (!blocks || !Array.isArray(blocks)) return ''
  return blocks
    .filter(
      (b): b is { _type?: string; children?: { text?: string }[] } =>
        typeof b === 'object' && b !== null,
    )
    .filter((b) => b._type === 'block')
    .map((b) =>
      (b.children || []).map((c) => c.text || '').join(''),
    )
    .join('\n\n')
    .trim()
}

/** Construit une description propre à partir des champs Sanity disponibles */
function buildDescription(product: SanityProduct): string {
  const primary = product.shortDescription?.trim()
  if (primary) return primary

  const fromBlocks = portableTextToPlain(product.description as unknown[])
  if (fromBlocks) return fromBlocks

  // Fallback dernier recours — description synthétisée
  const parts: string[] = [product.name]
  if (product.brand) parts.push(`Marque ${product.brand}`)
  if (product.condition && product.condition !== 'new') {
    parts.push('reconditionné')
  } else {
    parts.push('neuf')
  }
  const dims = [
    product.widthCm ? `L ${product.widthCm} cm` : null,
    product.depthCm ? `P ${product.depthCm} cm` : null,
    product.heightCm ? `H ${product.heightCm} cm` : null,
  ]
    .filter(Boolean)
    .join(' × ')
  if (dims) parts.push(dims)
  parts.push('Mobilier neuf, livré partout en France : au pied de l\u2019immeuble, dans la pièce de votre choix ou installé.')
  return parts.join(' — ')
}

/** Format prix Google Merchant : "350.00 EUR" (2 décimales toujours) */
function formatGooglePrice(value: number): string {
  return `${value.toFixed(2)} EUR`
}

// ─── Construction d'un item ────────────────────────────────────────

function buildItem(product: SanityProduct): string | null {
  // Filtrage : produit inutilisable dans un flux Google
  if (!product.slug?.current) return null
  if (!product.price || product.price <= 0) return null
  const firstImage = product.images?.[0]
  if (!firstImage) return null

  // Image 1200×1600 = format portrait, HD, respectant hotspot Sanity
  const imageUrl = urlFor(firstImage)
    .width(1200)
    .height(1600)
    .fit('crop')
    .url()

  const link = `${SITE_URL}/produit/${product.slug.current}`
  const availability =
    typeof product.stock === 'number' && product.stock > 0
      ? 'in_stock'
      : 'out_of_stock'

  const condition = mapCondition(product.condition)
  const description = buildDescription(product).slice(0, 5000)
  const title = product.name.slice(0, 150)
  const brand = product.brand || STORE_NAME
  // primaryCategory (nouveau système) prioritaire, fallback legacy category
  const cat = product.primaryCategory || product.category
  const category = mapGoogleCategory(cat?.slug?.current, cat?.name)
  const productType = cat?.name || 'Mobilier de maison'

  const hasSale =
    product.salePrice &&
    product.salePrice > 0 &&
    product.salePrice < product.price

  // Google veut : price = prix affiché principal, sale_price = promo éventuelle.
  // Cas 1 : sale actif → price = prix de vente courant, sale_price = prix soldé
  // Cas 2 : pas de sale → price seul
  const priceXml = hasSale
    ? `<g:price>${formatGooglePrice(product.price)}</g:price>
      <g:sale_price>${formatGooglePrice(product.salePrice as number)}</g:sale_price>`
    : `<g:price>${formatGooglePrice(product.price)}</g:price>`

  const mpnXml = product.sku
    ? `<g:mpn>${escapeXml(product.sku)}</g:mpn>`
    : ''

  // Sans GTIN ni MPN certifié fabricant → identifier_exists=no (obligatoire Google)
  const identifierExistsXml = product.sku
    ? '<g:identifier_exists>yes</g:identifier_exists>'
    : '<g:identifier_exists>no</g:identifier_exists>'

  return `    <item>
      <g:id>${escapeXml(product._id)}</g:id>
      <title>${escapeXml(title)}</title>
      <description>${escapeXml(description)}</description>
      <link>${escapeXml(link)}</link>
      <g:image_link>${escapeXml(imageUrl)}</g:image_link>
      <g:availability>${availability}</g:availability>
      ${priceXml}
      <g:condition>${condition}</g:condition>
      <g:brand>${escapeXml(brand)}</g:brand>
      <g:google_product_category>${escapeXml(category)}</g:google_product_category>
      <g:product_type>${escapeXml(productType)}</g:product_type>
      ${mpnXml}
      ${identifierExistsXml}
      <!--
        Pas de bloc g:shipping : le flux annonçait « Retrait showroom,
        0,00 EUR » alors que tout est livré et que le tarif dépend du
        code postal et du montant. Déclarer une livraison gratuite qui
        n'existe pas expose à une suspension du compte Merchant Center.
        Les frais se paramètrent dans Merchant Center, ou se calculeront
        ici par région à partir de la grille du transporteur.
      -->
    </item>`
}

// ─── Handler GET ───────────────────────────────────────────────────

export async function GET() {
  const products = await getAllProducts()

  const items = products
    .map(buildItem)
    .filter((item): item is string => item !== null)
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(STORE_NAME)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(STORE_DESCRIPTION)}</description>
${items}
  </channel>
</rss>
`

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      // Cache CDN : servi frais 1h, stale-while-revalidate jusqu'à 24h.
      // Google Merchant relit le flux 1×/jour → largement suffisant.
      'Cache-Control':
        'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
