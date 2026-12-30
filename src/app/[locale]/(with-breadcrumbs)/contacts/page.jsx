import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import ContactsClient from './client';

const BASE_URL = 'https://silk-print.com.ua';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.contacts' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/contacts/`,
    },
  };
}

export default async function ContactsPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tMeta = await getTranslations({ locale, namespace: 'Meta.contacts' });
  const tPages = await getTranslations({ locale, namespace: 'PagesName' });

  const pageUrl = locale === 'uk' ? `${BASE_URL}/contacts/` : `${BASE_URL}/${locale}/contacts/`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: tPages('contacts.full'),
    description: tMeta('description'),
    url: pageUrl,
    mainEntity: {
      '@id': `${BASE_URL}/#localbusiness`,
    },
  };

  return (
    <>
      <BreadcrumbSchema segments={['contacts']} />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <ContactsClient />
    </>
  );
}
