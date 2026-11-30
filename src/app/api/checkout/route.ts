import { NextResponse, type NextRequest } from 'next/server'

const STRIPE_API = 'https://api.stripe.com/v1'

type SingleItemPayload = {
  productId?: string
  slug?: string
  name?: string
  price?: number
  quantity?: number
}

type MultiItemPayload = {
  items: Array<{
    id?: string
    slug: string
    name: string
    price: number
    quantity: number
  }>
}

type CheckoutPayload = (SingleItemPayload | MultiItemPayload) & {
  customerName?: string
  customerEmail?: string
  customerPhone?: string
}

/**
 * Crée une session Stripe Checkout.
 * Accepte deux formats de payload :
 *  - Legacy (fiche produit isolée) : { slug, name, price, quantity, ... }
 *  - Panier : { items: [{slug, name, price, quantity}, ...], ... }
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

  // Normalise en un tableau d'items commun
  type LineItem = { slug: string; name: string; price: number; quantity: number }
  let lineItems: LineItem[] = []

  if ('items' in body && Array.isArray(body.items)) {
    // Panier
    lineItems = body.items
      .filter(
        (it): it is LineItem =>
          typeof it.slug === 'string' &&
          typeof it.name === 'string' &&
          typeof it.price === 'number' &&
          it.price > 0 &&
          typeof it.quantity === 'number' &&
          it.quantity > 0,
      )
      .map((it) => ({
        slug: it.slug,
        name: it.name,
        price: it.price,
        quantity: Math.min(50, Math.max(1, Math.floor(it.quantity))),
      }))
  } else {
    // Fiche produit isolée (legacy)
    const legacy = body as SingleItemPayload
    if (
      legacy.slug &&
      legacy.name &&
      typeof legacy.price === 'number' &&
      legacy.price > 0
    ) {
      lineItems = [
        {
          slug: legacy.slug,
          name: legacy.name,
          price: legacy.price,
          quantity: Math.max(1, Math.min(10, legacy.quantity || 1)),
        },
      ]
    }
  }

  if (lineItems.length === 0) {
    return NextResponse.json(
      { error: 'Aucun article valide à facturer' },
      { status: 400 },
    )
  }

  const {
    customerName,
    customerEmail,
    customerPhone,
  } = body as CheckoutPayload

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
    params.append(`line_items[${i}][price_data][unit_amount]`, String(unitAmount))
    params.append(`line_items[${i}][quantity]`, String(it.quantity))
  })

  params.append('billing_address_collection', 'required')

  // Vente en livraison uniquement, et la grille tarifaire ne couvre que
  // la France : on ne collecte que des adresses francaises.
  params.append('shipping_address_collection[allowed_countries][0]', 'FR')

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
