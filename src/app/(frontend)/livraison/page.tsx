import type { Metadata } from 'next'
import Link from 'next/link'
import { Building2, DoorOpen, Wrench, MapPin, Phone, Clock } from 'lucide-react'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Livraison — formules, tarifs et déroulé',
  description:
    'Trois formules de livraison partout en France : au pied de l\'immeuble, dans la pièce de votre choix, ou montée et installée. Le tarif exact s\'affiche dans le panier dès que vous indiquez votre code postal.',
  alternates: { canonical: '/livraison' },
}

const FORMULES = [
  {
    icon: Building2,
    titre: 'Au pied de l’immeuble',
    corps:
      'Le transporteur dépose la marchandise devant l’entrée, emballée. Le portage jusqu’à chez vous reste à votre charge. C’est la formule la plus économique, et elle suppose que vous soyez deux pour monter un canapé.',
  },
  {
    icon: DoorOpen,
    titre: 'Dans la pièce de votre choix',
    corps:
      'Le transporteur monte la marchandise et la dépose là où vous le souhaitez, toujours emballée. Vous déballez et montez vous-même, mais vous n’avez rien à porter.',
  },
  {
    icon: Wrench,
    titre: 'Livrée et installée',
    corps:
      'Le transporteur monte le meuble, le met en place, et repart avec les emballages. Rien ne reste à faire ni à jeter.',
  },
]

export default function LivraisonPage() {
  return (
    <>
      <section className="bg-ivory-dark border-b border-line">
        <div className="container py-16 md:py-20 max-w-4xl">
          <p className="eyebrow">Livraison</p>
          <h1 className="text-display mt-4 font-serif">
            Comment votre meuble arrive chez vous
          </h1>
          <div className="gold-divider mx-0 mt-6" />
          <p className="mt-6 text-lg text-ink-soft leading-relaxed">
            Nous vendons uniquement à distance : tout est livré, rien ne se
            retire sur place. Vous choisissez jusqu’où va le transporteur, et
            vous connaissez le prix avant de payer, pas après.
          </p>
        </div>
      </section>

      {/* Les trois formules */}
      <section className="container py-16 md:py-20 max-w-5xl">
        <h2 className="text-h1 font-serif">Trois formules, à vous de choisir</h2>
        <p className="mt-4 text-ink-soft leading-relaxed max-w-2xl">
          Elles ne sont pas toutes proposées partout : la disponibilité et le
          tarif dépendent de la commune et du montant de la commande. Le panier
          n’affiche que ce qui existe réellement chez vous.
        </p>
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {FORMULES.map((f) => (
            <article key={f.titre} className="bg-ivory-light border border-line p-6">
              <f.icon className="h-7 w-7 text-gold" strokeWidth={1.5} />
              <h3 className="font-serif text-lg text-ink mt-4">{f.titre}</h3>
              <p className="mt-3 text-sm text-ink-soft leading-relaxed">{f.corps}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Le prix */}
      <section className="bg-ivory-dark border-y border-line">
        <div className="container py-16 md:py-20 max-w-4xl">
          <h2 className="text-h1 font-serif">Ce que coûte la livraison</h2>
          <div className="mt-6 space-y-5 text-ink-soft leading-relaxed">
            <p>
              Le tarif dépend de deux choses : <strong className="text-ink">où
              l’on livre</strong> et <strong className="text-ink">combien vaut
              la commande</strong>. Nous appliquons la grille de notre
              transporteur, département par département, sans marge ajoutée et
              sans forfait inventé.
            </p>
            <p>
              Concrètement : ajoutez un article au panier, saisissez votre code
              postal, et les formules disponibles s’affichent avec leur prix
              exact. Ce prix est recalculé côté serveur au moment du paiement —
              celui que vous voyez est celui qui sera facturé.
            </p>
            <p>
              Nous livrons toute la France métropolitaine et la Corse. Quelques
              communes isolées ne sont pas desservies par la grille : dans ce
              cas le panier vous le dit, et un appel suffit pour que nous
              cherchions une solution.
            </p>
          </div>
          <div className="mt-8">
            <Link href="/boutique" className="btn-gold">
              Voir le catalogue
            </Link>
          </div>
        </div>
      </section>

      {/* Le déroulé */}
      <section className="container py-16 md:py-20 max-w-4xl">
        <h2 className="text-h1 font-serif">Après la commande</h2>
        <ul className="mt-8 space-y-6">
          <li className="flex items-start gap-4">
            <Phone className="h-5 w-5 text-gold mt-1 shrink-0" strokeWidth={1.5} />
            <div>
              <h3 className="font-serif text-lg text-ink">Le transporteur vous appelle</h3>
              <p className="mt-2 text-ink-soft leading-relaxed">
                Il convient avec vous du jour et du créneau. C’est pour cela que
                votre numéro de téléphone est demandé au moment du paiement :
                sans lui, personne ne peut fixer le rendez-vous.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-4">
            <Clock className="h-5 w-5 text-gold mt-1 shrink-0" strokeWidth={1.5} />
            <div>
              <h3 className="font-serif text-lg text-ink">Le jour J</h3>
              <p className="mt-2 text-ink-soft leading-relaxed">
                Prévoyez d’être présent sur le créneau convenu, et vérifiez
                l’état de la marchandise devant le livreur. Si quelque chose ne
                va pas, notez-le précisément sur le bon de livraison et
                appelez-nous le jour même : c’est ce document qui permet
                d’engager le transporteur.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-4">
            <MapPin className="h-5 w-5 text-gold mt-1 shrink-0" strokeWidth={1.5} />
            <div>
              <h3 className="font-serif text-lg text-ink">Pensez à l’accès</h3>
              <p className="mt-2 text-ink-soft leading-relaxed">
                Mesurez la porte, la cage d’escalier et l’ascenseur avant de
                commander un angle ou un lit en 180. Un meuble qui ne passe pas
                repart avec le transporteur, et le retour est à votre charge.
                En cas de doute, appelez-nous : nous avons les dimensions de
                chaque colis.
              </p>
            </div>
          </li>
        </ul>

        <div className="mt-12 bg-ivory-light border-l-4 border-gold p-6">
          <p className="text-ink-soft leading-relaxed">
            Une question avant de commander ? Appelez le{' '}
            <a href={`tel:${LEGAL.telephoneTel}`} className="text-gold-dark underline underline-offset-2">
              {LEGAL.telephone}
            </a>{' '}
            ou écrivez à{' '}
            <a href={`mailto:${LEGAL.email}`} className="text-gold-dark underline underline-offset-2">
              {LEGAL.email}
            </a>
            . Si vous avez changé d’avis après réception, la marche à suivre est
            sur la page{' '}
            <Link href="/retractation" className="text-gold-dark underline underline-offset-2">
              droit de rétractation
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  )
}
