/**
 * Donnees statiques par categorie : description longue, prix de depart,
 * variantes, FAQ, traits editoriaux. Elles servent de socle quand la
 * categorie Sanity n'a pas encore ete enrichie ; les champs saisis dans
 * Studio (description, image, SEO) prennent le dessus.
 *
 * Le catalogue ne compte que deux rayons : canapes et lits coffres. Les
 * huit rayons bureau d'avant ont disparu avec l'activite.
 */

export type CategoryStaticData = {
  slug: string
  name: string
  shortTagline: string
  longDescription: string
  fromPriceLabel: string
  priceRange: { min: number; max: number | null }
  variants: string[]
  highlights: { title: string; body: string }[]
  faq: { q: string; a: string }[]
  fallbackImage: string
  fallbackImageAlt: string
}

export const CATEGORIES: CategoryStaticData[] = [
  {
    slug: 'canapes',
    name: 'Canapés',
    shortTagline: 'Canapés d\u2019angle, convertibles et modulables, neufs et livrés',
    longDescription:
      "Canapés d\u2019angle réversibles, convertibles avec coffre de rangement, et modèles modulables à recomposer selon la pièce. Velours, velours côtelé ou tissu Marbella, selon les modèles. Tous neufs, livrés partout en France, avec le choix de l\u2019angle à gauche ou à droite sur la plupart des références.",
    fromPriceLabel: 'À partir de 999 €',
    priceRange: { min: 999, max: 1899 },
    variants: ['Angle gauche', 'Angle droit', 'Convertible', 'Modulable', 'Velours', 'Velours côtelé', 'Tissu Marbella'],
    highlights: [
      {
        title: 'L\u2019angle, du bon côté',
        body: 'Gauche ou droit, au même prix sur la plupart des modèles. Le sens se choisit sur la fiche produit, en regardant le canapé de face.',
      },
      {
        title: 'Convertible et coffre',
        body: 'Plusieurs modèles se transforment en couchage et ouvrent sur un coffre de rangement, utile quand la pièce sert aussi de chambre d\u2019amis.',
      },
      {
        title: 'Livré où vous voulez',
        body: 'Au pied de l\u2019immeuble, dans la pièce de votre choix, ou monté et installé par le transporteur. Le tarif dépend de votre code postal.',
      },
    ],
    faq: [
      {
        q: 'Comment savoir si je dois prendre l\u2019angle à gauche ou à droite ?',
        a: 'Placez-vous face au canapé, comme si vous alliez vous asseoir. Si la partie longue (la méridienne) part sur votre gauche, c\u2019est un angle gauche. Sur votre droite, un angle droit. C\u2019est la convention que nous utilisons sur toutes les fiches.',
      },
      {
        q: 'Le canapé est-il livré monté ?',
        a: 'Cela dépend de la formule choisie au moment du paiement. En livraison simple, le canapé arrive emballé, le montage reste à votre charge. En formule installation, le transporteur assemble et met en place, puis repart avec les emballages.',
      },
      {
        q: 'Puis-je voir le canapé avant d\u2019acheter ?',
        a: 'Non, nous vendons uniquement à distance : il n\u2019y a pas de magasin à visiter. En contrepartie, vous disposez de quatorze jours après la réception pour changer d\u2019avis, et nous répondons au téléphone avant la commande si vous avez un doute sur une dimension ou une matière.',
      },
    ],
    fallbackImage:
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1400&q=80',
    fallbackImageAlt: 'Canapé d\u2019angle en tissu clair dans un salon',
  },
  {
    slug: 'lits',
    name: 'Lits coffres',
    shortTagline: 'Lits coffres avec sommier et tête de lit inclus, matelas en option',
    longDescription:
      "Lits coffres en velours ou en tissu, livrés avec le sommier à lattes et la tête de lit capitonnée. Le coffre s\u2019ouvre sur toute la surface du couchage et remplace une commode. Trois tailles : 140 × 190, 160 × 200 et 180 × 200 cm. Le matelas est en option, avec trois modèles au choix, ou sans si vous gardez le vôtre.",
    fromPriceLabel: 'À partir de 690 €',
    priceRange: { min: 690, max: 2436 },
    variants: ['140 × 190 cm', '160 × 200 cm', '180 × 200 cm', 'Avec matelas', 'Sans matelas', 'Velours', 'Tissu', 'Beige', 'Gris'],
    highlights: [
      {
        title: 'Sommier et tête de lit compris',
        body: 'Le prix affiché inclut le sommier à lattes et la tête de lit capitonnée. Il n\u2019y a rien d\u2019autre à acheter, hormis le matelas si vous en voulez un.',
      },
      {
        title: 'Un coffre, pas un tiroir',
        body: 'Le couchage se relève sur vérins et libère tout le volume du sommier : couettes, valises, linge de saison.',
      },
      {
        title: 'Le matelas, à votre main',
        body: 'Trois modèles proposés, du plus simple au plus épais, ou aucun. Chaque combinaison a son prix, affiché avant l\u2019ajout au panier.',
      },
    ],
    faq: [
      {
        q: 'Quelle taille de lit choisir ?',
        a: '140 × 190 cm convient à une chambre standard et à un couple qui ne cherche pas large. 160 × 200 cm est le format le plus demandé : plus de place en largeur et vingt centimètres de longueur en plus. 180 × 200 cm demande une chambre d\u2019au moins douze mètres carrés pour garder un passage de chaque côté.',
      },
      {
        q: 'Dois-je prendre le matelas avec le lit ?',
        a: 'Non. L\u2019option « sans matelas » existe sur tous les modèles, et c\u2019est elle qui donne le prix de départ. Si vous prenez un matelas, il arrive avec le lit : une seule livraison, un seul rendez-vous.',
      },
      {
        q: 'Le lit est-il monté à la livraison ?',
        a: 'En formule installation, oui : le transporteur assemble le lit dans la chambre et repart avec les emballages. Dans les autres formules, le lit est déposé emballé, au pied de l\u2019immeuble ou dans la pièce de votre choix selon ce que vous avez retenu.',
      },
    ],
    fallbackImage:
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1400&q=80',
    fallbackImageAlt: 'Lit coffre avec tête de lit capitonnée dans une chambre claire',
  },
]

export function getCategoryBySlug(slug: string): CategoryStaticData | undefined {
  return CATEGORIES.find((c) => c.slug === slug)
}

export function getCategoryRelated(slug: string, count = 3): CategoryStaticData[] {
  return CATEGORIES.filter((c) => c.slug !== slug).slice(0, count)
}
