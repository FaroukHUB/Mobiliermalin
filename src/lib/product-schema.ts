/**
 * Product Schema.org JSON-LD builder — architecture modulaire.
 *
 * Helpers exposés :
 *   - buildProductSchema(product) → Product complet
 *   - buildOfferSchema(product)   → sous-objet Offer
 *   - buildVideoSchema(product)   → VideoObject ou null si incomplet
 *   - buildBrandSchema(product)   → Brand avec sameAs (ou undefined)
 *
 * Règle absolue : jamais de valeur fabriquée. Chaque champ optionnel n'est
 * émis que si Sanity contient une donnée réelle correspondante. Voir
 * lib/schema-mappings.ts pour les correspondances centralisées.
 */

import type { SanityProduct } from './sanity'
import { urlFor } from './sanity'
import { stockEstUnDecompte } from './disponibilite'
import {
  BRAND_OFFICIAL_URL,
  CONDITION_TO_SCHEMA_ORG,
  realBrand,
  resolveSchemaOrgAvailability,
} from './schema-mappings'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mobiliermalin.com'


// ─── Video ──────────────────────────────────────────────────
/**
 * Construit un VideoObject uniquement si toutes les données requises
 * sont présentes : URL + description + uploadDate.
 * Retourne null sinon — jamais de fabrication.
 */
export function buildVideoSchema(
  product: SanityProduct,
): Record<string, unknown> | null {
  const { videoUrl, videoDescription, videoUploadDate, videoThumbnail } = product
  if (!videoUrl || !videoDescription || !videoUploadDate) return null

  // YouTube : miniature auto depuis l'ID (i.ytimg.com est stable)
  const ytMatch = videoUrl.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  )
  if (ytMatch) {
    const id = ytMatch[1]
    return {
      '@type': 'VideoObject',
      name: `Présentation vidéo — ${product.name}`,
      description: videoDescription,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      contentUrl: videoUrl,
      embedUrl: `https://www.youtube.com/embed/${id}`,
      uploadDate: videoUploadDate.slice(0, 10),
    }
  }

  // Vimeo ou autre : nécessite un thumbnail explicite (pas d'auto-génération fiable)
  if (!videoThumbnail) return null
  const thumbnailUrl = urlFor(videoThumbnail).width(1280).height(720).fit('crop').url()

  const vimMatch = videoUrl.match(/vimeo\.com\/(\d+)/)
  if (vimMatch) {
    return {
      '@type': 'VideoObject',
      name: `Présentation vidéo — ${product.name}`,
      description: videoDescription,
      thumbnailUrl,
      contentUrl: videoUrl,
      embedUrl: `https://player.vimeo.com/video/${vimMatch[1]}`,
      uploadDate: videoUploadDate.slice(0, 10),
    }
  }

  return {
    '@type': 'VideoObject',
    name: `Présentation vidéo — ${product.name}`,
    description: videoDescription,
    thumbnailUrl,
    contentUrl: videoUrl,
    uploadDate: videoUploadDate.slice(0, 10),
  }
}

// ─── Brand ──────────────────────────────────────────────────
export function buildBrandSchema(
  product: SanityProduct,
): Record<string, unknown> | undefined {
  // « Autre » n'est pas une marque : mieux vaut ne rien déclarer que
  // de déclarer à Google une entité qui s'appelle Autre.
  const name = realBrand(product.brand)
  if (!name) return undefined
  const sameAs = BRAND_OFFICIAL_URL[name]
  return {
    '@type': 'Brand',
    name,
    ...(sameAs && { sameAs }),
  }
}

