import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, Phone, Mail, AlertCircle } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Commande confirmée',
  description: 'Votre paiement a été reçu. Merci pour votre commande.',
  robots: { index: false, follow: false },
}

const STRIPE_API = 'https://api.stripe.com/v1'

type StripeSession = {
  id?: string
  payment_status?: 'paid' | 'unpaid' | 'no_payment_required'
  amount_total?: number
  customer_email?: string
  customer_details?: { email?: string; name?: string; phone?: string }
  metadata?: {
    fulfillment_mode?: 'delivery'
    product_slug?: string
    customer_name?: string
    customer_phone?: string
    /** Posées par /api/checkout à partir de la grille du transporteur. */
    livraison_formule?: string
    livraison_prix_ttc?: string
    livraison_code_postal?: string
    transporteur?: string
  }
}

async function fetchSession(sessionId: string): Promise<StripeSession | null> {
  const stripeKey = process.env.STRIPE_SECRET_KEY
  if (!stripeKey) return null
  try {
    const res = await fetch(`${STRIPE_API}/checkout/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return (await res.json()) as StripeSession
  } catch {
    return null
  }
}

function formatPrice(cents?: number): string {
  if (typeof cents !== 'number') return ''
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100)
}

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>
}) {
  const { session_id } = await searchParams
  const session = session_id ? await fetchSession(session_id) : null

  // 🔒 Vérification côté serveur du statut du paiement.
  // On n'affiche PAS de confirmation si Stripe ne confirme pas "paid".
  const isPaid = session?.payment_status === 'paid'
  // Le libellé lisible de la formule retenue, posé par /api/checkout.
  const LIBELLES_LIVRAISON: Record<string, string> = {
    'Pied Immeuble': 'livraison au pied de l\u2019immeuble',
    'Piece Au Choix': 'livraison dans la pièce de votre choix',
    Installation: 'livraison et installation',
  }
  const formuleBrute = session?.metadata?.livraison_formule
  const formuleLivraison = formuleBrute
    ? LIBELLES_LIVRAISON[formuleBrute] ?? formuleBrute
    : null
  const customerName = session?.customer_details?.name || session?.metadata?.customer_name
  const customerEmail = session?.customer_details?.email || session?.customer_email
  const customerPhone = session?.customer_details?.phone || session?.metadata?.customer_phone
  const amount = formatPrice(session?.amount_total)

  // Si pas de session_id ou paiement non confirmé → page d'erreur
  if (!session || !isPaid) {
    return (
      <section className="container py-24 max-w-2xl text-center">
        <AlertCircle className="h-14 w-14 text-promo mx-auto" strokeWidth={1.25} />
        <h1 className="font-serif text-display mt-8">Paiement non confirmé</h1>
        <div className="gold-divider mt-6" />
        <p className="mt-6 text-ink-soft leading-relaxed">
          Nous n&apos;avons pas pu vérifier votre paiement. Si vous venez
          de finaliser votre commande, patientez quelques secondes et
          rechargez la page. Sinon, contactez-nous : nous vérifions
          immédiatement le statut de votre commande.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <a href="tel:+33676617053" className="btn-gold inline-flex items-center gap-2">
            <Phone className="h-4 w-4" strokeWidth={1.5} /> Nous appeler
          </a>
          <Link href="/" className="btn-outline">
            Retour à l&apos;accueil
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="container py-16 md:py-24 max-w-3xl">
      {/* Confirmation */}
      <div className="text-center">
        <CheckCircle2 className="h-16 w-16 text-gold mx-auto" strokeWidth={1.25} />
        <h1 className="font-serif text-display mt-8">Commande confirmée</h1>
        <div className="gold-divider mt-6" />
        <p className="mt-6 text-ink-soft leading-relaxed">
          {customerName ? `Merci ${customerName}, ` : 'Merci pour votre confiance — '}
          votre paiement {amount ? <>de <strong className="text-ink">{amount}</strong></> : null} a bien été reçu.
        </p>
        {customerEmail && (
          <p className="mt-3 text-sm text-ink-mute">
            Votre facture (PDF) va être envoyée à <strong className="text-ink">{customerEmail}</strong> dans quelques minutes par notre partenaire de paiement.
          </p>
        )}
      </div>

      {/* Ce qui va se passer, dans l'ordre */}
      {session && (
        <div className="mt-12 bg-ivory-light border border-line p-6 md:p-8">
          <p className="eyebrow">Prochaine étape</p>
          <h2 className="font-serif text-2xl text-ink mt-2">
            Le transporteur vous appelle
          </h2>
          <p className="text-ink-soft mt-4 leading-relaxed">
            Nous transmettons votre commande, puis le transporteur vous
            contacte au numéro indiqué pour convenir du jour et du créneau de
            livraison{formuleLivraison ? <> — formule retenue&nbsp;: <strong className="text-ink">{formuleLivraison}</strong></> : null}.
          </p>
          <p className="text-ink-soft mt-3 leading-relaxed">
            Le jour de la livraison, vérifiez la marchandise devant le livreur
            et notez vos réserves sur le bon de livraison si quelque chose ne
            va pas&nbsp;: c&apos;est ce document qui nous permet d&apos;agir.
            Prévenez-nous le jour même.
          </p>
        </div>
      )}

      {/* Contact toujours visible */}
      <div className="mt-10 bg-ivory border border-line p-6 md:p-8">
        <p className="eyebrow">Une question ?</p>
        <h3 className="font-serif text-xl text-ink mt-2">Notre équipe est à votre écoute</h3>
        <div className="mt-5 grid sm:grid-cols-2 gap-3">
          <a
            href="tel:+33676617053"
            className="flex items-center gap-3 border border-line bg-ivory-light px-4 py-3 hover:border-gold transition"
          >
            <Phone className="h-4 w-4 text-gold shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-xs text-ink-mute">Téléphone</p>
              <p className="text-ink font-medium">06 76 61 70 53</p>
            </div>
          </a>
          <a
            href="mailto:mobiliermalin@gmail.com"
            className="flex items-center gap-3 border border-line bg-ivory-light px-4 py-3 hover:border-gold transition"
          >
            <Mail className="h-4 w-4 text-gold shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-xs text-ink-mute">Email</p>
              <p className="text-ink font-medium break-all">mobiliermalin@gmail.com</p>
            </div>
          </a>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <Link href="/boutique" className="btn-primary">
          Voir d&apos;autres produits
        </Link>
        <Link href="/" className="btn-outline">
          Retour à l&apos;accueil
        </Link>
      </div>
    </section>
  )
}
