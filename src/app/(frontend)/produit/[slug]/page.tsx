import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { type PortableTextBlock } from 'next-sanity'
import { Phone, Mail, Truck, ShieldCheck, FileBadge2 } from 'lucide-react'
import { getProductBySlugIncludingSold, getAllProductSlugs, getRelatedProducts, urlFor } from '@/lib/sanity'
import { formatPrice } from '@/lib/utils'
import { buildProductSchema } from '@/lib/product-schema'
import { realBrand } from '@/lib/schema-mappings'
import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import { productBreadcrumb } from '@/lib/breadcrumbs'
import { ProductGallery } from '@/components/product/ProductGallery'
import { ProductTabs } from '@/components/product/ProductTabs'
import { ProductFAQ } from '@/components/product/ProductFAQ'
import { RelatedProducts } from '@/components/product/RelatedProducts'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { ProductVariantPicker } from '@/components/product/ProductVariantPicker'
import { BandeauVilla } from '@/components/product/BandeauVilla'
import { LEGAL } from '@/lib/legal'
import { libelleDisponibilite } from '@/lib/disponibilite'

// Rafraîchissement : 15 minutes au lieu d'une minute. La publication
// dans Studio déclenche /api/revalidate via un webhook, donc le
// contenu se met à jour tout de suite sans que le site ait besoin
// d'interroger Sanity en boucle.
export const revalidate = 900

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mobiliermalin.com'

type Params = { slug: string }

const CONDITION_LABELS: Record<string, string> = {
  new: 'Neuf',
  excellent: 'Excellent état',
  'very-good': 'Très bon état',
  good: 'Bon état',
  fair: 'État correct',
}

