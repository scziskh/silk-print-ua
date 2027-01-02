import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BreadcrumbSchema } from '@/components/schema/breadcrumbs';
import OrderCheckoutSection from '@/components/sections/order-checkout.section';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta.order' });

  return {
    title: t('title'),
    description: t('description'),
    robots: { index: false, follow: true },
    alternates: {
      canonical: `/${locale}/order/`,
    },
  };
}

const OrderPage = async ({ params }) => {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <BreadcrumbSchema segments={['order']} />
      <OrderCheckoutSection />
    </>
  );
};

export default OrderPage;
