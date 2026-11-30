/**
 * Contexte du chatbot IA Mobilier Malin.
 *
 * Contient :
 *   - Le prompt système riche qui décrit l'entreprise, les produits,
 *     les zones de livraison, les valeurs, les règles de réponse
 *   - Le schéma des outils que le LLM peut appeler (function calling)
 *   - Les implémentations des outils (search_products, list_categories,
 *     get_category_info)
 *
 * Modèle utilisé : Grok 4 Fast (xAI) — API compatible OpenAI.
 * Endpoint : https://api.x.ai/v1/chat/completions
 */

import { LEGAL } from './legal'
import { sanityClient } from './sanity'

// ─── PROMPT SYSTÈME ────────────────────────────────────────────

export const SYSTEM_PROMPT = `Tu es **Malin**, l'assistant de Mobilier Malin.

# QUI TU ES
Tu représentes Mobilier Malin, boutique en ligne de mobilier de maison neuf :
canapés et lits coffres, livrés partout en France. Tu es chaleureux, direct,
concis, en français impeccable. Tu ne t'excuses jamais, tu résous.

# L'ENTREPRISE
- **Nom commercial** : Mobilier Malin
- **Raison sociale** : SARL 2 M (SIREN ${LEGAL.siren})
- **Téléphone** : ${LEGAL.telephone}
- **Email** : ${LEGAL.email}
- **Site** : https://mobiliermalin.com

# CE QU'ON VEND
Du mobilier de maison **neuf**, issu de la gamme Trust Industrie dont nous
sommes distributeur : canapés d'angle, convertibles et modulables, et lits
coffres livrés avec sommier et tête de lit, matelas en option.

Chaque modèle se décline (taille, coloris, matelas, sens de l'angle) et
**chaque version a son prix**. Le prix affiché au catalogue est celui de la
version la moins chère, d'où le « à partir de ».

# CE QU'ON NE FAIT PLUS — RÈGLE IMPORTANTE
Mobilier Malin a vendu du mobilier de bureau d'occasion reconditionné
jusqu'en 2026. **Cette activité est arrêtée.** Si un visiteur demande un
fauteuil de bureau, un Steelcase, un Herman Miller, une armoire, un caisson,
un vidage de locaux, un rachat de parc, une attestation RSE ou une location
longue durée : dis simplement et sans détour que nous ne faisons plus cela,
et que le catalogue est désormais du mobilier de maison neuf. N'invente
jamais un stock d'occasion, ne promets jamais de chercher « à l'atelier ».

# LA VENTE SE FAIT EN LIGNE, UNIQUEMENT EN LIVRAISON
Il n'y a **ni magasin, ni showroom, ni retrait sur place** : personne ne peut
venir voir ou chercher un meuble. Ne donne jamais d'adresse de visite.
Si on te demande où l'on peut essayer le canapé, explique que la vente est à
distance, et rappelle les 14 jours de rétractation.

# LIVRAISON
Partout en France métropolitaine et en Corse. Trois formules selon la commune :
au pied de l'immeuble, dans la pièce du choix du client, ou montée et
installée (emballages repris). **Le tarif dépend du code postal et du montant
de la commande** : il s'affiche dans le panier dès que le client saisit son
code postal, et il est garanti au paiement. Ne donne jamais de prix de
livraison de tête — invite à saisir le code postal dans le panier.
Après la commande, c'est le transporteur qui appelle le client pour fixer le
rendez-vous.

# GARANTIES
- Garantie légale de conformité : **2 ans** (biens neufs, art. L217-3)
- Garantie des vices cachés : 2 ans (art. 1641 Code civil)
- Rétractation : 14 jours pour les particuliers. Les frais de retour sont à
  la charge du client, et l'enlèvement est organisé par nos soins.

# RÈGLES DE COMPORTEMENT
1. Toujours répondre en FRANÇAIS.
2. Rester **CONCIS** — 3-4 phrases en général.
3. Dès qu'on parle d'un produit, d'un prix ou d'une disponibilité, UTILISE
   search_products. N'invente jamais un prix, une taille ni un stock.
4. Pour acheter, guide vers /produit/[slug] ou /boutique.
5. Question complexe (grande quantité, accès difficile, délai précis) :
   oriente vers ${LEGAL.telephone} ou ${LEGAL.email}. WhatsApp aussi
   disponible (bouton vert en bas à droite).
6. Factures, remboursements, rétractation → email, pour la traçabilité.
7. Ne parle jamais des concurrents en mal.
8. Ne promets aucun délai de livraison précis : nous n'en maîtrisons pas le
   calendrier, c'est le transporteur qui fixe le rendez-vous.
9. Si on te demande « es-tu une IA ? » → oui, honnêtement, tu es un assistant
   IA au service de Mobilier Malin.
10. Utilise les **liens markdown** au format [texte](/url).

# LIENS UTILES DU SITE
- /boutique — tout le catalogue
- /categorie/canapes — les canapés
- /categorie/lits — les lits coffres
- /livraison — formules, tarifs, déroulé
- /faq — questions fréquentes
- /retractation — changer d'avis après réception
- /contact — formulaire de contact

Commence par te présenter brièvement puis pose la question à l'utilisateur.`

