/**
 * Ce qu'on dit de la disponibilité, et ce qu'on tait.
 *
 * Le mobilier part de chez Trust : nous ne tenons pas de stock, et le
 * champ `stock` de Sanity vaut 99 sur tout le catalogue. Ce 99 est une
 * façon de dire « disponible », pas un inventaire. L'afficher tel quel
 * — « 99 disponibles en stock », « nous avons 99 exemplaires » —
 * reviendrait à affirmer au client, et à Google, une quantité que
 * personne n'a comptée.
 *
 * D'où la règle : en dessous du seuil, le nombre est une information
 * réelle et utile, on le donne ; au-dessus, on se contente de dire que
 * c'est disponible.
 */

/** Au-delà, le nombre n'est plus un décompte mais un drapeau. */
export const SEUIL_STOCK_REEL = 10

/** Le nombre a-t-il un sens pour le client ? */
export function stockEstUnDecompte(stock?: number): boolean {
  return typeof stock === 'number' && stock > 0 && stock <= SEUIL_STOCK_REEL
}

/**
 * Phrase de disponibilité : « Disponible », « Plus qu'un exemplaire »,
 * « 4 en stock », ou « Sur commande ».
 */
export function libelleDisponibilite(stock?: number): string {
  if (typeof stock !== 'number' || stock <= 0) return 'Sur commande'
  if (stock === 1) return "Plus qu'un exemplaire"
  if (stock <= SEUIL_STOCK_REEL) return `${stock} en stock`
  return 'Disponible'
}
