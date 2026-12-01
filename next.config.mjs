/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Loader custom → bypass du proxy `/_next/image` de Vercel pour les
    // images Sanity et Unsplash. Voir src/lib/image-loader.ts.
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'cdn.sanity.io' },
    ],
  },
  // La visite immersive est un lecteur autonome, livré en HTML/JS par
  // l'atelier qui l'a produite. Il vit dans public/villa et n'est pas
  // réécrit en React : le porter ferait courir le risque de casser son
  // moteur de défilement pour rien. Cette réécriture sert /villa sans
  // que le visiteur voie le nom du fichier.
  async rewrites() {
    return [{ source: '/villa', destination: '/villa/index.html' }]
  },
  // Force la version canonique du domaine (non-www, https) pour éviter
  // toute duplication de contenu côté Google.
  async redirects() {
    return [
      // www.mobiliermalin.com/* → mobiliermalin.com/*
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.mobiliermalin.com' }],
        destination: 'https://mobiliermalin.com/:path*',
        permanent: true,
      },
      // ─────────────────────────────────────────────────────────────
      // Fin de l'activité mobilier de bureau d'occasion. Les pages de
      // ce commerce (blog, guides, charte qualité, attestation RSE,
      // landings par ville, rayons bureau) n'existent plus. Chacune
      // renvoie vers la page qui la remplace le mieux, pour ne pas
      // laisser de 404 à Google ni aux visiteurs qui ont gardé un lien.
      // ─────────────────────────────────────────────────────────────
      { source: '/blog', destination: '/boutique', permanent: true },
      { source: '/blog/:slug*', destination: '/boutique', permanent: true },
      { source: '/guides', destination: '/boutique', permanent: true },
      { source: '/guides/:path*', destination: '/boutique', permanent: true },
      { source: '/charte-qualite', destination: '/livraison', permanent: true },
      { source: '/attestation-rse', destination: '/notre-demarche', permanent: true },
      // Landings par ville et rayons bureau, supprimés avec l'activité
      { source: '/bureau-occasion-:ville', destination: '/boutique', permanent: true },
      { source: '/mobilier-bureau-occasion-marseille', destination: '/boutique', permanent: true },
      { source: '/mobilier-bureau-reconditionne-:ville', destination: '/boutique', permanent: true },
      // ─────────────────────────────────────────────────────────────
      // 301 depuis les URL de l'ancien site WordPress toujours vues
      // par Google dans la Search Console. Objectif : rendre chaque
      // 404 utile (transmission du jus SEO vers la page équivalente).
      // ─────────────────────────────────────────────────────────────
      { source: '/accueil', destination: '/', permanent: true },
      { source: '/accueil/', destination: '/', permanent: true },
      {
        source: '/politique-de-confidentialite',
        destination: '/politique-confidentialite',
        permanent: true,
      },
      {
        source: '/politique-de-confidentialite/',
        destination: '/politique-confidentialite',
        permanent: true,
      },
      // Toute URL héritée WordPress (thème + wp-content / wp-includes)
      // → renvoyée sur l'accueil pour purger l'ancien index.
      {
        source: '/wp-content/:path*',
        destination: '/',
        permanent: true,
      },
      {
        source: '/wp-includes/:path*',
        destination: '/',
        permanent: true,
      },
      {
        source: '/wp-json/:path*',
        destination: '/',
        permanent: true,
      },
      // Anciennes catégories / archives WP
      { source: '/category/:path*', destination: '/boutique', permanent: true },
      { source: '/product-category/:path*', destination: '/boutique', permanent: true },
      { source: '/product/:slug', destination: '/produit/:slug', permanent: true },
      { source: '/shop', destination: '/boutique', permanent: true },
      { source: '/shop/', destination: '/boutique', permanent: true },
      // Résolution cannibalisation slug catégorie bureau
      // (identifiée dans l'audit SEO initial). Le slug court `bureau`
      // est la source de vérité Sanity (utilisé par les 8 pages ville
      // via CATEGORY_SLUG). Le slug long `bureaux-individuels` était
      // un fallback statique historique.
      // Rayons de l'ancien catalogue bureau, supprimés de Sanity le
      // 01/12/2026 (sauvegarde : sauvegardes/rayons-bureau-supprimes-2026-12-01.json).
      // Ils ont été indexés : on les renvoie au catalogue plutôt que
      // de laisser 35 pages en 404.
      { source: '/categorie/bureaux-individuels', destination: '/boutique', permanent: true },
      { source: '/categorie/fauteuils-ergonomiques', destination: '/boutique', permanent: true },
      { source: '/categorie/armoires-rangements', destination: '/boutique', permanent: true },
      { source: '/categorie/chaises-accueil-reunion', destination: '/boutique', permanent: true },
      { source: '/categorie/chaises-formation', destination: '/boutique', permanent: true },
      { source: '/categorie/tables-de-reunion', destination: '/boutique', permanent: true },
      { source: '/categorie/espaces-detente', destination: '/boutique', permanent: true },
      { source: '/categorie/caissons', destination: '/boutique', permanent: true },
      { source: '/categorie/accessoires', destination: '/boutique', permanent: true },
      { source: '/categorie/armoires-basse', destination: '/boutique', permanent: true },
      { source: '/categorie/armoires-haute', destination: '/boutique', permanent: true },
      { source: '/categorie/assise', destination: '/boutique', permanent: true },
      { source: '/categorie/bench', destination: '/boutique', permanent: true },
      { source: '/categorie/broyeurs-a-papiers', destination: '/boutique', permanent: true },
      { source: '/categorie/bureau', destination: '/boutique', permanent: true },
      { source: '/categorie/bureau-angle', destination: '/boutique', permanent: true },
      { source: '/categorie/bureau-droit', destination: '/boutique', permanent: true },
      { source: '/categorie/bureaux-assis-debout', destination: '/boutique', permanent: true },
      { source: '/categorie/cabine-phonique', destination: '/boutique', permanent: true },
      { source: '/categorie/caissons-de-bureaux', destination: '/boutique', permanent: true },
      { source: '/categorie/chaises-accueils', destination: '/boutique', permanent: true },
      { source: '/categorie/chaises-de-reunions', destination: '/boutique', permanent: true },
      { source: '/categorie/chaises-design', destination: '/boutique', permanent: true },
      { source: '/categorie/chaises-pliantes', destination: '/boutique', permanent: true },
      { source: '/categorie/cloison-acoustique', destination: '/boutique', permanent: true },
      { source: '/categorie/cloison-amovible', destination: '/boutique', permanent: true },
      { source: '/categorie/convivialite', destination: '/boutique', permanent: true },
      { source: '/categorie/corbeilles-a-papiers', destination: '/boutique', permanent: true },
      { source: '/categorie/espace-attente', destination: '/boutique', permanent: true },
      { source: '/categorie/fauteuil-lounge', destination: '/boutique', permanent: true },
      { source: '/categorie/lampes-de-bureaux', destination: '/boutique', permanent: true },
      { source: '/categorie/pack-special-rentree', destination: '/boutique', permanent: true },
      { source: '/categorie/porte-manteaux', destination: '/boutique', permanent: true },
      { source: '/categorie/pouf', destination: '/boutique', permanent: true },
      { source: '/categorie/rangements', destination: '/boutique', permanent: true },
      { source: '/categorie/reunion', destination: '/boutique', permanent: true },
      { source: '/categorie/table', destination: '/boutique', permanent: true },
      { source: '/categorie/table-pliante', destination: '/boutique', permanent: true },
      { source: '/categorie/table-reunion', destination: '/boutique', permanent: true },
      { source: '/categorie/tabouret', destination: '/boutique', permanent: true },
      { source: '/categorie/vestiaire', destination: '/boutique', permanent: true },
    ]
  },
  // Sécurité + signal SEO : HSTS force https sur tous les liens
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
}

export default nextConfig
