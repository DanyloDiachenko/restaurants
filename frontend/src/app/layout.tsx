import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import ClientProviders from '@/components/ClientProviders';

const geist = Geist({ variable: '--font-geist', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'RestaurantOS — Мережа Ресторанів',
  description: 'Веб-застосунок підтримки роботи мережі ресторанів',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="uk" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full bg-gray-50 font-[family-name:var(--font-geist)]">
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
