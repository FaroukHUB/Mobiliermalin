import { ArrowRight } from 'lucide-react'

/**
 * Le passage de la fiche produit vers la visite.
 *
 * Un visiteur qui arrive de Google sur une fiche ne voit jamais
 * l'entrée de la villa : ce bandeau est sa seule porte. Il mène
 * directement à la pièce du modèle, pas à l'accueil de la visite —
 * c'est le lecteur qui sait rejoindre un salon grâce à sa clé.
 *
 * Il ne s'affiche que pour les modèles présents dans la villa.
 *
 * Lien HTML ordinaire, et non <Link> : la visite n'est pas une page
 * Next mais un fichier servi tel quel, et le routeur client perdait
 * l'ancre en chemin — on arrivait à l'entrée de la villa au lieu de
 * la bonne pièce.
 */
export function BandeauVilla({
  villaKey,
  famille,
}: {
  villaKey: string
  famille: 'canape' | 'lit'
}) {
  // Le nom du modèle est déjà en titre juste au-dessus : le répéter
  // ici obligeait à tronquer, et « Voyez Lit coffre TOKYO en dans la
  // suite » n'est pas une phrase.
  const phrase =
    famille === 'canape'
      ? 'Voyez ce canapé dans son salon'
      : 'Voyez ce lit dans sa suite'

  return (
    <a
      href={`/villa#${villaKey}`}
      className="group mt-6 flex items-center gap-4 border border-line bg-ivory-dark p-4 transition-colors hover:border-gold sm:gap-5 sm:p-5"
    >
      {/* Une vraie image du parcours : le visiteur reconnaît le lieu
          en arrivant dans la visite. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/villa/seq/00_entree/040.avif`}
        alt=""
        aria-hidden="true"
        className="hidden h-16 w-24 shrink-0 object-cover sm:block"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[0.65rem] uppercase tracking-widest text-gold-dark">
          Visite immersive
        </p>
        <p className="mt-1 font-serif text-base leading-snug text-ink sm:text-lg">
          {phrase}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-ink-mute">
          Vous entrez dans la pièce, vous en faites le tour, et Léa vous la
          présente.
        </p>
      </div>
      <ArrowRight
        className="h-5 w-5 shrink-0 text-gold transition-transform group-hover:translate-x-1"
        strokeWidth={1.5}
      />
    </a>
  )
}
