import type { Metadata } from 'next';
import ServicesPricing from '@/components/ServicesPricing';

export const metadata: Metadata = {
  title: 'Pricing | OAK IT Solutions',
  description:
    'Transparent IT services pricing from OAK IT Solutions — Basic, Regular and Advanced managed IT plans with monthly or annual billing in your local currency.',
  openGraph: {
    title: 'Pricing | OAK IT Solutions',
    description:
      'Transparent IT services pricing from OAK IT Solutions — Basic, Regular and Advanced managed IT plans.',
    url: 'https://oakitsolutionsandsupplies.com/pricing',
    siteName: 'OAK IT Solutions',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: 'https://oakitsolutionsandsupplies.com/images/Logo.png',
        width: 600,
        height: 300,
        alt: 'OAK IT Solutions',
      },
    ],
  },
};

export default function PricingPage() {
  return (
    <main className="flex flex-col items-center pt-20">
      <ServicesPricing />
    </main>
  );
}
