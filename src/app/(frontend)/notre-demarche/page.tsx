import type { Metadata } from 'next'
import Link from 'next/link'
import { Quote, PhoneCall, ShieldCheck, Coins } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Notre démarche — qui nous sommes, ce que nous vendons',
  description:
    "Mobilier Malin, exploité par la SARL 2 M, vend en ligne du mobilier de maison neuf livré partout en France. Notre histoire, notre façon de travailler, et ce que nous ne faisons pas.",
  alternates: { canonical: '/notre-demarche' },
}

const TIMELINE = [
  {
    year: '2021',
    title: 'La création',
    subtitle: 'La SARL 2 M ouvre Mobilier Malin',
    body:
      "L\u2019entreprise démarre près de Marseille autour d\u2019une idée simple : récupérer du mobilier de bureau lors des réaménagements d\u2019entreprises, le remettre en état, et le revendre à prix accessible plutôt que de le laisser partir à la benne.",
  },
  {
    year: '2021 — 2025',
    title: 'Le mobilier de bureau',
    subtitle: 'Quatre ans de seconde main',
    body:
      "Pendant quatre ans, Mobilier Malin équipe des TPE, des cabinets et des entreprises de la région en fauteuils, bureaux et rangements remis en état. Un métier de terrain, fait de lots, de vidages de locaux et de remises en état à l\u2019atelier.",
  },
  {
    year: '2026',
    title: 'Le changement de métier',
    subtitle: 'Du bureau d\u2019occasion au mobilier de maison neuf',
    body:
      "L\u2019activité de seconde main s\u2019arrête. Mobilier Malin devient une boutique en ligne de mobilier de maison neuf : canapés et lits coffres, choisis dans la gamme Trust Industrie dont nous sommes distributeur, livrés partout en France. Même société, même numéro, même interlocuteur — un autre métier.",
  },
]

const VALUES = [
  {
    icon: Coins,
    title: 'Le prix complet, avant de payer',
    body:
      "Le prix de chaque version s\u2019affiche quand vous la choisissez, et celui de la livraison dès que vous donnez votre code postal. Pas de frais révélés à la dernière étape, pas de « devis sur demande » pour masquer le transport.",
  },
  {
    icon: ShieldCheck,
    title: 'Un seul interlocuteur',
    body:
      "Vous achetez à la SARL 2 M : c\u2019est elle qui facture, qui répond de la garantie de deux ans et qui décroche quand vous appelez. Pas de renvoi vers un fabricant ni vers un service après-vente externalisé.",
  },
  {
    icon: PhoneCall,
    title: 'Mieux vaut un appel qu\u2019un retour',
    body:
      "Un canapé qui ne passe pas dans l\u2019escalier, un lit trop large de vingt centimètres : ces erreurs se règlent en deux minutes au téléphone avant la commande. Nous préférons répondre avant que livrer deux fois.",
  },
]

const STATS = [
  { value: '2', label: 'Rayons : canapés et lits coffres' },
  { value: '19', label: 'Modèles au catalogue' },
  { value: '165', label: 'Versions disponibles' },
  { value: '3', label: 'Formules de livraison' },
]

