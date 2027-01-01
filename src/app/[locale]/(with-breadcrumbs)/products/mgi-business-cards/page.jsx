import { generateProductMetadata, renderProductPage } from '@/lib/product-page';

const PRODUCT_ID = 'mgi-business-cards';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  return generateProductMetadata(locale, PRODUCT_ID);
}

export default async function MgiBusinessCardsPage({ params }) {
  const { locale } = await params;
  return renderProductPage(locale, PRODUCT_ID);
}
