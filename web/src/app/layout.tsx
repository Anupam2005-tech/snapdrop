import type { Metadata, Viewport } from 'next';
import { Archivo_Black, DM_Sans } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { JsonLd } from '@/components/JsonLd';
import { SITE_META, SITE_URL } from '@/lib/site-config';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const archivoBlack = Archivo_Black({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-archivo-black',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#faf6ea',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_META.titleDefault,
    template: SITE_META.titleTemplate,
  },
  description: SITE_META.description,
  applicationName: SITE_META.name,
  authors: [{ name: 'SnapDrop Contributors', url: SITE_META.githubRepo }],
  creator: 'SnapDrop',
  publisher: 'SnapDrop',
  category: 'Productivity',
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_META.name,
    title: SITE_META.titleDefault,
    description: SITE_META.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_META.titleDefault,
    description: SITE_META.description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const globalSchema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_META.name,
      url: SITE_URL,
      description: SITE_META.description,
      inLanguage: 'en-US',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_META.name,
      applicationCategory: 'BrowserApplication',
      operatingSystem: 'Windows, macOS, Linux (Google Chrome)',
      softwareVersion: SITE_META.version,
      url: SITE_URL,
      downloadUrl: `${SITE_URL}/install`,
      description: SITE_META.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      featureList: [
        'Instant Chrome active tab capture',
        'Direct Google Drive upload with nested folder creation',
        'WebP, PNG, and JPEG encoding',
        'Private by default with optional link sharing',
        'Local capture history search',
        'Optional Gemini Markdown bug report generator',
      ],
    },
  ];

  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${archivoBlack.variable}`}
    >
      <body>
        <JsonLd id="global-schema" data={globalSchema} />
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

