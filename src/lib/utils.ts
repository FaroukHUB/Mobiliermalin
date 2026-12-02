import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * tailwind-merge, qui connaît nos tailles de titres.
 *
 * Sans cette extension, `text-display-xl` lui est inconnu : il le prend
 * pour une couleur, et la moindre classe de couleur écrite après le
 * supprime. C'est ce qui faisait afficher le titre du carrousel
 * d'accueil en 16 px — la taille par défaut du navigateur — au lieu de
 * ses 5 rem. Le bug est silencieux : la classe disparaît du HTML sans
 * que rien ne proteste.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['display-xl', 'display', 'h1', 'h2'] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(value: number, currency: string = 'EUR'): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value)
}
