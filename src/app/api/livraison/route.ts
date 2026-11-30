import { NextResponse, type NextRequest } from 'next/server'
import { formulesLivraison } from '@/lib/livraison'

/**
 * Formules de livraison pour un code postal et un montant de panier.
 *
 * Le calcul reste cote serveur : la grille pese pres d'un demi-mega,
 * on ne l'envoie pas au navigateur, et le prix facture ne doit jamais
 * venir du client.
 */
export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  let corps: { codePostal?: string; totalTtc?: number }
  try {
    corps = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON invalide' }, { status: 400 })
  }

  const codePostal = String(corps.codePostal || '').trim()
  const totalTtc = Number(corps.totalTtc)
  if (!Number.isFinite(totalTtc) || totalTtc < 0) {
    return NextResponse.json({ ok: false, error: 'Montant invalide' }, { status: 400 })
  }

  const resultat = formulesLivraison(codePostal, totalTtc)
  if (!resultat.livrable) {
    return NextResponse.json({
      ok: false,
      raison: resultat.raison,
      error:
        resultat.raison === 'code-postal-invalide'
          ? 'Code postal invalide. Saisissez les cinq chiffres.'
          : "Nous ne livrons pas encore à cette adresse. Appelez-nous, nous chercherons une solution.",
    })
  }

  return NextResponse.json({
    ok: true,
    departement: resultat.departement,
    options: resultat.options.map((o) => ({
      formule: o.formule,
      titre: o.titre,
      detail: o.detail,
      prixTtc: o.prixTtc,
    })),
  })
}
