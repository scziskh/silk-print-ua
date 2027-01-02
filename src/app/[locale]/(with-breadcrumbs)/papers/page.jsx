import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import PapersCatalog from '@/components/sections/papers-catalog.section';
import { FALLBACK_MATERIALS } from '@/constants/materials.data';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.papers' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/papers/`,
    },
  };
}

const PapersPage = async ({ params }) => {
  const { locale } = await params;
  setRequestLocale(locale);

  const basePath = locale === 'uk' ? '' : `/${locale}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: FALLBACK_MATERIALS.map((material, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: material.name,
      url: `https://silk-print.com.ua${basePath}/papers/#${material.id}`,
    })),
  };

  return (
    <>
      <BreadcrumbSchema segments={['papers']} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PapersCatalog initialMaterials={FALLBACK_MATERIALS} />
    </>
  );
};

export default PapersPage;
