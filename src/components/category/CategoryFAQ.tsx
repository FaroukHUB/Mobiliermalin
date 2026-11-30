import Link from 'next/link'

/**
 * FAQ catégorie — questions génériques présentes sur chaque page catégorie.
 * → Enrichit le contenu (contre "thin content") côté Google
 * → Émet un schema.org/FAQPage
 * → Renforce le maillage sortant vers les pages piliers
 *
 * Les questions/réponses sont adaptées au nom de la catégorie (mobilier
 * de bureau, fauteuil, bureau, rangement, etc.).
 */

type CategoryFAQProps = {
  categoryName: string
  fromPriceLabel?: string
  productCount: number
}

type QA = { q: string; a: string; aHtml?: React.ReactNode }

function buildFAQ({ categoryName, fromPriceLabel, productCount }: CategoryFAQProps): QA[] {
  const lower = categoryName.toLowerCase()
  const qa: QA[] = []

  qa.push({
    q: `Vos ${lower} sont-${elles(categoryName)} neuf${sPluriel(categoryName)} ?`,
    a: `Oui. Tout le catalogue est neuf, jamais utilisé, livré dans son emballage d'origine, avec la garantie légale de conformité de deux ans. Mobilier Malin a vendu du mobilier de bureau d'occasion jusqu'en 2026 : cette activité est arrêtée.`,
    aHtml: null,
  })

  qa.push({
    q: `Comment se passe la livraison ?`,
    a: `Nous livrons partout en France métropolitaine et en Corse, avec trois formules selon la commune : dépose au pied de l'immeuble, dépose dans la pièce de votre choix, ou montage et installation avec reprise des emballages. Le tarif dépend de votre code postal et du montant de la commande ; il s'affiche dans le panier avant le paiement.`,
    aHtml: (
      <>
        Nous livrons partout en France métropolitaine et en Corse, avec{' '}
        <strong className="text-ink">trois formules</strong> selon la commune :
        dépose au pied de l&apos;immeuble, dépose dans la pièce de votre choix,
        ou montage et installation avec reprise des emballages. Le tarif dépend
        de votre code postal et du montant de la commande ; il s&apos;affiche
        dans le panier avant le paiement.{' '}
        <Link
          href="/livraison"
          className="text-gold-dark underline underline-offset-2 hover:text-gold"
        >
          Voir le détail des formules
        </Link>
        .
      </>
    ),
  })

  qa.push({
    q: `Puis-je voir ${lePluriel(categoryName)} ${lower} avant d'acheter ?`,
    a: `Non : la vente se fait uniquement en ligne, il n'y a ni magasin ni showroom à visiter. En contrepartie, vous disposez de quatorze jours après la réception pour changer d'avis, et nous répondons au téléphone avant la commande si vous hésitez sur une dimension, une matière ou un coloris.`,
    aHtml: null,
  })

  qa.push({
    q: `Combien ${de(lower)}${lower} proposez-vous ?`,
    a:
      productCount > 0
        ? `${productCount} ${productCount > 1 ? 'modèles sont présentés' : 'modèle est présenté'} dans ce rayon, chacun décliné en plusieurs versions (taille, coloris, matelas ou sens de l'angle selon les modèles), avec un prix propre à chaque version. Pour une commande en quantité, appelez-nous avant de valider : le délai et le transport se discutent.`
        : `Ce rayon est en cours de mise en ligne. Dites-nous ce que vous cherchez : nous vous indiquerons si le modèle existe dans la gamme et sous quel délai.`,
    aHtml: null,
  })

  if (fromPriceLabel) {
    qa.push({
      q: `Quel budget prévoir ?`,
      a: `${fromPriceLabel} pour ce rayon. L'écart entre les versions vient surtout de la taille et des options — pour un lit, la présence et le modèle de matelas font presque doubler le prix. Chaque version affiche le sien avant l'ajout au panier. Tous les prix sont TTC, hors livraison, et une facture est émise à chaque commande.`,
      aHtml: null,
    })
  }

  return qa
}

/** « sont-ils » / « sont-elles », d'après le nom du rayon. */
function elles(name: string): string {
  return /^(chaises|armoires|tables|assises)/i.test(name.trim()) ? 'elles' : 'ils'
}

/** Accord de « neuf » au pluriel féminin. */
function sPluriel(name: string): string {
  return /^(chaises|armoires|tables|assises)/i.test(name.trim()) ? 'ves' : 's'
}

/** « les » suffit, mais on garde la forme au cas où le rayon soit au singulier. */
function lePluriel(name: string): string {
  return /s\s*$/i.test(name.trim()) ? 'les' : 'le'
}

/**
 * « de » ou « d' » selon l'initiale de la catégorie.
 *
 * Les questions restent au pluriel, exactement sous le nom de la
 * catégorie : c'est la seule façon d'être correct sans connaître le
 * genre de chaque nom. Une catégorie peut s'appeler « Armoires &
 * rangements » comme « Bureaux individuels », et deviner l'article
 * produisait « un bureaux » ou « un assise ».
 */
function de(name: string): string {
  return /^[aeiouyâàäéèêëîïôöûüh]/i.test(name.trim()) ? "d'" : 'de '
}

export function CategoryFAQ(props: CategoryFAQProps) {
  const items = buildFAQ(props)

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
    <section
      className="container py-14 md:py-20 max-w-3xl"
      aria-labelledby="category-faq-heading"
    >
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="text-center mb-10">
        <p className="eyebrow">Questions fréquentes</p>
        <h2 id="category-faq-heading" className="text-h1 font-serif mt-2">
          Vos questions sur les {props.categoryName.toLowerCase()}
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
