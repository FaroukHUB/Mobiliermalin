import { NextResponse, type NextRequest } from 'next/server'
import { formulesLivraison } from '@/lib/livraison'
import { getProductsForCheckout, type CheckoutProduct } from '@/lib/sanity'

const STRIPE_API = 'https://api.stripe.com/v1'

type CheckoutPayload = {
  items?: Array<{
    slug?: string
    /** Declinaison choisie, dans l'ordre des options du produit. */
    variantValues?: string[]
    quantity?: number
  }>
  customerName?: string
  customerEmail?: string
  customerPhone?: string
  /** Code postal saisi au panier, qui a servi a calculer les frais. */
  codePostal?: string
  /** Formule retenue : « Pied Immeuble », « Installation »... */
  formuleLivraison?: string
}

/**
 * Cree une session Stripe Checkout a partir du panier.
 *
 * Le navigateur annonce ce que le client veut : des produits, des
 * declinaisons, des quantites, un code postal. Il n'annonce aucun prix.
 * Les prix, les noms et les frais de port sont relus ici, dans Sanity et
 * dans la grille Trust. Un panier bricole ne peut donc pas s'acheter un
 * canape a un euro.
 *
 * La vente se fait uniquement en livraison : Stripe collecte l'adresse,
 * et les frais de transport sont ajoutes selon la grille Trust.
 */
