import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Phone, Mail } from 'lucide-react'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Questions fréquentes',
  description:
    'Réponses aux questions les plus posées : mobilier neuf, formules et tarifs de livraison, garantie deux ans, paiement, facture, rétractation.',
  alternates: { canonical: '/faq' },
}

const FAQS = [
  {
    category: 'Le mobilier',
    items: [
      {
        q: 'Vos meubles sont-ils neufs ?',
        a: "Oui, tous. Canapés et lits coffres sont neufs, jamais utilisés, livrés dans leur emballage d\u2019origine. Mobilier Malin a longtemps vendu du mobilier de bureau d\u2019occasion : cette activité est arrêtée, le catalogue est désormais entièrement neuf.",
      },
      {
        q: 'Qui fabrique les modèles que vous vendez ?',
        a: "Ils viennent de la gamme Trust Industrie, dont nous sommes distributeur. Votre vendeur reste la SARL 2 M, qui exploite Mobilier Malin : c\u2019est elle qui encaisse, qui facture et qui répond de la garantie.",
      },
      {
        q: 'Comment choisir sans voir le meuble ?',
        a: "Chaque fiche donne les dimensions, les matières et plusieurs photos, et le prix de chaque version s\u2019affiche dès que vous la sélectionnez. En cas de doute sur une taille ou une teinte, appelez-nous avant de commander : c\u2019est plus simple que de renvoyer un canapé. Et si le meuble ne vous convient pas, vous avez quatorze jours pour changer d\u2019avis.",
      },
    ],
  },
  {
    category: 'Commande & paiement',
    items: [
      {
        q: 'Quels moyens de paiement acceptez-vous ?',
        a: "Carte bancaire (Visa, Mastercard, American Express) via Stripe, en paiement sécurisé. Pour une commande professionnelle importante, le virement est possible : demandez-nous les coordonnées bancaires avant de valider.",
      },
      {
        q: 'Puis-je payer en plusieurs fois ?',
        a: "Selon les conditions de Stripe au moment de la commande, le paiement en trois ou quatre fois peut être proposé à l\u2019écran de paiement. Nous n\u2019avons pas la main dessus : c\u2019est Stripe qui décide de l\u2019éligibilité.",
      },
      {
        q: 'Recevrai-je une facture ?',
        a: "Oui, pour chaque commande, envoyée par email dès le paiement validé. Elle porte la TVA, le détail des articles et le montant de la livraison. Pour une entreprise, indiquez votre numéro de TVA intracommunautaire par email après la commande, nous le reportons sur la facture.",
      },
    ],
  },
  {
    category: 'Livraison',
    items: [
      {
        q: 'Peut-on venir retirer sa commande ?',
        a: "Non. Nous vendons uniquement à distance : il n\u2019y a ni magasin ni showroom à visiter, et le dépôt n\u2019accueille pas de clients. Tout est livré.",
      },
      {
        q: 'Où livrez-vous ?',
        a: "Partout en France métropolitaine et en Corse. Quelques communes isolées échappent à la grille du transporteur : le panier vous le dit immédiatement, et un appel suffit pour chercher une solution.",
      },
      {
        q: 'Combien coûte la livraison ?',
        a: "Cela dépend de votre code postal, du montant de la commande et de la formule retenue : au pied de l\u2019immeuble, dans la pièce de votre choix, ou montée et installée. Indiquez votre code postal dans le panier et le prix exact s\u2019affiche avant le paiement, sans surprise après.",
        link: { href: '/livraison', label: 'Tout savoir sur la livraison' },
      },
      {
        q: 'Quand serai-je livré ?',
        a: "Après le paiement, nous transmettons la commande, puis le transporteur vous appelle pour convenir du jour et du créneau. C\u2019est pour cela que votre numéro de téléphone est demandé au moment de payer.",
      },
    ],
  },
  {
    category: 'Garanties & service après-vente',
    items: [
      {
        q: 'Quelle garantie sur un meuble neuf ?',
        a: "La garantie légale de conformité de deux ans s\u2019applique, ainsi que la garantie contre les vices cachés. En cas de problème, vous nous appelez, nous : pas de SAV externalisé, pas de renvoi vers le fabricant.",
      },
      {
        q: 'Que se passe-t-il si le meuble arrive abîmé ?',
        a: "Vérifiez la marchandise devant le livreur et notez précisément les réserves sur le bon de livraison — c\u2019est ce document qui engage le transporteur. Prévenez-nous le jour même avec des photos : selon le cas, nous faisons remplacer, réparer ou rembourser.",
      },
      {
        q: 'Puis-je renvoyer un produit s\u2019il ne me convient pas ?',
        a: "Oui, dans les quatorze jours suivant la réception, sans avoir à vous justifier. Le meuble doit repartir complet et emballé, et les frais de retour sont à votre charge sauf accord contraire. Prévenez-nous avant de renvoyer quoi que ce soit : nous organisons l\u2019enlèvement.",
        link: { href: '/retractation', label: 'Exercer mon droit de rétractation' },
      },
    ],
  },
  {
    category: 'Commandes professionnelles',
    items: [
      {
        q: 'Puis-je commander plusieurs exemplaires du même modèle ?',
        a: "Oui, mais appelez-nous avant de valider : au-delà de quelques pièces, le délai et le tarif de transport se négocient, et nous préférons vous l\u2019annoncer avant que vous ne payiez.",
      },
      {
        q: 'Faites-vous des devis ?',
        a: "Oui. Remplissez votre panier puis demandez un devis livraison, ou écrivez-nous directement avec les modèles et les quantités. Vous recevez un devis chiffré, valable et payable en ligne si vous l\u2019acceptez.",
        link: { href: '/contact', label: 'Nous écrire' },
      },
    ],
  },
]

