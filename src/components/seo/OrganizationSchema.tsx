const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mobiliermalin.com'

/**
 * Schema.org JSON-LD : Organization + LocalBusiness + WebSite.
 *
 * Crucial pour le SEO local (Google Maps, Knowledge Graph, rich snippets
 * avec note Google). Injecté depuis (frontend)/layout.tsx.
 *
 * Les URLs `logoUrl` et `imageUrl` viennent de Sanity (settings.logoOnLight
 * + settings.ogImage). Fallbacks vers /logo.png et /og-image.jpg pour
 * conserver la validité du schema tant que ces fichiers ne sont pas
 * uploadés dans Sanity — mais tout admin peut les remplacer via Studio
 * sans redéploiement.
 */

type Props = {
  logoUrl?: string
  imageUrl?: string
}

export function OrganizationSchema({ logoUrl, imageUrl }: Props = {}) {
  const logo = logoUrl || `${siteUrl}/logo.png`
  const image = imageUrl || logoUrl || `${siteUrl}/og-image.jpg`

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: 'Mobilier Malin',
        legalName: 'SARL 2 M',
        url: siteUrl,
        logo,
        description:
          "Boutique en ligne de mobilier de maison neuf : canapés d'angle, convertibles et modulables, lits coffres avec sommier et tête de lit. Livraison partout en France, vente à distance uniquement.",
        foundingDate: '2021',
        sameAs: [
          'https://www.facebook.com/mobiliermalin',
          'https://www.instagram.com/mobiliermalin',
          'https://www.linkedin.com/company/mobilier-malin',
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+33-6-76-61-70-53',
          contactType: 'customer service',
          email: 'mobiliermalin@gmail.com',
          areaServed: 'FR',
          availableLanguage: ['French'],
        },
      },
      // LocalBusiness retire (30/11/2026) : ce type decrit un commerce
      // ou l'on se rend. L'entrepot de La Penne n'accueille pas de
      // public et la vente se fait uniquement en ligne, avec livraison.
      // Le declarer ferait venir des gens devant une porte fermee.
      // ⚠ MerchantReturnPolicy et OfferShippingDetails retirés temporairement
      // (revert 15/07/2026) : les valeurs 14j / 49€ / 2-5j étaient hardcodées
      // sans validation métier. À réimplémenter quand Sanity siteSettings
      // aura les vrais champs de politique retour + livraison saisis par
      // l'admin (durée, tarif, méthode, minimums, zones).
      // Les Offers Product référencent encore ces @id — Google ignorera
      // proprement les références non résolues jusqu'à la remise en place.
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: 'Mobilier Malin',
        publisher: { '@id': `${siteUrl}/#organization` },
        inLanguage: 'fr-FR',
        // NOTE : SearchAction laissé tant que la route /boutique?q= n'est pas
        // gérée côté serveur. À retirer OU implémenter le handler ?q pour
        // activer réellement la SiteLinks Search Box.
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${siteUrl}/boutique?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}