// ─── Offer ──────────────────────────────────────────────────
export function buildOfferSchema(product: SanityProduct): Record<string, unknown> {
  const url = `${SITE_URL}/produit/${product.slug.current}`
  const effectivePrice =
    product.salePrice && product.salePrice < product.price
      ? product.salePrice
      : product.price

  const itemCondition = product.condition
    ? CONDITION_TO_SCHEMA_ORG[product.condition] ||
      'https://schema.org/RefurbishedCondition'
    : 'https://schema.org/RefurbishedCondition'

  const availability = resolveSchemaOrgAvailability(product)

  // priceValidUntil : émis UNIQUEMENT si une vraie date de fin de promo existe.
  const priceValidUntil = product.salePriceValidUntil
    ? product.salePriceValidUntil.slice(0, 10)
    : undefined

  // availabilityStarts : pour backorder avec date de retour connue
  const availabilityStarts =
    product.availabilityStatus === 'backorder' && product.restockExpectedDate
      ? product.restockExpectedDate.slice(0, 10)
      : undefined

  const offer: Record<string, unknown> = {
    '@type': 'Offer',
    '@id': `${url}#offer`,
    url,
    priceCurrency: 'EUR',
    price: effectivePrice,
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: effectivePrice,
      priceCurrency: 'EUR',
      valueAddedTaxIncluded: true,
    },
    ...(priceValidUntil && { priceValidUntil }),
    itemCondition,
    availability,
    ...(availabilityStarts && { availabilityStarts }),
    seller: { '@id': `${SITE_URL}/#organization` },
    businessFunction: 'https://schema.org/Sell',
    // hasMerchantReturnPolicy et shippingDetails : à réactiver dans une itération
    // suivante quand Sanity commercePolicy sera défini. Ne rien émettre tant que
    // les données commerciales ne sont pas confirmées.
  }

  // inventoryLevel seulement si le chiffre est un vrai decompte. Le
  // catalogue est approvisionne a la commande et porte un 99 de
  // convenance : le declarer a Google serait annoncer un inventaire
  // qui n'existe pas. `availability` suffit a dire que c'est vendable.
  if (stockEstUnDecompte(product.stock)) {
    offer.inventoryLevel = {
      '@type': 'QuantitativeValue',
      value: product.stock,
    }
  }

  // Produit a declinaisons : une seule page, plusieurs prix. Annoncer
  // 690 € quand la page va de 690 a 2 227 € serait un ecart entre le
  // balisage et ce que voit l'internaute, ce que Google sanctionne.
  // AggregateOffer dit l'amplitude reelle.
  const prixVariantes = (product.variants ?? [])
    .map((v) => v.price)
    .filter((p): p is number => typeof p === 'number' && p > 0)
  if ((product.options?.length ?? 0) > 0 && prixVariantes.length > 1) {
    const { price: _price, priceSpecification: _spec, ...commun } = offer
    return {
      ...commun,
      '@type': 'AggregateOffer',
      lowPrice: Math.min(...prixVariantes),
      highPrice: Math.max(...prixVariantes),
      offerCount: prixVariantes.length,
    }
  }

  return offer
}

// ─── additionalProperty[] : les caracteristiques du produit ──
// Reprend le tableau saisi sur la fiche (anti-taches, structure,
// garantie, fabrication...) et le declare a Google tel quel. Avant, ces
// proprietes etaient des champs d'ergonomie propres au mobilier de
// bureau ; le catalogue n'en a plus.
function buildErgonomicsProperties(
  product: SanityProduct,
): Array<Record<string, unknown>> {
  return (product.caracteristiques || [])
    .filter((c) => c?.label && c?.value)
    .map((c) => ({
      '@type': 'PropertyValue',
      name: c.label,
      value: c.value,
    }))
}

// ─── Product (top-level) ────────────────────────────────────
export function buildProductSchema(
  product: SanityProduct,
): Record<string, unknown> {
  const url = `${SITE_URL}/produit/${product.slug.current}`

  // Images multi-ratios pour Google Images (1:1, 4:3, 16:9)
  const images = (product.images || []).flatMap((img) => {
    const base = urlFor(img)
    return [
      base.width(1200).height(1200).fit('crop').url(),
      base.width(1200).height(900).fit('crop').url(),
      base.width(1200).height(675).fit('crop').url(),
    ]
  })

  const brand = buildBrandSchema(product)
  const additionalProperty = buildErgonomicsProperties(product)
  const video = buildVideoSchema(product)

  // sameAs : liens externes vers l'entité produit (fabricant/doc/wiki)
  const sameAs: string[] = []
  if (product.seo?.productReferenceUrl) sameAs.push(product.seo.productReferenceUrl)

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    ...(product.shortDescription && { description: product.shortDescription }),
    ...(images.length > 0 && { image: images }),
    ...(product.sku && {
      sku: product.sku,
      productID: `sku:${product.sku}`,
    }),
    ...(product.mpn && { mpn: product.mpn }),
    ...(brand && {
      brand,
      manufacturer: { '@type': 'Organization', name: brand.name },
    }),
    ...(product.color && { color: product.color }),
    ...(product.material && { material: product.material }),
    ...(product.widthCm && {
      width: {
        '@type': 'QuantitativeValue',
        value: product.widthCm,
        unitCode: 'CMT',
      },
    }),
    ...(product.depthCm && {
      depth: {
        '@type': 'QuantitativeValue',
        value: product.depthCm,
        unitCode: 'CMT',
      },
    }),
    ...(product.heightCm && {
      height: {
        '@type': 'QuantitativeValue',
        value: product.heightCm,
        unitCode: 'CMT',
      },
    }),
    ...(product.weightKg && {
      weight: {
        '@type': 'QuantitativeValue',
        value: product.weightKg,
        unitCode: 'KGM',
      },
    }),
    ...(additionalProperty.length > 0 && { additionalProperty }),
    ...(sameAs.length > 0 && { sameAs }),
    ...(video && { video }),
    offers: buildOfferSchema(product),
  }

  return schema
}
