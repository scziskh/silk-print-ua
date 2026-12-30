import { getLocale, getTranslations } from 'next-intl/server';

const BASE_URL = 'https://silk-print.com.ua';

export async function ProductSchema({ serviceKey, image, price }) {
  const locale = await getLocale();
  const t = await getTranslations(`Services.${serviceKey}`);
  const tMeta = await getTranslations(`Meta.${serviceKey}`);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: t('hero.title'),
    image,
    description: tMeta('description'),
    brand: {
      '@type': 'Brand',
      name: 'Silk Print',
    },
    offers: {
      '@type': 'Offer',
      url: locale === 'uk' ? `${BASE_URL}/services/${serviceKey}/` : `${BASE_URL}/${locale}/services/${serviceKey}/`,
      priceCurrency: 'UAH',
      ...(price ? { price: String(price) } : {}),
      priceValidUntil: '2027-12-31',
      availability: 'https://schema.org/InStock',
    },
  };

  return <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>;
}
