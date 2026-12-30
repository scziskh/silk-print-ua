import { getTranslations } from 'next-intl/server';
import FoilStampingClient from './client';
import { FaqSchema } from '@/components/faq/schema';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import { ProductSchema } from '@/components/schema/product';
import FeedbackSection from '@/components/sections/feedback.section';
import { getFirstOfMonthEurRate } from '@/lib/currency';
import { buildTieredPricingRows, getPricingConfig } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.foil-stamping' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/services/foil-stamping/`,
    },
  };
}

export default async function Page() {
  let pricingRows = null;

  try {
    const [pricingConfig, eurRateInfo] = await Promise.all([getPricingConfig('business-cards'), getFirstOfMonthEurRate()]);

    const foilStampingTiers = pricingConfig?.['business-cards']?.['foil-stamping'];
    pricingRows = buildTieredPricingRows({
      tierMap: foilStampingTiers,
      eurRate: eurRateInfo?.rate,
      quantities: ['100', '200', '500', '1000'],
      optionKeys: ['1_side', '2_sides'],
    });
  } catch (error) {
    console.error('Ошибка расчёта цен для тиснения фольгой:', error);
  }

  const firstPriceNumeric = pricingRows?.[0]?.[1] ? String(pricingRows[0][1]).replace(/[^\d.]/g, '') : '';

  return (
    <>
      <BreadcrumbSchema segments={['services', 'foil-stamping']} />
      <ProductSchema
        serviceKey="foil-stamping"
        image="/assets/works/vizytky-plike-chornyi-hariache-tysnennia-zolotoiu-folhoiu.webp"
        price={firstPriceNumeric}
      />
      <FaqSchema namespace="Services.foil-stamping.faq" />
      <FoilStampingClient pricingRows={pricingRows} />
      <FeedbackSection />
    </>
  );
}
