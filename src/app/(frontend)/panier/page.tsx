import type { Metadata } from 'next'
import { PanierClient } from './PanierClient'

export const metadata: Metadata = {
  // Le template layout ajoute déjà « | Mobilier Malin » — pas de duplication ici.
  title: 'Votre panier',
  description:
    'Récapitulatif de votre sélection. Indiquez votre code postal pour connaître le prix de la livraison, puis payez en ligne.',
  robots: { index: false, follow: true },
}

export default function PanierPage() {
  return <PanierClient />
}
