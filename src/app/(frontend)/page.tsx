import type { Metadata } from 'next'
import { HeroSlider, type HeroSlide } from '@/components/HeroSlider'
import { ReassuranceBar } from '@/components/sections/ReassuranceBar'
import { CategoriesGrid } from '@/components/sections/CategoriesGrid'
import { FeaturedProducts } from '@/components/sections/FeaturedProducts'
import { ExceptionPieces } from '@/components/sections/ExceptionPieces'
import { ProcessSection } from '@/components/sections/ProcessSection'
import { InvitationVilla } from '@/components/sections/InvitationVilla'
import { NewsletterSection } from '@/components/sections/NewsletterSection'
import { HomePromoPopup } from '@/components/promo/HomePromoPopup'
import { EntreeVilla } from '@/components/villa/EntreeVilla'
import { LatestArrivals } from '@/components/sections/LatestArrivals'
import { getHeroSlides, getSiteSettings, getTopLevelCategories, getFeaturedProducts, getExceptionProducts, getLatestProducts, urlFor, type SanityImage } from '@/lib/sanity'

// Rafraîchissement : 15 minutes au lieu d'une minute. La publication
// dans Studio déclenche /api/revalidate via un webhook, donc le
// contenu se met à jour tout de suite sans que le site ait besoin
// d'interroger Sanity en boucle.
export const revalidate = 900

// Pas de `title` local ici → Next utilise `title.default` du layout racine,
// qui n'est PAS soumis au template. Évite « … — Mobilier Malin | Mobilier
// Malin » en SERP sur la home (duplication de marque = perte de mots-clés
// utiles).
export const metadata: Metadata = {
  description:
    'Canapés d\u2019angle, convertibles, modulables et lits coffres neufs, livrés partout en France. Prix de la livraison connu avant le paiement, facture et garantie 2 ans.',
  alternates: { canonical: '/' },
  keywords: [
    'canapé d\u2019angle',
    'canapé convertible',
    'canapé modulable',
    'canapé velours',
    'lit coffre',
    'lit coffre avec matelas',
    'lit coffre 160x200',
    'canapé livré à domicile',
    'livraison canapé France',
    'mobilier de maison neuf',
  ],
}

/*
 * Visuels d'accueil, en attendant des bannières maison dans Studio.
 *
 * Ce sont des vues de notre propre villa, pas des photos de banque
 * d'images : on y voit les canapés et les lits que l'on vend, dans la
 * lumière où le visiteur va les retrouver en visite. Une photo
 * d'inconnu sous notre nom ne valait pas mieux qu'un cadre vide.
 */
const FALLBACK_SLIDES: HeroSlide[] = [
  {
    id: 'villa-salon',
    title: 'Des canapés qu\u2019on a envie de garder',
    subtitle:
      'Angles, convertibles, modulables. Mobilier neuf, livré partout en France, jusque dans la pièce de votre choix.',
    image: {
      url: '/villa/seq/11_lana/045.avif',
      alt: 'Canapé d\u2019angle LANA dans un salon ouvert sur la mer',
      width: 1280,
      height: 720,
    },
    ctaPrimaryLabel: 'Voir les canapés',
    ctaPrimaryHref: '/categorie/canapes',
    ctaSecondaryLabel: 'Entrer dans la villa',
    ctaSecondaryHref: '/villa',
    textPosition: 'left',
    textColor: 'light',
    overlayOpacity: 50,
  },
  {
    id: 'villa-suite',
    title: 'Lits coffres, sommier et tête de lit inclus',
    subtitle:
      'En 140, 160 ou 180. Avec ou sans matelas, le prix s\u2019affiche dès que vous choisissez.',
    image: {
      url: '/villa/seq/40_tokyo/030.avif',
      alt: 'Lit coffre TOKYO dans une suite ouverte sur la piscine',
      width: 1280,
      height: 720,
    },
    ctaPrimaryLabel: 'Voir les lits',
    ctaPrimaryHref: '/categorie/lits',
    ctaSecondaryLabel: 'Entrer dans la villa',
    ctaSecondaryHref: '/villa',
    textPosition: 'left',
    textColor: 'light',
    overlayOpacity: 45,
  },
]

function sanityImageToMedia(image?: SanityImage, alt?: string): { url: string; alt?: string } | undefined {
  if (!image) return undefined
  return { url: urlFor(image).width(2000).url(), alt: image.alt || alt }
}