// JSON-LD pour permettre à Google d'afficher les questions en rich snippets
function buildFaqJsonLd() {
  const allItems = FAQS.flatMap((c) => c.items)
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: allItems.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }
}

export default function FAQPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd()) }}
      />

      <section className="bg-ivory-dark border-b border-line">
        <div className="container py-16 md:py-20 max-w-4xl">
          <p className="eyebrow">Questions fréquentes</p>
          <h1 className="text-display mt-4 font-serif">
            Tout ce qu&apos;on nous demande le plus souvent
          </h1>
          <div className="gold-divider mx-0 mt-6" />
          <p className="mt-6 text-lg text-ink-soft leading-relaxed">
            Vous trouverez ici les réponses regroupées par thème. Si votre
            question n&apos;y figure pas, contactez-nous directement —
            réponse sous 24 h ouvrées.
          </p>
        </div>
      </section>

      <article className="container py-16 md:py-20 max-w-3xl space-y-16">
        {FAQS.map((cat) => (
          <section key={cat.category}>
            <p className="eyebrow text-gold-dark">{cat.category}</p>
            <div className="gold-divider mx-0 mt-3" />
            <dl className="mt-8 space-y-8">
              {cat.items.map((item) => (
                <div key={item.q}>
                  <dt className="font-serif text-lg md:text-xl text-ink leading-snug">
                    {item.q}
                  </dt>
                  <dd className="mt-3 text-ink-soft leading-relaxed">
                    {item.a}
                    {item.link && (
                      <div className="mt-3">
                        <Link
                          href={item.link.href}
                          className="text-sm text-gold-dark hover:text-gold inline-flex items-center gap-1.5"
                        >
                          {item.link.label}
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Link>
                      </div>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </article>

      <section className="bg-ivory-dark border-t border-line">
        <div className="container py-12 md:py-16 max-w-3xl text-center">
          <p className="eyebrow text-gold-dark">Une autre question ?</p>
          <h2 className="font-serif text-2xl md:text-3xl text-ink mt-3">
            Contactez-nous, nous répondons sous 24 h ouvrées
          </h2>
          <div className="h-px w-12 bg-gold mx-auto mt-6" />
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/contact" className="btn-primary inline-flex items-center gap-2">
              Formulaire de contact
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
            <a href={`tel:${LEGAL.telephoneTel}`} className="btn-outline inline-flex items-center gap-2">
              <Phone className="h-4 w-4" /> {LEGAL.telephone}
            </a>
          </div>
          <p className="mt-6 text-sm text-ink-mute">
            <a href={`mailto:${LEGAL.email}`} className="hover:text-gold-dark inline-flex items-center gap-2">
              <Mail className="h-4 w-4" /> {LEGAL.email}
            </a>
          </p>
        </div>
      </section>
    </>
  )
}
