import type { Metadata, Viewport } from 'next';
import '@fontsource/archivo-black/latin-400.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { JsonLd } from '@/components/JsonLd';
import { SITE_META, SITE_URL } from '@/config/site';

export const viewport: Viewport = {
  themeColor: '#faf6ea',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_META.homeTitle,
    template: SITE_META.titleTemplate,
  },
  description: SITE_META.homeDescription,
  applicationName: SITE_META.name,
  authors: [{ name: SITE_META.author.name, url: SITE_META.author.githubUrl }],
  creator: SITE_META.author.name,
  publisher: SITE_META.author.name,
  category: 'Productivity',
  icons: {
    icon: [
      { url: SITE_META.logo.svgPath, type: 'image/svg+xml' },
      { url: SITE_META.logo.pngPath, sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: SITE_META.logo.pngPath, sizes: '192x192', type: 'image/png' }],
  },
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
    title: SITE_META.homeTitle,
    description: SITE_META.homeDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_META.homeTitle,
    description: SITE_META.homeDescription,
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
      alternateName: SITE_META.alternateName,
      url: SITE_URL,
      description: SITE_META.homeDescription,
      inLanguage: 'en-US',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: SITE_META.author.name,
      url: SITE_META.author.githubUrl,
      sameAs: [SITE_META.repo],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_META.name,
      alternateName: SITE_META.alternateName,
      applicationCategory: 'BrowserApplication',
      operatingSystem:
        'Windows, macOS, Linux (Chrome, Edge, Brave, Opera, Ulaa, Firefox 140+)',
      browserRequirements:
        'Google Chrome, Microsoft Edge, Brave, Opera, Ulaa, or Firefox 140+',
      softwareVersion: SITE_META.version,
      url: SITE_URL,
      installUrl: `${SITE_URL}/install`,
      image: `${SITE_URL}${SITE_META.logo.pngPath}`,
      author: {
        '@type': 'Person',
        name: SITE_META.author.name,
        url: SITE_META.author.githubUrl,
      },
      sameAs: [SITE_META.repo],
      description: SITE_META.descriptor,
      featureList: [
        'Tab capture with crop, draw, arrow, text, and cover redaction tools',
        'Adjustable pen stroke width and annotation text size',
        'Voice notes embedded into a single WebM file for screenshots and recordings',
        'Screen recording with optional microphone audio and still PNG frame export',
        'Private-by-default Google Drive uploads with Google Picker folder selection',
        'Works in Chrome, Edge, Brave, Opera, Ulaa, and Firefox 140+',
      ],
    },
  ];

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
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
