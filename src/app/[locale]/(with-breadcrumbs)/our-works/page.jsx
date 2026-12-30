import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import OurWorksClient from './client';
import { getWorks } from '@/lib/works';

const BASE_URL = 'https://silk-print.com.ua';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.our-works' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/our-works/`,
    },
  };
}

export default async function OurWorksPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [tMeta, tPages, worksList] = await Promise.all([
    getTranslations({ locale, namespace: 'Meta.our-works' }),
    getTranslations({ locale, namespace: 'PagesName' }),
    getWorks({ locale }),
  ]);

  const pageUrl = locale === 'uk' ? `${BASE_URL}/our-works/` : `${BASE_URL}/${locale}/our-works/`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: tPages('our-works.full'),
    description: tMeta('description'),
    url: pageUrl,
    mainEntity: {
      '@type': 'ImageGallery',
      name: tPages('our-works.short'),
      associatedMedia: worksList.map((work) => ({
        '@type': 'ImageObject',
        contentUrl: `${BASE_URL}${work.imagePath}`,
        name: work.title || work.slug,
        description: work.description || work.alt || work.slug,
      })),
    },
  };

  return (
    <>
      <BreadcrumbSchema segments={['our-works']} />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <OurWorksClient works={worksList} />
    </>
  );
}