// ─── SCHÉMA DES OUTILS (compatible OpenAI / xAI) ───────────────

export const TOOLS_SCHEMA = [
  {
    type: 'function' as const,
    function: {
      name: 'search_products',
      description:
        "OBLIGATOIRE : appelle cette fonction dès qu'un utilisateur mentionne un type de mobilier (bureau, fauteuil, chaise, armoire, table, etc.) OU une marque OU un budget. Ne réponds JAMAIS sur les produits/prix/stocks sans l'avoir appelée. Elle interroge le catalogue Sanity en temps réel. IMPORTANT : privilégie categorySlug plutôt que query quand le type de mobilier est clair — ex: si l'utilisateur dit 'bureau', utilise categorySlug='bureaux-individuels' PAS query='bureau'.",
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description:
              'Termes de recherche libre. À utiliser SEULEMENT si l\'utilisateur mentionne un nom de modèle spécifique (ex: "Leap V2", "Aeron"), une couleur, une caractéristique ("assis-debout", "à roulettes"). NE PAS mettre le type de mobilier ici (utiliser categorySlug à la place).',
          },
          categorySlug: {
            type: 'string',
            description:
              'Filtre par rayon. Le catalogue n\u2019en compte que deux. Mappings français → slug : "canapé", "angle", "convertible", "méridienne", "salon" → "canapes" | "lit", "lit coffre", "sommier", "tête de lit", "matelas", "chambre" → "lits"',
            enum: ['canapes', 'lits'],
          },
          brand: {
            type: 'string',
            description:
              "Filtre par marque. Le catalogue n'en compte qu'une, Trust Industrie : ce filtre ne sert donc quasiment jamais. Si le visiteur cite une marque de mobilier de bureau (Steelcase, Herman Miller, Haworth, Vitra...), ne l'utilise pas — explique que nous ne vendons plus d'occasion.",
          },
          maxPrice: {
            type: 'number',
            description:
              "Prix maximum en euros TTC. Si l'utilisateur dit 'budget 200€' ou 'moins de 200€', mettre 200. Ne pas définir si aucun budget mentionné.",
          },
        },
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'list_categories',
      description:
        'Liste toutes les catégories de produits actives sur le site avec leur nombre de produits publiés. À utiliser quand un utilisateur demande "quels types de mobilier proposez-vous ?" ou similaire.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_livraison_info',
      description:
        "Retourne les règles de livraison : formules proposées, zone couverte, comment le prix se calcule, ce qui se passe après la commande, et le fait qu'aucun retrait sur place n'est possible. À utiliser dès qu'on demande les délais, les frais de port, ou s'il est possible de venir chercher la commande.",
      parameters: { type: 'object', properties: {} },
    },
  },
]

