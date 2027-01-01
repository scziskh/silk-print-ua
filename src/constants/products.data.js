export const PRODUCT_GROUPS = ['all', 'business-cards', 'folders', 'envelopes', 'postcards'];

export const productCategories = [
  {
    id: 'designer-business-cards',
    group: 'business-cards',
    badgeKey: 'designer',
    image: '/assets/works/vizytky-plike-chornyi-hariache-tysnennia-zolotoiu-folhoiu.webp',
    href: '/products/designer-business-cards',
    secondaryHref: '/services/silk-screen-printing',
    hasCalculator: true,
  },
  {
    id: 'mgi-business-cards',
    group: 'business-cards',
    badgeKey: 'mgi',
    image: '/assets/works/vizytky-plike-chornyi-tsyfrove-folhuvannia-sriblo-3d-lak.webp',
    href: '/products/mgi-business-cards',
    secondaryHref: '/services/uv-varnish',
    hasCalculator: false,
  },
  {
    id: 'digital-business-cards',
    group: 'business-cards',
    badgeKey: 'digital',
    image: '/assets/products/digital-business-cards.webp',
    href: '/products/digital-business-cards',
    secondaryHref: '/services',
    hasCalculator: false,
  },
  {
    id: 'digital-folders',
    group: 'folders',
    badgeKey: 'digital',
    image: '/assets/products/digital-folders.webp',
    href: '/products/digital-folders',
    secondaryHref: '/our-works',
    hasCalculator: false,
  },
  {
    id: 'designer-folders',
    group: 'folders',
    badgeKey: 'designer',
    image: '/assets/products/designer-folders.webp',
    href: '/products/designer-folders',
    secondaryHref: '/services/foil-stamping',
    hasCalculator: false,
  },
  {
    id: 'designer-envelopes',
    group: 'envelopes',
    badgeKey: 'designer',
    image: '/assets/products/designer-envelopes.webp',
    href: '/products/designer-envelopes',
    secondaryHref: '/services/stamping',
    hasCalculator: false,
  },
  {
    id: 'designer-postcards',
    group: 'postcards',
    badgeKey: 'designer',
    image: '/assets/works/lystivka-sirio-chornyi-blintove-slipe-tysnennia-vseredynu.webp',
    href: '/products/designer-postcards',
    secondaryHref: '/services/stamping',
    hasCalculator: false,
  },
  {
    id: 'digital-postcards',
    group: 'postcards',
    badgeKey: 'digital',
    image: '/assets/products/digital-postcards.webp',
    href: '/products/digital-postcards',
    secondaryHref: '/our-works',
    hasCalculator: false,
  },
];

export function getProductById(id) {
  return productCategories.find((item) => item.id === id) ?? null;
}
