import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import ProductsCatalog from '@/components/sections/products-catalog.section';
import { productCategories } from '@/constants/products.data';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.products' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/products/`,
    },
  };
}

const ProductsPage = async ({ params }) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'ProductsPage' });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: productCategories.map((category, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: t(`categories.${category.id}.title`),
      description: t(`categories.${category.id}.description`),
      image: `https://silk-print.com.ua${category.image}`,
      url: `https://silk-print.com.ua/${locale === 'uk' ? '' : `${locale}/`}products/#${category.id}`,
    })),
  };

  return (
    <>
      <BreadcrumbSchema segments={['products']} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductsCatalog />
    </>
  );
};

export default ProductsPage;
