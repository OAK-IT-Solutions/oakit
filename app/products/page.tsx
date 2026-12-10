import React from 'react';
import type { Metadata } from 'next';
import {
  ShoppingCart,
  Monitor,
  Smartphone,
  PackageCheck,
  FileSearch,
  FileText,
  GraduationCap,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Products | OAK IT Solutions',
  description:
    'The ClassicPOS suite — cloud, desktop and mobile point of sale — plus ClaimsPro, InvoISA and QuizAI from OAK IT Solutions.',
  openGraph: {
    title: 'Our Products | OAK IT Solutions',
    description: 'Cloud, desktop and mobile POS, insurance claims, invoicing and education software.',
    images: [
      {
        url: 'https://oakitsolutionsandsupplies.com/images/Logo.png',
        width: 600,
        height: 300,
        alt: 'OAK IT Solutions Products',
      },
    ],
  },
};

interface Product {
  name: string;
  tagline: string;
  description: string;
  features: string[];
  price?: string;
  primaryUrl: string;
  primaryLabel: string;
  secondaryUrl?: string;
  secondaryLabel?: string;
  icon: React.ReactNode;
  gradient: string;
  borderColor: string;
  status: 'Live' | 'Beta';
}

const products: Product[] = [
  {
    name: 'ClassicPOS Cloud',
    tagline: 'Point of sale in the browser',
    description:
      'A complete POS for retail, hospitality and wholesale: inventory, multi-branch operations, mobile money and URA EFRIS receipts — in any modern browser.',
    features: [
      'URA EFRIS fiscal receipts',
      'Real-time multi-warehouse inventory',
      'Multi-branch and role-based access',
      'Cash, card, mobile money and QR',
      '20+ reports with CSV export',
      'Offline queue with automatic sync',
    ],
    price: 'from $29/mo · 3-day free trial',
    primaryUrl: 'https://posapp.oakitsolutionsandsupplies.com/register',
    primaryLabel: 'Start free trial',
    secondaryUrl: 'https://posapp.oakitsolutionsandsupplies.com/login',
    secondaryLabel: 'Open app',
    icon: <ShoppingCart className="w-10 h-10" />,
    gradient: 'from-purple-500 to-blue-500',
    borderColor: 'border-purple-500',
    status: 'Live',
  },
  {
    name: 'ClassicPOS Desktop',
    tagline: 'The full POS, offline, on Windows',
    description:
      'The same POS packaged with an embedded runtime and a local database. Sell without internet, print to thermal printers and control the cash drawer — no cloud dependency.',
    features: [
      'Runs fully offline on Windows 10/11',
      'Native ESC/POS printing and cash drawer',
      'Inventory, purchasing, GRN and transfers',
      'Returns, held sales and cash shifts',
      '30+ reports and accounting',
      'Signed auto-updates',
    ],
    price: '$150 once · first year of updates included',
    primaryUrl: 'https://posapp.oakitsolutionsandsupplies.com/desktop/checkout?type=licence',
    primaryLabel: 'Buy licence — $150',
    secondaryUrl: 'https://pos.oakitsolutionsandsupplies.com/#desktop-app',
    secondaryLabel: 'What’s included',
    icon: <Monitor className="w-10 h-10" />,
    gradient: 'from-slate-600 to-slate-800',
    borderColor: 'border-slate-500',
    status: 'Live',
  },
  {
    name: 'ClassicPOS Sell',
    tagline: 'A fast counter app for Android',
    description:
      'A sell-only app for cashiers on a phone or tablet — product search, barcode scanning, held sales, shifts and receipts without the admin screens.',
    features: [
      'Product search and camera scanning',
      'Held sales and cash-shift control',
      'Cash, mobile money, card and QR',
      'Network thermal printer support',
      'Offline queue — syncs on reconnect',
      'Signs in with your POS account',
    ],
    price: 'Free with every account',
    primaryUrl:
      'https://dashboard.oakitsolutionsandsupplies.com/auth/login?next=/dashboard/desktop',
    primaryLabel: 'Download from portal',
    icon: <Smartphone className="w-10 h-10" />,
    gradient: 'from-emerald-500 to-teal-600',
    borderColor: 'border-emerald-500',
    status: 'Live',
  },
  {
    name: 'ClassicPOS Purchase & Receiving',
    tagline: 'Receive and count stock from your phone',
    description:
      'Purchase and receive stock, look up inventory and run stock takes on Android. Scan continuously while receiving and post the corrections once.',
    features: [
      'Purchase & receive in one step',
      'Receive against open purchase orders',
      'Stock lookup and movement history',
      'Stock take and variance audit',
      'Continuous-scan camera mode',
      'Offline queue with safe posting',
    ],
    price: 'Free with every account',
    primaryUrl:
      'https://dashboard.oakitsolutionsandsupplies.com/auth/login?next=/dashboard/desktop',
    primaryLabel: 'Download from portal',
    icon: <PackageCheck className="w-10 h-10" />,
    gradient: 'from-orange-500 to-amber-600',
    borderColor: 'border-orange-500',
    status: 'Live',
  },
  {
    name: 'ClaimsPro',
    tagline: 'Insurance claims management',
    description:
      'A claims management system for loss adjusters: intake, assessment, approvals and audit — with role-based access and a full activity trail.',
    features: [
      'Claim intake and triage',
      'Assessment and approval workflow',
      'Role-based access control',
      'Audit logs',
      'Document and photo capture',
      'Reporting',
    ],
    primaryUrl: 'https://claimspro.oakitsolutionsandsupplies.com/',
    primaryLabel: 'Open app',
    icon: <FileSearch className="w-10 h-10" />,
    gradient: 'from-cyan-500 to-blue-600',
    borderColor: 'border-cyan-500',
    status: 'Live',
  },
  {
    name: 'InvoISA',
    tagline: 'Invoicing and tenant accounts',
    description:
      'An invoicing platform for issuing invoices and managing tenant accounts, integrated with the ClassicPOS platform for consolidated administration.',
    features: [
      'Invoice creation and tracking',
      'Tenant account management',
      'Sync with the ClassicPOS platform',
      'Usage statistics for administrators',
      'Role-based access',
      'Export and reporting',
    ],
    price: 'from $9.99/mo',
    primaryUrl: 'mailto:info@oakitsolutionsandsupplies.com?subject=InvoISA%20access',
    primaryLabel: 'Request access',
    icon: <FileText className="w-10 h-10" />,
    gradient: 'from-violet-500 to-purple-600',
    borderColor: 'border-violet-500',
    status: 'Live',
  },
  {
    name: 'QuizAI',
    tagline: 'Uganda Primary 1–7 and PLE prep',
    description:
      'An AI-powered MOOC for Ugandan primary education: adaptive quizzes, personalised study paths and progress tracking for P1–P7 and PLE preparation.',
    features: [
      'AI-adaptive quizzes',
      'P1–P7 and PLE coverage',
      'Personalised study paths',
      'Progress tracking for schools',
      'Mobile-friendly',
      'School and student dashboards',
    ],
    primaryUrl: 'https://quizapp.oakitsolutionsandsupplies.com/',
    primaryLabel: 'Open app',
    icon: <GraduationCap className="w-10 h-10" />,
    gradient: 'from-lime-500 to-green-600',
    borderColor: 'border-lime-500',
    status: 'Live',
  },
];