export async function generateStaticParams() {
  const slugs = await getAllProductSlugs()
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlugIncludingSold(slug)
  if (!product) return { title: 'Produit introuvable' }

  const firstImage = product.images?.[0]
  const effectivePrice = product.salePrice && product.salePrice < product.price ? product.salePrice : product.price
  // OG image : priorité au SEO override, sinon 1re photo produit
  const ogSanityImage = product.seo?.ogImage || firstImage
  const ogImageUrl = ogSanityImage
    ? urlFor(ogSanityImage).width(1200).height(630).fit('crop').url()
    : undefined
  // Canonical : override SEO (variant → hub) sinon canonique standard
  const canonicalPath = product.seo?.canonicalUrl || `/produit/${slug}`
  return {
    title:
      product.seo?.metaTitle || `${product.name} — ${formatPrice(effectivePrice)}`,
    description:
      product.seo?.metaDescription ||
      product.shortDescription ||
      `${product.name} — mobilier neuf, livré partout en France. Prix de la livraison affiché avant le paiement, garantie 2 ans.`,
    alternates: { canonical: canonicalPath },
    ...(product.seo?.noIndex && {
      robots: { index: false, follow: true },
    }),
    openGraph: {
      title: product.name,
      description: product.shortDescription,
      images: ogImageUrl ? [{ url: ogImageUrl }] : undefined,
    },
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<Params>
}) {
  const { slug } = await params
  const product = await getProductBySlugIncludingSold(slug)
  if (!product) notFound()

  // primaryCategory (O3) prioritaire pour breadcrumb & URL canonique — évite
  // le duplicate content quand un produit appartient à plusieurs catégories.
  // Fallback sur `category` (comportement historique).
  const category = product.primaryCategory || product.category
  const conditionLabel = product.condition ? CONDITION_LABELS[product.condition] : null
  // « Autre » n'est pas un nom de marque : on n'affiche rien plutôt que
  // de faire lire « Autre » au client et à Google.
  const brandLabel = realBrand(product.brand)

  // Cross-sell : 4 pièces de la même catégorie (fallback : derniers publiés)
  const relatedProducts = await getRelatedProducts(
    product.slug.current,
    category?.slug?.current,
    4,
  )

  // Galerie avec 3 résolutions par image : main (1600), thumb (400), zoom (2400)
  const galleryItems = (product.images || []).map((img, i) => ({
    src: urlFor(img).width(2400).fit('max').url(),
    mainSrc: urlFor(img).width(1600).height(1600).fit('crop').url(),
    thumbSrc: urlFor(img).width(400).height(400).fit('crop').url(),
    alt: img.alt || `${product.name} - vue ${i + 1}`,
  }))

  // JSON-LD Product schema — best-in-class (voir lib/product-schema.ts).
  // Génère un balisage complet : identité (sku/mpn/brand.sameAs), attributs
  // physiques (dimensions/poids), attributs ergonomiques (additionalProperty[]),
  // certifications, vidéo (VideoObject), offer avec priceValidUntil dynamique,
  // warranty, shippingDetails et returnPolicy référencés par @id.
  const productSchema = buildProductSchema(product)

  // BreadcrumbList schema : émis par le composant <Breadcrumbs> ci-dessous
  // via lib/breadcrumbs.productBreadcrumb() — source unique de vérité.

  // Pièce vendue : la fiche reste en ligne (le stock tourne, le modèle
  // peut revenir) mais on remplace l'achat par une mise en relation.
  const isSold = product.status === 'sold'
  const isInStock = !isSold && product.stock > 0
  const hasSale = !!product.salePrice && product.salePrice < product.price
  const displayPrice = hasSale ? product.salePrice! : product.price
  const discountReference =
    product.comparePrice && product.comparePrice > displayPrice
      ? product.comparePrice
      : hasSale
        ? product.price
        : undefined
  const discount = discountReference
    ? Math.round((1 - displayPrice / discountReference) * 100)
    : 0
  const savings = hasSale ? product.price - product.salePrice! : 0

  // Produit à déclinaisons : le prix, le choix et l'ajout au panier
  // forment un seul bloc interactif, car le prix dépend du choix.
  // `product.price` n'est alors qu'un prix d'appel, celui de la version
  // la moins chère.
  const options = product.options?.filter((o) => o.values?.length) ?? []
  const variants = product.variants ?? []
  const aDesVariantes = options.length > 0 && variants.length > 0
  const avecSelecteur = aDesVariantes && isInStock

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />

      <Breadcrumbs items={productBreadcrumb(product)} className="bg-ivory-dark border-b border-line" />

      <section className="container py-10 md:py-16">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">
          <div>
            <ProductGallery
              productName={product.name}
              images={galleryItems}
              // La remise dépend de la version choisie : une pastille
              // unique sur la photo mentirait sur onze versions. Le
              // sélecteur affiche l'économie de la version retenue.
              discount={aDesVariantes ? 0 : discount}
            />
          </div>

          <div>
            {(brandLabel || conditionLabel) && (
              <p className="eyebrow inline-flex items-center gap-2 flex-wrap">
                {/* Plus de lien vers la charte qualité : elle décrit la
                    grille d'état du mobilier d'occasion, qui n'a plus de
                    sens devant un produit neuf. */}
                <span>{[brandLabel, conditionLabel].filter(Boolean).join(' · ')}</span>
              </p>
            )}
            <h1 className="text-display mt-3 font-serif leading-[1.05]">{product.name}</h1>

            {avecSelecteur ? (
              <ProductVariantPicker
                options={options}
                variants={variants}
                product={{
                  id: product._id,
                  slug: product.slug.current,
                  name: product.name,
                  imageUrl: galleryItems[0]?.thumbSrc,
                  imageAlt: product.name,
                  maxStock: product.stock,
                  brand: brandLabel,
                  conditionLabel: conditionLabel || undefined,
                }}
              />
            ) : (
            <div className="mt-6">
              {aDesVariantes && (
                <p className="text-[0.65rem] uppercase tracking-widest text-ink-mute mb-1">
                  À partir de
                </p>
              )}
              {hasSale ? (
                <div className="flex items-end gap-5 flex-wrap">
                  <div>
                    <p className="text-[0.65rem] uppercase tracking-widest text-promo font-medium mb-1">
                      Prix soldé
                    </p>
                    <span className="font-serif text-4xl md:text-5xl text-promo leading-none">
                      {formatPrice(displayPrice)}
                      <span className="ml-2 text-[0.4em] font-sans tracking-wider opacity-60 align-baseline uppercase">
                        TTC
                      </span>
                    </span>
                  </div>
                  <div>
                    <p className="text-[0.65rem] uppercase tracking-widest text-ink-mute mb-1">
                      Prix de vente
                    </p>
                    <span className="text-lg text-ink-mute line-through leading-none block">
                      {formatPrice(product.price)}
                    </span>
                  </div>
                  {product.comparePrice && product.comparePrice > product.price && (
                    <div>
                      <p className="text-[0.65rem] uppercase tracking-widest text-ink-mute/70 mb-1">
                        Prix neuf
                      </p>
                      <span className="text-base text-ink-mute/70 line-through leading-none block">
                        {formatPrice(product.comparePrice)}
                      </span>
                    </div>
                  )}
                  <div className="bg-promo text-ivory text-[0.7rem] uppercase tracking-widest font-medium px-2.5 py-1">
                    Économie {formatPrice(savings)}
                  </div>
                </div>
              ) : product.comparePrice && product.comparePrice > product.price ? (
                <div className="flex items-end gap-5 flex-wrap">
                  <div>
                    <p className="text-[0.65rem] uppercase tracking-widest text-gold-dark font-medium mb-1">
                      Prix de vente
                    </p>
                    <span className="font-serif text-4xl md:text-5xl text-ink leading-none">
                      {formatPrice(product.price)}
                      <span className="ml-2 text-[0.4em] font-sans tracking-wider opacity-60 align-baseline uppercase">
                        TTC
                      </span>
                    </span>
                  </div>
                  <div>
                    <p className="text-[0.65rem] uppercase tracking-widest text-ink-mute mb-1">
                      Prix neuf
                    </p>
                    <span className="text-lg text-ink-mute line-through leading-none block">
                      {formatPrice(product.comparePrice)}
                    </span>
                  </div>
                  <div className="bg-gold/10 text-gold-dark text-[0.7rem] uppercase tracking-widest font-medium px-2.5 py-1">
                    Économie {formatPrice(product.comparePrice - product.price)}
                  </div>
                </div>
              ) : (
                <span className="font-serif text-4xl md:text-5xl text-ink leading-none">
                  {formatPrice(product.price)}
                  <span className="ml-2 text-[0.4em] font-sans tracking-wider opacity-60 align-baseline uppercase">
                    TTC
                  </span>
                </span>
              )}
            </div>
            )}
            <p className="mt-1 text-xs text-ink-mute uppercase tracking-widest">
              {isSold
                ? 'Cette pièce a trouvé preneur'
                : libelleDisponibilite(product.stock)}
            </p>

            {isSold && (
              <div className="mt-6 bg-ivory-dark border-l-4 border-gold p-5">
                <p className="font-serif text-lg text-ink">
                  Cette pièce est partie, mais notre stock tourne
                </p>
                <p className="mt-2 text-sm text-ink-soft leading-relaxed">
                  Nous récupérons régulièrement du mobilier professionnel du
                  même type. Dites-nous ce que vous cherchez : nous vous
                  prévenons dès qu&apos;un modèle équivalent entre à
                  l&apos;atelier, ou nous vous proposons une pièce comparable
                  déjà disponible.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/contact" className="btn-gold">
                    Demander un modèle équivalent
                  </Link>
                  <a href="tel:+33676617053" className="btn-outline">
                    06 76 61 70 53
                  </a>
                </div>
              </div>
            )}

            {product.shortDescription && (
              <p className="mt-6 text-ink-soft leading-relaxed">{product.shortDescription}</p>
            )}

            {avecSelecteur ? null : isInStock ? (
              <>
                <div className="mt-8">
                  <AddToCartButton
                    product={{
                      id: product._id,
                      slug: product.slug.current,
                      name: product.name,
                      price: displayPrice,
                      imageUrl: galleryItems[0]?.thumbSrc,
                      imageAlt: product.name,
                      maxStock: product.stock,
                      brand: brandLabel,
                      conditionLabel: conditionLabel || undefined,
                    }}
                  />
                </div>
              </>
            ) : isSold ? null : (
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/contact" className="btn-gold">Demander la disponibilité</Link>
                <Link href="/contact" className="btn-outline">Poser une question</Link>
              </div>
            )}

            {/* Passage vers la visite : un visiteur venu de Google n'a
                pas vu l'entrée de la villa, c'est sa seule porte. */}
            {product.villaKey && (
              <BandeauVilla
                villaKey={product.villaKey}
                famille={
                  product.primaryCategory?.slug?.current === 'lits' ||
                  product.categories?.some((c) => c.slug?.current === 'lits')
                    ? 'lit'
                    : 'canape'
                }
              />
            )}

            <div className="mt-4">
              <Link href="/contact" className="text-xs text-ink-mute hover:text-gold-dark underline underline-offset-2">
                Poser une question sur ce produit
              </Link>
            </div>

            <ul className="mt-8 space-y-3 text-sm">
              <li className="flex items-start gap-3 text-ink-soft">
                <ShieldCheck className="h-4 w-4 text-gold mt-1 shrink-0" strokeWidth={1.5} />
                <span><strong className="text-ink">Mobilier neuf</strong>, garantie légale de conformité 2 ans</span>
              </li>
              <li className="flex items-start gap-3 text-ink-soft">
                <Truck className="h-4 w-4 text-gold mt-1 shrink-0" strokeWidth={1.5} />
                <span>Livraison partout en France : au pied de l&apos;immeuble, dans la pièce ou installé</span>
              </li>
              <li className="flex items-start gap-3 text-ink-soft">
                <FileBadge2 className="h-4 w-4 text-gold mt-1 shrink-0" strokeWidth={1.5} />
                <span>Facture émise à chaque commande · 14 jours pour changer d&apos;avis</span>
              </li>
            </ul>

            <div className="mt-10 pt-6 border-t border-line flex flex-wrap items-center gap-6 text-sm text-ink-mute">
              <a href={`tel:${LEGAL.telephoneTel}`} className="inline-flex items-center gap-2 hover:text-gold-dark">
                <Phone className="h-4 w-4" /> {LEGAL.telephone}
              </a>
              <a href={`mailto:${LEGAL.email}`} className="inline-flex items-center gap-2 hover:text-gold-dark">
                <Mail className="h-4 w-4" /> {LEGAL.email}
              </a>
            </div>
          </div>
        </div>
      </section>

      <ProductTabs
        description={
          Array.isArray(product.description)
            ? (product.description as PortableTextBlock[])
            : undefined
        }
        specs={{
          widthCm: product.widthCm,
          depthCm: product.depthCm,
          heightCm: product.heightCm,
          material: product.material,
          color: product.color,
          brand: brandLabel,
          condition: product.condition,
          sku: product.sku,
        }}
        legal={{
          telephoneTel: LEGAL.telephoneTel,
          telephone: LEGAL.telephone,
          email: LEGAL.email,
        }}
      />

      <ProductFAQ
        productName={product.name}
        brand={brandLabel}
        conditionLabel={conditionLabel}
        stock={product.stock}
      />

      <RelatedProducts
        products={relatedProducts}
        categoryName={category?.name}
        categorySlug={category?.slug?.current}
      />
    </>
  )
}
