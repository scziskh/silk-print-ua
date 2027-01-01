import { generateProductMetadata, renderProductPage } from '@/lib/product-page';

const PRODUCT_ID = 'digital-business-cards';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  return generateProductMetadata(locale, PRODUCT_ID);
}

export default async function DigitalBusinessCardsPage({ params }) {
  const { locale } = await params;
  return renderProductPage(locale, PRODUCT_ID);
}
