import { LEGAL } from '@/lib/legal'

/**
 * Page d'attente affichée quand MAINTENANCE_MODE vaut "true".
 *
 * Volontairement sobre : pas de chiffre, pas de promesse, pas de
 * positionnement. Le site change d'activité, et une page d'attente qui
 * annoncerait l'ancienne offre pendant des semaines serait un
 * contresens. On dit seulement que le site revient, et comment nous
 * joindre entre-temps.
 */
export default function MaintenancePage() {
  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center px-6 py-16 text-center overflow-hidden bg-ivory">
      {/* Décor or discret */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(201,169,97,0.12) 0%, transparent 40%), radial-gradient(circle at 80% 80%, rgba(201,169,97,0.08) 0%, transparent 40%)',
        }}
      />

      <div className="relative max-w-2xl">
        <p className="eyebrow">Site en cours de refonte</p>

        <h1 className="font-serif font-semibold text-display-xl mt-8">
          Mobilier <span className="text-gold">Malin</span>
        </h1>

        <div className="gold-divider mt-10 mb-10" />

        <p className="text-lg text-ink-soft leading-relaxed">
          Notre boutique en ligne est en cours de refonte. Elle rouvre très
          prochainement.
        </p>
        <p className="text-base text-ink-mute leading-relaxed mt-3">
          Pour toute question ou commande en cours, nous restons joignables.
        </p>

        {/* Contact */}
        <div className="mt-14 flex flex-col items-center gap-3">
          <a
            href={`tel:${LEGAL.telephoneTel}`}
            className="inline-flex items-center gap-2 bg-ink text-ivory px-7 py-3.5 text-xs tracking-widest uppercase hover:bg-ink-soft transition-colors"
          >
            {LEGAL.telephone}
          </a>
          <a
            href={`mailto:${LEGAL.email}`}
            className="text-sm text-ink underline underline-offset-4 decoration-ink/40 hover:decoration-ink"
          >
            {LEGAL.email}
          </a>
        </div>
      </div>

      <p className="absolute bottom-6 text-[0.7rem] uppercase tracking-widest text-ink-mute/70">
        © {new Date().getFullYear()} {LEGAL.nomCommercial}
      </p>
    </main>
  )
}