export async function POST(req: NextRequest) {
  const stripeKey = process.env.STRIPE_SECRET_KEY
  if (!stripeKey) {
    return NextResponse.json(
      {
        error:
          "Le paiement en ligne n'est pas encore configuré. Contactez-nous pour finaliser votre commande.",
      },
      { status: 503 },
    )
  }

  let body: CheckoutPayload
  try {
    body = (await req.json()) as CheckoutPayload
  } catch {
    return NextResponse.json({ error: 'JSON invalide' }, { status: 400 })
  }

  // Ce que le navigateur demande : des produits, des declinaisons et des
  // quantites. Rien d'autre n'est retenu de sa parole.
  const demandes = (Array.isArray(body.items) ? body.items : [])
    .map((it) => ({
      slug: String(it?.slug || '').trim(),
      variantValues: Array.isArray(it?.variantValues)
        ? it.variantValues.map((v) => String(v))
        : [],
      quantity: Math.min(50, Math.max(1, Math.floor(Number(it?.quantity) || 1))),
    }))
    .filter((it) => it.slug.length > 0)

  if (demandes.length === 0) {
    return NextResponse.json(
      { error: 'Aucun article valide à facturer' },
      { status: 400 },
    )
  }

  // Relecture du catalogue. En cas de panne, on refuse le paiement :
  // encaisser un montant qu'on n'a pas pu verifier serait pire.
  let catalogue: CheckoutProduct[]
  try {
    catalogue = await getProductsForCheckout([
      ...new Set(demandes.map((d) => d.slug)),
    ])
  } catch (err) {
    console.error('[checkout] catalogue illisible', err)
    return NextResponse.json(
      {
        error:
          'Le catalogue est momentanément indisponible. Réessayez dans un instant.',
      },
      { status: 503 },
    )
  }

  type LineItem = {
    slug: string
    name: string
    price: number
    quantity: number
    sku?: string
  }
  const lineItems: LineItem[] = []

  for (const demande of demandes) {
    const produit = catalogue.find((p) => p.slug === demande.slug)
    if (!produit || produit.status !== 'published') {
      return NextResponse.json(
        {
          error:
            "Un article de votre panier n'est plus disponible à la vente. Retirez-le pour continuer.",
        },
        { status: 409 },
      )
    }

    const options = produit.options?.filter((o) => o.values?.length) ?? []
    const variantes = produit.variants ?? []
    let nom = produit.name
    let prix: number
    let sku: string | undefined

    if (options.length > 0 && variantes.length > 0) {
      const choix = demande.variantValues
      const variante =
        choix.length === options.length
          ? variantes.find(
              (v) =>
                (v.values?.length ?? 0) === choix.length &&
                (v.values ?? []).every((val, i) => val === choix[i]),
            )
          : undefined
      if (!variante) {
        return NextResponse.json(
          {
            error: `La version choisie de « ${produit.name} » n'est plus proposée. Rouvrez la fiche produit pour refaire votre choix.`,
          },
          { status: 409 },
        )
      }
      prix = variante.price
      sku = variante.sku
      nom = `${produit.name} — ${choix.join(' · ')}`
    } else {
      prix =
        produit.salePrice && produit.salePrice < produit.price
          ? produit.salePrice
          : produit.price
    }

    if (!Number.isFinite(prix) || prix <= 0) {
      return NextResponse.json(
        {
          error: `« ${produit.name} » ne peut pas être commandé en ligne. Contactez-nous pour cet article.`,
        },
        { status: 409 },
      )
    }
    if (produit.stock <= 0) {
      return NextResponse.json(
        {
          error: `« ${produit.name} » est épuisé. Retirez-le du panier ou contactez-nous.`,
        },
        { status: 409 },
      )
    }

    lineItems.push({
      slug: produit.slug,
      // Stripe refuse les noms trop longs : les lits coffres ont des
      // intitules a rallonge, auxquels s'ajoute la declinaison.
      name: nom.slice(0, 250),
      price: prix,
      quantity: Math.min(demande.quantity, produit.stock),
      sku,
    })
  }

  const {
    customerName,
    customerEmail,
    customerPhone,
    codePostal,
    formuleLivraison,
  } = body as CheckoutPayload

  // Frais de livraison : recalcules ici a partir du code postal et du
  // montant reel des articles. Le navigateur annonce la formule choisie,
  // jamais son prix : un panier bricole ne doit pas pouvoir se faire
  // livrer a un euro.
  const totalArticlesTtc = lineItems.reduce((s, it) => s + it.price * it.quantity, 0)
  const livraison = formulesLivraison(codePostal || '', totalArticlesTtc)
  if (!livraison.livrable) {
    return NextResponse.json(
      {
        error:
          livraison.raison === 'code-postal-invalide'
            ? 'Code postal de livraison manquant ou invalide.'
            : "Nous ne livrons pas encore à cette adresse.",
      },
      { status: 400 },
    )
  }
  const formule =
    livraison.options.find((o) => o.formule === formuleLivraison) || livraison.options[0]

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || `https://${req.headers.get('host')}`

  const params = new URLSearchParams()
  params.append('mode', 'payment')
  params.append('success_url', `${siteUrl}/commande/succes?session_id={CHECKOUT_SESSION_ID}`)
  // Cancel URL : retour au panier s'il y a plusieurs items, sinon fiche produit
  const cancelUrl =
    lineItems.length > 1
      ? `${siteUrl}/panier`
      : `${siteUrl}/produit/${lineItems[0].slug}`
  params.append('cancel_url', cancelUrl)

  // Line items — un bloc par produit distinct
  lineItems.forEach((it, i) => {
    const unitAmount = Math.round(it.price * 100)
    params.append(`line_items[${i}][price_data][currency]`, 'eur')
    params.append(`line_items[${i}][price_data][product_data][name]`, it.name)
    params.append(
      `line_items[${i}][price_data][product_data][metadata][slug]`,
      it.slug,
    )
    if (it.sku) {
      params.append(
        `line_items[${i}][price_data][product_data][metadata][sku]`,
        it.sku,
      )
    }
    params.append(`line_items[${i}][price_data][unit_amount]`, String(unitAmount))
    params.append(`line_items[${i}][quantity]`, String(it.quantity))
  })

  params.append('billing_address_collection', 'required')

  // Vente en livraison uniquement, et la grille tarifaire ne couvre que
  // la France : on ne collecte que des adresses francaises.
  params.append('shipping_address_collection[allowed_countries][0]', 'FR')

  // Frais de transport presentes comme une option d'expedition Stripe :
  // ils s'ajoutent au total et apparaissent sur la facture, au lieu de
  // se cacher dans une ligne d'article.
  params.append('shipping_options[0][shipping_rate_data][type]', 'fixed_amount')
  params.append(
    'shipping_options[0][shipping_rate_data][fixed_amount][amount]',
    String(Math.round(formule.prixTtc * 100)),
  )
  params.append('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'eur')
  params.append('shipping_options[0][shipping_rate_data][display_name]', formule.titre)
  if (formule.transporteur) {
    params.append('metadata[transporteur]', formule.transporteur)
  }
  params.append('metadata[livraison_formule]', formule.formule)
  params.append('metadata[livraison_prix_ttc]', formule.prixTtc.toFixed(2))
  params.append('metadata[livraison_code_postal]', String(codePostal || ''))
  params.append('metadata[livraison_departement]', livraison.departement)

  params.append('locale', 'fr')
  params.append('automatic_tax[enabled]', 'false')

  // Facture automatique — Stripe génère un PDF officiel et l'envoie
  // au client par mail juste après paiement. Les infos entreprise
  // (nom, SIRET, TVA, adresse) sont tirées des Business Settings du
  // compte Stripe. À configurer une seule fois dans Stripe Dashboard →
  // Settings → Business → Details, et → Settings → Tax → Automatic tax.
  params.append('invoice_creation[enabled]', 'true')
  params.append(
    'invoice_creation[invoice_data][description]',
    'Livraison à domicile Mobilier Malin',
  )
  // Footer légal facture Stripe
  params.append(
    'invoice_creation[invoice_data][footer]',
    'Retour sous 14 jours pour les particuliers (loi Hamon). Mobilier Malin — SARL 2 M.',
  )
  // Metadata dupliquée sur la facture (cart_summary récupérable côté admin)
  params.append(
    'invoice_creation[invoice_data][metadata][cart_summary]',
    lineItems.map((it) => `${it.quantity}× ${it.name}`).join(' | ').slice(0, 500),
  )

  // Le transporteur appelle le client pour convenir du rendez-vous.
  params.append('phone_number_collection[enabled]', 'true')

  if (customerEmail && customerEmail.includes('@')) {
    params.append('customer_email', customerEmail)
  }

  // Metadata globales
  const firstSlug = lineItems[0].slug
  const firstName = lineItems[0].name
  const totalItems = lineItems.reduce((sum, it) => sum + it.quantity, 0)
  params.append('metadata[product_slug]', firstSlug)
  params.append('metadata[product_name]', firstName)
  params.append('metadata[fulfillment_mode]', 'delivery')
  params.append('metadata[distinct_products]', String(lineItems.length))
  params.append('metadata[total_items]', String(totalItems))

  // Résumé lisible des articles pour l'admin (limité à 500 chars pour Stripe metadata)
  const summary = lineItems
    .map((it) => `${it.quantity}× ${it.name}`)
    .join(' | ')
    .slice(0, 500)
  params.append('metadata[cart_summary]', summary)

  if (customerName) params.append('metadata[customer_name]', customerName)
  if (customerPhone) params.append('metadata[customer_phone]', customerPhone)

  try {
    const res = await fetch(`${STRIPE_API}/checkout/sessions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    })

    if (!res.ok) {
      const errText = await res.text()
      console.error('[stripe] checkout session error', res.status, errText)
      return NextResponse.json(
        { error: 'Erreur Stripe lors de la création du paiement' },
        { status: 502 },
      )
    }

    const session = (await res.json()) as { url?: string; id?: string }
    if (!session.url) {
      return NextResponse.json(
        { error: 'Session Stripe créée sans URL' },
        { status: 502 },
      )
    }
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('[stripe] fetch failed', err)
    return NextResponse.json(
      { error: 'Connexion au service de paiement impossible' },
      { status: 502 },
    )
  }
}