export default function NotreDemarchePage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-ivory-dark border-b border-line">
        <div className="container py-20 md:py-28 max-w-4xl">
          <p className="eyebrow">Qui nous sommes</p>
          <h1 className="text-display-xl mt-4 font-serif">
            Une boutique en ligne, et personne derrière un comptoir
          </h1>
          <div className="gold-divider mx-0 mt-8" />
          <p className="mt-8 text-lg text-ink-soft leading-relaxed">
            Mobilier Malin est le nom commercial de la SARL 2 M. Nous vendons
            du mobilier de maison neuf — canapés et lits coffres — uniquement
            en ligne, et nous le faisons livrer partout en France. Il n&apos;y
            a ni magasin à visiter, ni retrait sur place : c&apos;est ce qui
            nous permet de tenir les prix du fabricant.
          </p>
          <p className="mt-4 text-lg text-ink leading-relaxed font-medium">
            Nous avons longtemps vendu du mobilier de bureau d&apos;occasion.
            Cette activité est arrêtée ; nous le disons ici parce que des
            pages du web en parlent encore.
          </p>
        </div>
      </section>

      {/* Timeline */}
      <section className="container py-20 md:py-28">
        <div className="max-w-2xl mb-16">
          <p className="eyebrow">Notre parcours</p>
          <h2 className="text-display mt-3 font-serif">De 2021 à aujourd&apos;hui</h2>
        </div>

        <div className="space-y-12 max-w-4xl">
          {TIMELINE.map((step, i) => (
            <div
              key={step.year}
              className="grid grid-cols-1 md:grid-cols-[140px_1fr] gap-6 md:gap-12 pb-12 border-b border-line last:border-b-0 last:pb-0"
            >
              <div>
                <p className="font-serif text-4xl md:text-5xl text-gold-dark leading-none">
                  {step.year}
                </p>
                <p className="mt-2 text-xs uppercase tracking-widest text-ink-mute">
                  Étape {i + 1}
                </p>
              </div>
              <div>
                <h3 className="font-serif text-2xl md:text-3xl text-ink leading-tight">
                  {step.title}
                </h3>
                <p className="text-sm uppercase tracking-widest text-gold-dark mt-2">
                  {step.subtitle}
                </p>
                <p className="mt-5 text-ink-soft leading-relaxed">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Founder quote */}
      <section className="bg-ink text-ivory">
        <div className="container py-20 md:py-28 max-w-3xl text-center">
          <Quote className="h-10 w-10 text-gold mx-auto" strokeWidth={1.25} />
          <blockquote className="mt-8 font-serif text-2xl md:text-3xl leading-snug text-ivory">
            « Acheter un canapé sur internet, c&apos;est accepter de ne pas
            s&apos;asseoir dessus avant de payer. Alors nous essayons de tout
            dire avant : le prix de la version choisie, le prix du transport
            jusque chez vous, ce que fait le livreur une fois sur place, et ce
            qu&apos;il reste à faire. »
          </blockquote>
          <div className="h-px w-12 bg-gold mx-auto my-8" />
          <p className="font-serif text-lg text-gold">L&apos;équipe Mobilier Malin</p>
        </div>
      </section>

      {/* Stats */}
      <section className="container py-20 md:py-28">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="eyebrow">Le catalogue</p>
          <h2 className="text-display mt-3 font-serif">Ce que nous vendons</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-line border border-line">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="bg-ivory-light p-8 md:p-10 text-center min-h-[160px] flex flex-col justify-center"
            >
              <p className="font-serif text-4xl md:text-5xl text-gold-dark leading-none">
                {s.value}
              </p>
              <p className="text-xs uppercase tracking-widest text-ink-mute mt-4 leading-relaxed">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="bg-ivory-dark border-y border-line">
        <div className="container py-20 md:py-28">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="eyebrow">Nos valeurs</p>
            <h2 className="text-display mt-3 font-serif">Ce qui nous guide</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-line border border-line">
            {VALUES.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="bg-ivory-light p-8 md:p-10 flex flex-col gap-5"
              >
                <Icon className="h-8 w-8 text-gold" strokeWidth={1.25} />
                <h3 className="font-serif text-2xl text-ink leading-tight">
                  {title}
                </h3>
                <p className="text-ink-soft leading-relaxed text-sm">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container py-20 md:py-28 max-w-3xl text-center">
        <p className="eyebrow">Et vous ?</p>
        <h2 className="text-display mt-3 font-serif">
          Un doute avant de commander ?
        </h2>
        <div className="gold-divider mt-6" />
        <p className="mt-6 text-ink-mute leading-relaxed">
          Une question sur un modèle, une taille, un délai ou un accès
          difficile : appelez-nous avant de commander, c&apos;est plus simple
          pour tout le monde.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/contact" className="btn-gold">
            Nous contacter
          </Link>
          <Link href="/boutique" className="btn-outline">
            Voir le catalogue
          </Link>
        </div>
      </section>
    </>
  )
}