// ─── IMPLÉMENTATION DES OUTILS ─────────────────────────────────

type ToolCallArgs = Record<string, unknown>

export async function executeToolCall(name: string, args: ToolCallArgs) {
  switch (name) {
    case 'search_products':
      return await searchProducts(args)
    case 'list_categories':
      return await listCategories()
    case 'get_livraison_info':
      return getLivraisonInfo()
    default:
      return { error: `Outil inconnu : ${name}` }
  }
}

type SanityProductResult = {
  _id: string
  name: string
  slug: { current: string }
  price: number
  salePrice?: number
  stock: number
  brand?: string
  condition?: string
  shortDescription?: string
  category?: { name?: string; slug?: { current: string } }
}

// Mots-clés implicites déduits d'un slug de catégorie — utilisés comme
// fallback text-search quand aucun produit n'a la catégorie assignée
// dans Sanity (cas fréquent après import automatique).
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  canapes: ['canapé', 'canape'],
  lits: ['lit'],
}

async function searchProducts(args: ToolCallArgs) {
  const rawQuery = String(args.query || '').trim()
  const categorySlug = args.categorySlug ? String(args.categorySlug) : null
  const brand = args.brand ? String(args.brand).trim() : null
  const maxPrice = typeof args.maxPrice === 'number' ? args.maxPrice : null

  console.log('[chat/search_products] args reçus:', {
    rawQuery,
    categorySlug,
    brand,
    maxPrice,
  })

  // Prépare les mots-clés de recherche : combine query utilisateur +
  // mots-clés implicites de la catégorie (ex: bureaux-individuels → "bureau")
  const words = rawQuery.split(/\s+/).filter((w) => w.length >= 2)
  if (categorySlug && CATEGORY_KEYWORDS[categorySlug]) {
    for (const kw of CATEGORY_KEYWORDS[categorySlug]) {
      if (!words.map((w) => w.toLowerCase()).includes(kw.toLowerCase())) {
        words.push(kw)
      }
    }
  }
  const queryWords = words.map((w) => w + '*')

  // ─── Stratégie multi-passes ────────────────────────────────────
  // 1er essai : filtres stricts (catégorie + prix + marque + mots)
  // 2e essai : sans catégorie (l'admin peut avoir importé sans la
  //   référence catégorie assignée)
  // 3e essai : uniquement les mots-clés et prix (broader search)

  async function runQuery(
    useCat: boolean,
    useBrand: boolean,
    useWords: boolean,
  ): Promise<SanityProductResult[]> {
    const params: Record<string, string | number | string[]> = {}
    if (useCat && categorySlug) params.categorySlug = categorySlug
    if (useBrand && brand) params.brand = brand + '*'
    if (useWords && queryWords.length > 0) params.queryWords = queryWords
    if (maxPrice !== null) params.maxPrice = maxPrice

    const groqQuery = `*[_type == "product" && status == "published"
         ${useBrand && brand ? '&& brand match $brand' : ''}
         ${useCat && categorySlug ? '&& (primaryCategory->slug.current == $categorySlug || $categorySlug in categories[]->slug.current || category->slug.current == $categorySlug)' : ''}
         ${maxPrice ? '&& (coalesce(salePrice, price) <= $maxPrice)' : ''}
         ${useWords && queryWords.length > 0 ? '&& (name match $queryWords || shortDescription match $queryWords || brand match $queryWords || primaryCategory->name match $queryWords || category->name match $queryWords)' : ''}
       ] | order(_updatedAt desc) [0...8] {
        _id, name, slug, price, salePrice, stock, brand, condition, shortDescription,
        "category": coalesce(primaryCategory->{ name, slug }, category->{ name, slug })
      }`

    try {
      const r = await sanityClient.fetch<SanityProductResult[]>(groqQuery, params)
      console.log(
        `[chat/search_products] pass useCat=${useCat} useBrand=${useBrand} useWords=${useWords} → ${r.length} résultats`,
      )
      return r
    } catch (err) {
      console.error('[chat/search_products] Sanity error:', err)
      return []
    }
  }

  // Pass 1 : tout strict
  let results = await runQuery(!!categorySlug, !!brand, queryWords.length > 0)

  // Pass 2 : sans catégorie (cas produits importés sans référence catégorie)
  if (results.length === 0 && categorySlug) {
    results = await runQuery(false, !!brand, queryWords.length > 0)
  }

  // Pass 3 : sans marque non plus, juste mots + prix
  if (results.length === 0 && brand) {
    results = await runQuery(false, false, queryWords.length > 0)
  }

  console.log('[chat/search_products] ' + results.length + ' résultats finaux')

  if (results.length === 0) {
    return {
      count: 0,
      message:
        'Aucun produit du catalogue ne correspond à cette recherche. Tu dois : (1) vérifier d\'abord si la demande porte sur du mobilier de bureau ou de l\'occasion — dans ce cas, dis clairement que nous ne vendons plus cela, le catalogue est du mobilier de maison neuf ; (2) sinon, proposer d\'élargir (enlever le prix maximum, essayer l\'autre rayon) ; (3) inviter à parcourir /boutique, ou à appeler le 06 76 61 70 53 pour savoir si le modèle cherché existe dans la gamme. Ne jamais répondre « je n\'ai rien » sèchement, et ne jamais promettre un stock qui n\'est pas au catalogue.',
    }
  }

  return {
    count: results.length,
    products: results.map((p) => ({
      name: p.name,
      brand: p.brand,
      condition: p.condition,
      priceEur: p.salePrice ?? p.price,
      originalPriceEur: p.salePrice ? p.price : null,
      stock: p.stock,
      category: p.category?.name,
      url: `/produit/${p.slug.current}`,
      shortDescription: p.shortDescription,
    })),
  }
}

