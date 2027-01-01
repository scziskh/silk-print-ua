import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import ProductDetailSection from '@/components/sections/product-detail.section';
import { getProductById } from '@/constants/products.data';

export async function generateProductMetadata(locale, productId) {
  const t = await getTranslations({ locale, namespace: `Meta.${productId}` });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/products/${productId}/`,
    },
  };
}

export async function renderProductPage(locale, productId) {
  const product = getProductById(productId);
  if (!product) {
    notFound();
  }

  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'ProductsPage' });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: t(`categories.${product.id}.title`),
    description: t(`categories.${product.id}.description`),
    image: `https://silk-print.com.ua${product.image}`,
    brand: {
      '@type': 'Brand',
      name: 'Silk Print',
    },
    url: `https://silk-print.com.ua/${locale === 'uk' ? '' : `${locale}/`}products/${product.id}/`,
  };

  return (
    <>
      <BreadcrumbSchema segments={['products', product.id]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductDetailSection product={product} />
    </>
  );
}
