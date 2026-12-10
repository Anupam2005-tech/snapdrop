import type { Metadata, Viewport } from 'next';
import '@fontsource/archivo-black/latin-400.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { JsonLd } from '@/components/JsonLd';
import { SITE_META, SITE_URL } from '@/lib/site-config';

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
      operatingSystem:
        'Windows, macOS, Linux (Chrome, Edge, Opera, Ulaa, Brave, Firefox 140+)',
      softwareVersion: SITE_META.version,
      url: SITE_URL,
      downloadUrl: `${SITE_URL}/install`,
      image: `${SITE_URL}/snapdrop-logo.png`,
      browserRequirements:
        'Google Chrome, Microsoft Edge, Opera, Ulaa, Brave, or Firefox 140+',
      author: { '@type': 'Person', name: 'Anupam' },
      description: SITE_META.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      featureList: [
        'Instant tab capture with in-page crop, draw, arrow, text, and cover tools',
        'Adjustable pen/brush stroke width and annotation text sizes',
        'Microphone voiceover notes embedded with image or screen recording in a single WebM file',
        'WebM screen recording with live mic, post-recording annotations, and PNG frame export',
        'Multi-browser packages for Chrome, Edge, Opera, Ulaa, Brave, and Firefox 140+',
        'Private-by-default Google Drive uploads with instant Saved state and copyable links',
        'Optional AI annotations for screenshots and sampled recording frames',
      ],
    },
  ];

  return (
    <html lang="en" data-scroll-behavior="smooth">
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

