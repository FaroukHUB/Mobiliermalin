import Link from 'next/link'
import { SEUIL_STOCK_REEL } from '@/lib/disponibilite'

/**
 * FAQ produit — questions génériques présentes sur chaque fiche.
 * → Enrichit le contenu (contre "thin content") côté Google
 * → Émet un schema.org/FAQPage pour un rich-snippet potentiel
 * → Maille vers les pages qui engagent : rétractation, livraison, contact
 *
 * Ces réponses sont lues par le client ET par Google : elles ne disent
 * que ce qui est vrai du commerce d'aujourd'hui — du mobilier neuf,
 * vendu à distance et livré, jamais retiré sur place.
 */

type ProductFAQProps = {
  productName: string
  brand?: string
  conditionLabel?: string | null
  stock: number
}

type QA = { q: string; a: string; aHtml?: React.ReactNode }

function buildFAQ({ productName, brand, stock }: ProductFAQProps): QA[] {
  const qa: QA[] = []

  // 1. Neuf
  qa.push({
    q: `Ce modèle est-il neuf ?`,
    a: `Oui. ${productName} est un meuble neuf, jamais utilisé, livré dans son emballage d'origine. Il n'est ni d'exposition, ni reconditionné, ni déstocké. La garantie légale de conformité de deux ans s'applique, ainsi que la garantie contre les vices cachés.`,
    aHtml: (
      <>
        Oui. {productName} est un meuble{' '}
        <strong className="text-ink">neuf, jamais utilisé</strong>, livré dans
        son emballage d&apos;origine. Il n&apos;est ni d&apos;exposition, ni
        reconditionné, ni déstocké. La{' '}
        <Link
          href="/retractation"
          className="text-gold-dark underline underline-offset-2 hover:text-gold"
        >
          garantie légale de conformité
        </Link>{' '}
        de deux ans s&apos;applique, ainsi que la garantie contre les vices
        cachés.
      </>
    ),
  })

  // 2. Livraison : les trois formules, et le prix qui dépend de l'adresse
  qa.push({
    q: `Comment se passe la livraison ?`,
    a: `La vente se fait exclusivement en livraison, partout en France. Trois formules sont proposées selon votre adresse : au pied de l'immeuble, dans la pièce de votre choix, ou livré et installé. Le tarif dépend de votre code postal et du montant de la commande : indiquez votre code postal dans le panier, le prix exact s'affiche avant le paiement. Le transporteur vous appelle ensuite pour convenir du rendez-vous.`,
    aHtml: (
      <>
        La vente se fait <strong className="text-ink">exclusivement en
        livraison</strong>, partout en France. Trois formules selon votre
        adresse : au pied de l&apos;immeuble, dans la pièce de votre choix, ou
        livré et installé. Le tarif dépend de votre code postal et du montant
        de la commande : indiquez votre code postal dans le{' '}
        <Link href="/panier" className="text-gold-dark underline underline-offset-2 hover:text-gold">
          panier
        </Link>
        , le prix exact s&apos;affiche avant le paiement. Le transporteur vous
        appelle ensuite pour convenir du rendez-vous.
      </>
    ),
  })

  // 3. Retour
  qa.push({
    q: `Puis-je changer d'avis après la commande ?`,
    a: `Oui. En tant que particulier, vous disposez de quatorze jours après la réception pour vous rétracter, sans avoir à vous justifier. Le meuble doit être retourné complet et dans son emballage ; les frais de retour sont à votre charge, sauf accord contraire de notre part. Écrivez-nous avant de renvoyer quoi que ce soit : nous organisons l'enlèvement avec le transporteur.`,
    aHtml: (
      <>
        Oui. En tant que particulier, vous disposez de{' '}
        <strong className="text-ink">quatorze jours après la réception</strong>{' '}
        pour vous rétracter, sans avoir à vous justifier. Le meuble doit être
        retourné complet et dans son emballage ; les frais de retour sont à
        votre charge, sauf accord contraire de notre part. Écrivez-nous avant
        de renvoyer quoi que ce soit : nous organisons l&apos;enlèvement avec
        le transporteur. Le détail figure sur la page{' '}
        <Link
          href="/retractation"
          className="text-gold-dark underline underline-offset-2 hover:text-gold"
        >
          droit de rétractation
        </Link>
        .
      </>
    ),
  })

  // 4. Disponibilité. On ne cite un nombre que lorsqu'il en est un :
  // le catalogue est approvisionné à la commande, annoncer « 99
  // exemplaires » serait inventer un inventaire.
  qa.push({
    q: `Ce modèle est-il disponible ?`,
    a:
      stock <= 0
        ? `Cette référence n'est pas commandable en ligne pour le moment. Écrivez-nous avec votre besoin : nous vous indiquons le délai de réapprovisionnement, ou nous vous proposons un modèle équivalent.`
        : stock === 1
          ? `Il ne reste qu'une pièce sur cette référence. Si vous en voulez plusieurs, contactez-nous avant de commander : nous vérifions ce qu'il est possible de faire.`
          : stock <= SEUIL_STOCK_REEL
            ? `Oui, ${stock} pièces sont disponibles sur cette référence. Pour une quantité supérieure, contactez-nous : selon le modèle, un délai et une remise volume peuvent s'appliquer.`
            : `Oui, ce modèle est disponible et peut être commandé en ligne. La livraison est organisée avec le transporteur après la commande, qui vous appelle pour convenir du rendez-vous. Pour une commande en quantité, contactez-nous avant de valider : nous étudions le délai et le tarif.`,
    aHtml: null,
  })

  // 5. Facture
  qa.push({
    q: `Vais-je recevoir une facture ?`,
    a: `Oui. Tous nos prix sont affichés TTC et une facture conforme est émise automatiquement à chaque commande, avec le numéro de TVA intracommunautaire FR39894410729. Elle vous est envoyée par email dès la validation du paiement et porte toutes les mentions légales : SIREN, adresse du siège, taux de TVA appliqué, détail de la livraison.`,
    aHtml: null,
  })

  // 6. Qui vend, qui garantit. La question revient dès qu'un client
  // reconnaît le modèle sur le site du fabricant.
  if (brand) {
    qa.push({
      q: `Qui vend ce modèle et qui assure le service après-vente ?`,
      a: `Ce modèle appartient à la gamme ${brand}, dont Mobilier Malin est distributeur. Votre vendeur est la SARL 2 M, qui exploite Mobilier Malin : c'est elle qui émet la facture, à qui vous payez, et qui répond de la garantie comme du service après-vente. Une seule personne à appeler en cas de problème, quel que soit le sujet.`,
      aHtml: null,
    })
  }

  return qa
}