export default function ProductsPage() {
  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-20">
      {/* Hero */}
      <section className="w-full py-12 md:py-20 bg-gray-900 dark:bg-gray-950 text-gray-50">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <div className="inline-block rounded-lg bg-gray-800 px-3 py-1 text-sm text-gray-300 mb-4">
            Our Products
          </div>
          <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl mb-4">
            Software Built for{' '}
            <span className="bg-gradient-to-r from-purple-500 to-lime-500 text-transparent bg-clip-text">
              Real Businesses
            </span>
          </h1>
          <p className="max-w-[700px] mx-auto text-gray-400 md:text-lg">
            The ClassicPOS suite — cloud, desktop and mobile point of sale — plus
            insurance claims, invoicing and education software, built in Kampala.
          </p>
        </div>
      </section>

      {/* Products Grid */}
      <section className="w-full py-12 md:py-20">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <div
                key={product.name}
                className={`relative rounded-xl bg-white dark:bg-gray-800 border ${product.borderColor} overflow-hidden shadow-lg hover:shadow-xl transition-shadow flex flex-col`}
              >
                {/* Header */}
                <div className={`p-6 bg-gradient-to-r ${product.gradient}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-white">{product.icon}</div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-0.5 text-xs font-medium text-white">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-300" />
                      {product.status}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold text-white">{product.name}</h2>
                  <p className="text-sm text-white/80 mt-1">{product.tagline}</p>
                </div>

                {/* Body */}
                <div className="p-6 flex flex-col flex-1">
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                    {product.description}
                  </p>

                  {product.price && (
                    <p className="mb-4 text-sm font-semibold text-blue-600 dark:text-blue-400">
                      {product.price}
                    </p>
                  )}

                  <div className="mb-6 flex-1">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                      Key Features
                    </h3>
                    <ul className="grid grid-cols-1 gap-2">
                      {product.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400"
                        >
                          <svg
                            className="w-4 h-4 mt-0.5 text-green-500 shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    <a
                      href={product.primaryUrl}
                      className={`inline-flex items-center justify-center rounded-md bg-gradient-to-r ${product.gradient} px-4 py-2.5 text-sm font-medium text-white shadow hover:opacity-90 transition-opacity`}
                    >
                      {product.primaryLabel}
                    </a>
                    {product.secondaryUrl && (
                      <a
                        href={product.secondaryUrl}
                        className="inline-flex items-center justify-center rounded-md border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:border-blue-600 hover:text-blue-600 transition-colors"
                      >
                        {product.secondaryLabel}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="w-full pb-20">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <h2 className="text-2xl font-bold mb-4">Interested in our products?</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Get in touch to book a demo or discuss custom development for your business.
          </p>
          <a
            href="mailto:info@oakitsolutionsandsupplies.com"
            className="inline-flex items-center rounded-md bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-500"
          >
            Contact us
          </a>
        </div>
      </section>
    </main>
  );
}
