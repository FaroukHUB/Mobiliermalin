import { Reveal } from '@/components/animations/Reveal'

/**
 * L'invitation à la visite, au milieu de la page d'accueil.
 *
 * Le visiteur qui a fermé l'entrée, ou qui est arrivé par une autre
 * page, doit retrouver la villa sans la chercher dans le menu. L'image
 * est l'escalier du parcours : elle dit « il y a un étage » mieux
 * qu'une phrase.
 *
 * Lien HTML ordinaire : la visite est un fichier servi tel quel, le
 * routeur de Next ne sait pas y aller.
 */
export function InvitationVilla() {
  return (
    <section className="relative isolate overflow-hidden bg-ink">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/villa/seq/35_escalier/030.avif"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/70 to-ink/25"
      />

      <div className="container relative py-20 md:py-28">
        <Reveal>
          <div className="max-w-xl">
            <p className="eyebrow text-gold">Visite immersive</p>
            <h2 className="text-display mt-4 font-serif leading-[1.1] text-ivory">
              Onze salons, huit suites
            </h2>
            <div className="mt-7 h-px w-12 bg-gold" />
            <p className="mt-7 leading-relaxed text-ivory/80">
              Vous traversez la villa pièce par pièce, Léa vous présente chaque
              modèle, et le canapé qui vous arrête s&apos;achète sans quitter
              la visite. Comptez dix minutes, ou deux.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a href="/villa" className="btn-gold">
                Entrer dans la villa
              </a>
              <a href="/boutique" className="btn-outline-light">
                Voir le catalogue
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
