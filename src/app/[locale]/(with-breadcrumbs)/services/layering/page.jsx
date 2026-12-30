import { getTranslations } from 'next-intl/server';
import LayeringClient from './client';
import { FaqSchema } from '@/components/faq/schema';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import { ProductSchema } from '@/components/schema/product';
import FeedbackSection from '@/components/sections/feedback.section';
import { getFirstOfMonthEurRate } from '@/lib/currency';
import { buildLayeringPricingRows, getPricingConfig } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.layering' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/services/layering/`,
    },
  };
}

export default async function Page() {
  let pricingRows = null;

  try {
    const [pricingConfig, eurRateInfo] = await Promise.all([getPricingConfig('business-cards'), getFirstOfMonthEurRate()]);
    const layeringTiers = pricingConfig?.['business-cards']?.layering;

    pricingRows = buildLayeringPricingRows({
      tierMap: layeringTiers,
      eurRate: eurRateInfo?.rate,
      quantities: ['100', '500', '1000'],
    });
  } catch (error) {
    console.error('Ошибка расчёта цен для кашировки визиток:', error);
  }

  return (
    <>
      <BreadcrumbSchema segments={['services', 'layering']} />
      <ProductSchema serviceKey="layering" image="/assets/works/vizytky-alex-agro-trypleks-kashyruvannia-vybirkovyi-lak.webp" price="699" />
      <FaqSchema namespace="Services.layering.faq" />
      <LayeringClient pricingRows={pricingRows} />
      <FeedbackSection />
    </>
  );
}
