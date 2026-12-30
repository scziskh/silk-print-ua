import { getLocale, getTranslations } from 'next-intl/server';

const BASE_URL = 'https://silk-print.com.ua';

export async function BreadcrumbSchema({ segments = [] }) {
  const locale = await getLocale();
  const tPagesName = await getTranslations('PagesName');

  const itemListElement = [
    {
      '@type': 'ListItem',
      position: 1,
      name: tPagesName(locale),
      item: locale === 'uk' ? `${BASE_URL}/` : `${BASE_URL}/${locale}/`,
    },
    ...segments.map((segment, index) => {
      const urlPath = segments.slice(0, index + 1).join('/');
      return {
        '@type': 'ListItem',
        position: index + 2,
        name: tPagesName(`${segment}.short`),
        item: locale === 'uk' ? `${BASE_URL}/${urlPath}/` : `${BASE_URL}/${locale}/${urlPath}/`,
      };
    }),
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement,
  };

  return <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>;
}