export default async function HomePage() {
  const [
    sanitySlides,
    settings,
    sanityCategories,
    featuredProducts,
    exceptionProducts,
    latestProducts,
  ] = await Promise.all([
    getHeroSlides(),
    getSiteSettings(),
    getTopLevelCategories(),
    getFeaturedProducts(8),
    getExceptionProducts(3),
    getLatestProducts(4),
  ])

  // Point focal Sanity → position CSS de l'image dans son cadre. C'est
  // ce qui décide quelle zone reste visible quand le hero recadre.
  const focalOf = (img?: { hotspot?: { x?: number; y?: number } }) =>
    img?.hotspot && typeof img.hotspot.x === 'number' && typeof img.hotspot.y === 'number'
      ? `${Math.round(img.hotspot.x * 100)}% ${Math.round(img.hotspot.y * 100)}%`
      : undefined

  const slides: HeroSlide[] = sanitySlides.length
    ? sanitySlides.map((s) => {
        // Dimensions natives des assets (si récupérées via metadata)
        const desktopDim = s.image.asset?.metadata?.dimensions
        const mobileDim = s.imageMobile?.asset?.metadata?.dimensions

        if (s.fullBanner) {
          // MODE BANNIÈRE COMPLÈTE — on préserve l'image native (pas
          // de crop côté serveur) pour respecter à 100 % le design
          // Canva/Photoshop de l'admin. On sert l'URL sans crop, en
          // largeur maximale pour la qualité, et on passe les
          // dimensions natives au composant qui calculera le ratio.
          return {
            id: s._id,
            title: s.title,
            subtitle: s.subtitle,
            image: {
              url: urlFor(s.image).width(2560).auto('format').url(),
              alt: s.image.alt || s.title,
              width: desktopDim?.width,
              height: desktopDim?.height,
              focal: focalOf(s.image as { hotspot?: { x?: number; y?: number } }),
            },
            imageMobile: s.imageMobile
              ? {
                  url: urlFor(s.imageMobile).width(1000).auto('format').url(),
                  alt: s.imageMobile.alt || s.title,
                  width: mobileDim?.width,
                  height: mobileDim?.height,
                  focal: focalOf(s.imageMobile as { hotspot?: { x?: number; y?: number } }),
                }
              : undefined,
            ctaPrimaryLabel: s.ctaPrimaryLabel,
            ctaPrimaryHref: s.ctaPrimaryHref,
            ctaSecondaryLabel: s.ctaSecondaryLabel,
            ctaSecondaryHref: s.ctaSecondaryHref,
            textPosition: s.textPosition,
            textColor: s.textColor,
            overlayOpacity: s.overlayOpacity,
            fullBanner: true,
            videoUrl: s.video?.asset?.url,
          }
        }

        // Mode classique : crop côté serveur avec hotspot pour un
        // rendu paysage sur desktop / portrait auto sur mobile.
        return {
          id: s._id,
          title: s.title,
          subtitle: s.subtitle,
          image: {
            url: urlFor(s.image).width(2560).height(1000).fit('crop').url(),
            alt: s.image.alt || s.title,
          },
          imageMobile: s.imageMobile
            ? {
                url: urlFor(s.imageMobile).width(800).height(1000).fit('crop').url(),
                alt: s.imageMobile.alt || s.title,
              }
            : {
                url: urlFor(s.image).width(800).height(1000).fit('crop').url(),
                alt: s.image.alt || s.title,
              },
          ctaPrimaryLabel: s.ctaPrimaryLabel,
          ctaPrimaryHref: s.ctaPrimaryHref,
          ctaSecondaryLabel: s.ctaSecondaryLabel,
          ctaSecondaryHref: s.ctaSecondaryHref,
          textPosition: s.textPosition,
          textColor: s.textColor,
          overlayOpacity: s.overlayOpacity,
          fullBanner: false,
          videoUrl: s.video?.asset?.url,
        }
      })
    : FALLBACK_SLIDES

  return (
    <>
      {/* La villa accueille le visiteur : un voile sur la page, pas une
          page à part, pour que l'accueil garde son contenu aux yeux de
          Google. Montré une fois par visiteur. */}
      <EntreeVilla />
      {/* Popup promo (Réglages du site → 🎉 Popup promo) — home
          uniquement, une fois par visiteur et par campagne */}
      {settings.promoPopupEnabled && settings.promoPopupImage?.asset && (
        <HomePromoPopup
          imageUrl={urlFor(settings.promoPopupImage).width(900).url()}
          imageAlt="Offre promotionnelle Mobilier Malin"
          href={settings.promoPopupLink || '/boutique'}
          buttonLabel={settings.promoPopupButtonLabel || 'Découvrir l\'offre'}
          campaignId={settings.promoPopupCampaignId || 'promo'}
        />
      )}
      {/* Titre principal de la page. En mode bannière, l'image porte tout
          le message et la page n'a plus aucun titre lisible par Google :
          on lui en donne un, réservé aux moteurs et aux lecteurs d'écran.
          Dans les autres modes, le premier slide porte déjà son H1. */}
      {slides[0]?.fullBanner && !slides[0]?.videoUrl && (
        <h1 className="sr-only">Canapés et lits coffres neufs, livrés partout en France</h1>
      )}
      <HeroSlider
        slides={slides}
        autoplayEnabled={settings.heroAutoplayEnabled ?? true}
        autoplayDelay={(settings.heroAutoplayDelay ?? 5) * 1000}
        stopOnHover={settings.heroStopOnHover ?? false}
      />
      {/* La page d'accueil ne raconte plus l'atelier : elle montre ce
          qu'on vend, dit ce que coûte la livraison, et laisse le
          catalogue parler. */}
      <ReassuranceBar />
      <CategoriesGrid categories={sanityCategories} />
      <FeaturedProducts products={featuredProducts} />
      <LatestArrivals products={latestProducts} />
      <InvitationVilla />
      <ExceptionPieces products={exceptionProducts} />
      <ProcessSection />
      <NewsletterSection />
    </>
  )
}