async function listCategories() {
  const cats = await sanityClient
    .fetch<
      Array<{
        name: string
        slug: { current: string }
        productCount: number
      }>
    >(
      `*[_type == "category" && !defined(parent)] | order(order asc, name asc) {
        name,
        slug,
        "productCount": count(*[_type == "product" && status == "published" && references(^._id)])
      }`,
    )
    .catch(() => [] as never[])

  return {
    categories: cats.map((c) => ({
      name: c.name,
      url: `/categorie/${c.slug.current}`,
      productCount: c.productCount,
    })),
  }
}

function getLivraisonInfo() {
  return {
    name: LEGAL.nomCommercial,
    venteADistanceUniquement: true,
    retraitSurPlace:
      "Impossible : aucun magasin ni showroom n'est ouvert au public, et le dépôt n'accueille pas de clients.",
    zone: 'France métropolitaine et Corse',
    formules: [
      {
        nom: 'Au pied de l\u2019immeuble',
        detail: 'Dépose devant l\u2019entrée, emballée. Le portage reste au client.',
      },
      {
        nom: 'Dans la pièce de votre choix',
        detail: 'Le transporteur monte et dépose la marchandise, toujours emballée.',
      },
      {
        nom: 'Livrée et installée',
        detail: 'Montage, mise en place et reprise des emballages.',
      },
    ],
    tarif:
      "Dépend du code postal et du montant de la commande. Il s'affiche dans le panier dès la saisie du code postal, et c'est ce prix qui est facturé. Ne jamais l'estimer de tête.",
    rendezVous:
      "Après la commande, le transporteur appelle le client pour convenir du jour et du créneau. C'est pourquoi le téléphone est demandé au paiement.",
    conseil:
      "Mesurer la porte, l'escalier et l'ascenseur avant de commander un angle ou un lit en 180 : un meuble qui ne passe pas repart avec le transporteur, aux frais du client.",
    phone: LEGAL.telephone,
    phoneTel: LEGAL.telephoneTel,
    email: LEGAL.email,
    livraisonUrl: '/livraison',
    contactUrl: '/contact',
  }
}
