import { getTranslations } from 'next-intl/server';
import StampingClient from './client';
import { FaqSchema } from '@/components/faq/schema';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import { ProductSchema } from '@/components/schema/product';
import FeedbackSection from '@/components/sections/feedback.section';
import { getFirstOfMonthEurRate } from '@/lib/currency';
import { buildStampingPricingRows, calculateClichePrices, getPricingConfig } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.stamping' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/services/stamping/`,
    },
  };
}

export default async function Page() {
  let pricingRows = null;
  let clichePrices = null;

  try {
    const [pricingConfig, eurRateInfo] = await Promise.all([getPricingConfig('business-cards'), getFirstOfMonthEurRate()]);
    const businessCards = pricingConfig?.['business-cards'];

    pricingRows = buildStampingPricingRows({
      embossingTiers: businessCards?.embossing,
      debossingTiers: businessCards?.debossing,
      eurRate: eurRateInfo?.rate,
      quantities: ['100', '200', '500', '1000'],
      optionKey: '1_side',
    });

    clichePrices = calculateClichePrices(businessCards?.cliche, eurRateInfo?.rate, 80);
  } catch (error) {
    console.error('Ошибка расчёта цен для рельефного тиснения:', error);
  }

  return (
    <>
      <BreadcrumbSchema segments={['services', 'stamping']} />
      <ProductSchema serviceKey="stamping" image="/assets/works/vizytky-plike-chornyi-obiemnyi-konhrev-tysnennia-sriblom.webp" price="999" />
      <FaqSchema namespace="Services.stamping.faq" />
      <StampingClient pricingRows={pricingRows} clichePrices={clichePrices} />
      <FeedbackSection />
    </>
  );
}
