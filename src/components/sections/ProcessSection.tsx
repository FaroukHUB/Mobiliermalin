import { Reveal } from '@/components/animations/Reveal'

const STEPS = [
  {
    num: '01',
    title: 'Vous choisissez votre version',
    body: 'Taille, coloris, matelas, sens de l\u2019angle : chaque combinaison a son prix, affiché avant d\u2019ajouter au panier. Aucune surprise à l\u2019étape suivante.',
  },
  {
    num: '02',
    title: 'Vous voyez le prix de la livraison',
    body: 'Indiquez votre code postal dans le panier : les formules disponibles chez vous s\u2019affichent avec leur tarif exact, calculé sur la grille du transporteur.',
  },
  {
    num: '03',
    title: 'Vous payez en ligne',
    body: 'Paiement sécurisé par carte. La facture part par email dès la validation, au nom de la SARL 2 M, avec le détail des articles et du transport.',
  },
  {
    num: '04',
    title: 'Le transporteur vous appelle',
    body: 'Il convient avec vous du jour et du créneau de livraison, puis dépose le mobilier selon la formule retenue : au pied de l\u2019immeuble, dans la pièce de votre choix, ou monté et installé.',
  },
]

export function ProcessSection() {
  return (
    <section className="container py-20 md:py-32">
      <Reveal>
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="eyebrow">Comment ça se passe</p>
          <h2 className="text-display mt-3 font-serif">
            De votre choix à votre salon
          </h2>
          <div className="gold-divider mt-6" />
          <p className="mt-6 text-ink-mute">
            Quatre étapes, et le prix est connu dès la première. Nous vendons
            à distance, uniquement en livraison : rien ne se retire sur place.
          </p>
        </div>
      </Reveal>

      <div className="relative max-w-4xl mx-auto">
        {/* Ligne verticale or */}
        <div
          aria-hidden
          className="hidden md:block absolute left-[88px] top-4 bottom-4 w-px bg-gradient-to-b from-gold/0 via-gold/40 to-gold/0"
        />

        <ol className="space-y-10 md:space-y-14">
          {STEPS.map((step, i) => (
            <Reveal key={step.num} delay={i * 80}>
              <li className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4 md:gap-12 items-start">
                <div className="flex md:flex-col items-baseline md:items-start gap-3 md:gap-1 md:relative">
                  <span className="font-serif text-5xl md:text-6xl text-gold-dark leading-none md:relative md:z-10 md:bg-ivory md:pr-4">
                    {step.num}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-ink-mute md:mt-2">
                    Étape {i + 1}
                  </span>
                </div>
                <div className="md:pt-2">
                  <h3 className="font-serif text-2xl md:text-3xl text-ink leading-tight">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-ink-soft leading-relaxed">
                    {step.body}
                  </p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
