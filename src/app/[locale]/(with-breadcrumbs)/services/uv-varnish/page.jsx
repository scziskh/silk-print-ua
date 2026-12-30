import { getTranslations } from 'next-intl/server';
import UvVarnishClient from './client';
import { FaqSchema } from '@/components/faq/schema';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import { ProductSchema } from '@/components/schema/product';
import FeedbackSection from '@/components/sections/feedback.section';
import { getFirstOfMonthEurRate } from '@/lib/currency';
import { buildTieredPricingRows, getPricingConfig, UV_VARNISH_PRICE_MULTIPLIER } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.uv-varnish' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/services/uv-varnish/`,
    },
  };
}

export default async function Page() {
  let pricingRows = null;

  try {
    const [pricingConfig, eurRateInfo] = await Promise.all([getPricingConfig('business-cards'), getFirstOfMonthEurRate()]);
    const uvVarnishTiers = pricingConfig?.['business-cards']?.UV_varnish;

    pricingRows = buildTieredPricingRows({
      tierMap: uvVarnishTiers,
      eurRate: eurRateInfo?.rate,
      quantities: ['100', '200', '500', '1000'],
      optionKeys: ['1_side', '2_sides'],
      multiplier: UV_VARNISH_PRICE_MULTIPLIER,
    });
  } catch (error) {
    console.error('Ошибка расчёта цен для УФ-лака визиток:', error);
  }

  return (
    <>
      <BreadcrumbSchema segments={['services', 'uv-varnish']} />
      <ProductSchema serviceKey="uv-varnish" image="/assets/works/vizytky-plike-chornyi-taktylnyi-vybirkovyi-3d-lak.webp" price="589" />
      <FaqSchema namespace="Services.uv-varnish.faq" />
      <UvVarnishClient pricingRows={pricingRows} />
      <FeedbackSection />
    </>
  );
}