export function ProductFAQ(props: ProductFAQProps) {
  const items = buildFAQ(props)

  // JSON-LD FAQPage — Google peut afficher un rich-snippet
  // (déroulés directement dans le SERP).
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((qa) => ({
      '@type': 'Question',
      name: qa.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: qa.a,
      },
    })),
  }

  return (
    <section className="container py-14 md:py-20 max-w-3xl" aria-labelledby="product-faq-heading">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="text-center mb-10">
        <p className="eyebrow">Vos questions</p>
        <h2 id="product-faq-heading" className="text-h1 font-serif mt-2">
          Ce qu&apos;il faut savoir avant de commander
        </h2>
        <div className="gold-divider mt-6" />
      </div>

      <div className="space-y-3">
        {items.map((qa, i) => (
          <details
            key={i}
            className="group bg-ivory-light border border-line hover:border-gold/40 transition-colors"
          >
            <summary className="cursor-pointer p-5 md:p-6 flex items-center justify-between gap-4 list-none">
              <span className="font-serif text-base md:text-lg text-ink leading-snug">
                {qa.q}
              </span>
              <span className="text-gold text-2xl transition-transform group-open:rotate-45 leading-none shrink-0">
                +
              </span>
            </summary>
            <div className="px-5 md:px-6 pb-5 md:pb-6 text-sm md:text-base text-ink-soft leading-relaxed">
              {qa.aHtml ?? qa.a}
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
