import grille from '@/data/livraison-trust.json'

/**
 * Frais de livraison, depuis la grille Trust Industrie.
 *
 * Le tarif depend de trois choses : ou l'on livre, combien vaut la
 * commande, et la formule choisie par le client.
 *
 * Deux subtilites de la grille, qui expliquent la forme du code :
 *  - le 13, le 83 et le 28 sont decoupes en zones tarifaires par code
 *    postal, les autres departements ont un tarif unique ;
 *  - les tranches sont bornes incluses. « 500€ > 999€ » couvre 999 €,
 *    et la tranche suivante demarre a 1 000 €.
 */

export type OptionLivraison = {
  /** « Pied Immeuble », « Installation », « Piece Au Choix ». */
  formule: string
  prixTtc: number
  transporteur: string | null
}

type Palier = { min: number; max: number | null; options: OptionLivraison[] }
type Zone = { codesPostaux?: string[]; paliers: Palier[] }
type Departement = { region: string; zones: Zone[] }

const DEPARTEMENTS = (grille as { departements: Record<string, Departement> }).departements

/** Libellés affichés au client, dans l'ordre où on veut les proposer. */
const LIBELLES: Record<string, { titre: string; detail: string }> = {
  'Pied Immeuble': {
    titre: 'Livraison au pied de l’immeuble',
    detail: 'Le transporteur dépose la marchandise devant l’entrée. Le portage reste à votre charge.',
  },
  'Piece Au Choix': {
    titre: 'Livraison dans la pièce de votre choix',
    detail: 'Le transporteur monte et dépose le mobilier là où vous le souhaitez, emballé.',
  },
  Installation: {
    titre: 'Livraison et installation',
    detail: 'Montage et mise en place par le transporteur, emballages repris.',
  },
}

const ORDRE = ['Pied Immeuble', 'Piece Au Choix', 'Installation']

/**
 * Departement d'un code postal. La Corse s'ecrit 2A et 2B dans la
 * grille mais 20xxx dans les adresses ; les deux ont le meme tarif,
 * on renvoie donc 2A.
 */
export function departementDuCodePostal(codePostal: string): string | null {
  const cp = (codePostal || '').replace(/\D/g, '')
  if (cp.length !== 5) return null
  const debut = cp.slice(0, 2)
  if (debut === '20') return '2A'
  if (debut === '97' || debut === '98') return cp.slice(0, 3)
  return debut
}

export type ResultatLivraison =
  | { livrable: true; departement: string; region: string; options: Array<OptionLivraison & { titre: string; detail: string }> }
  | { livrable: false; raison: 'code-postal-invalide' | 'zone-non-desservie' }

/**
 * Formules disponibles pour une adresse et un montant de commande.
 * `totalTtc` est le total des articles, hors frais de livraison.
 */
export function formulesLivraison(codePostal: string, totalTtc: number): ResultatLivraison {
  const cp = (codePostal || '').replace(/\D/g, '')
  const departement = departementDuCodePostal(cp)
  if (!departement) return { livrable: false, raison: 'code-postal-invalide' }

  const entree = DEPARTEMENTS[departement]
  if (!entree) return { livrable: false, raison: 'zone-non-desservie' }

  // Une zone qui nomme le code postal l'emporte sur la zone generale.
  const zone =
    entree.zones.find((z) => z.codesPostaux?.includes(cp)) ??
    entree.zones.find((z) => !z.codesPostaux)
  if (!zone || zone.paliers.length === 0) {
    return { livrable: false, raison: 'zone-non-desservie' }
  }

  const montant = Math.max(0, totalTtc)
  const palier =
    zone.paliers.find((p) => montant >= p.min && (p.max === null || montant <= p.max)) ??
    // Au-dela de la derniere tranche, on applique la derniere : la grille
    // plafonne, elle ne laisse pas de commande sans tarif.
    zone.paliers[zone.paliers.length - 1]

  const options = [...palier.options]
    .sort((a, b) => ORDRE.indexOf(a.formule) - ORDRE.indexOf(b.formule))
    .map((o) => ({
      ...o,
      titre: LIBELLES[o.formule]?.titre ?? o.formule,
      detail: LIBELLES[o.formule]?.detail ?? '',
    }))

  if (options.length === 0) return { livrable: false, raison: 'zone-non-desservie' }
  return { livrable: true, departement, region: entree.region, options }
}
