import { getTranslations } from 'next-intl/server';
import DieCuttingClient from './client';
import { FaqSchema } from '@/components/faq/schema';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import { ProductSchema } from '@/components/schema/product';
import FeedbackSection from '@/components/sections/feedback.section';
import { getFirstOfMonthEurRate } from '@/lib/currency';
import { buildDieCuttingPricingRows, getPricingConfig } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.die-cutting' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/services/die-cutting/`,
    },
  };
}

export default async function Page() {
  let pricingRows = null;

  try {
    const [pricingConfig, eurRateInfo] = await Promise.all([getPricingConfig('business-cards'), getFirstOfMonthEurRate()]);
    const businessCards = pricingConfig?.['business-cards'];

    pricingRows = buildDieCuttingPricingRows({
      roundedTiers: businessCards?.edges_rounded,
      cuttingTiers: businessCards?.cutting,
      eurRate: eurRateInfo?.rate,
      quantities: ['100', '200', '500', '1000'],
      optionKey: 'default',
    });
  } catch (error) {
    console.error('Ошибка расчёта цен для высечки визиток:', error);
  }

  return (
    <>
      <BreadcrumbSchema segments={['services', 'die-cutting']} />
      <ProductSchema serviceKey="die-cutting" image="/assets/works/vizytky-stomatoloh-vysichka-zub-tysnennia-synioiu-folhoiu.webp" price="599" />
      <FaqSchema namespace="Services.die-cutting.faq" />
      <DieCuttingClient pricingRows={pricingRows} />
      <FeedbackSection />
    </>
  );
}
