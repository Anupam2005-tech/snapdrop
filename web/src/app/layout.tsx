import { BrowserInstallProvider } from '@/components/BrowserInstall';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SITE_META, SITE_URL, SUPPORTED_BROWSERS } from '@/config/site';

const geist = localFont({ src: '../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', weight: '100 900', variable: '--font-geist', display: 'swap' });
const mono = localFont({ src: '../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2', weight: '100 900', variable: '--font-geist-mono', display: 'swap', preload: false });
const instrument = localFont({ src: '../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2', weight: '400', style: 'italic', variable: '--font-instrument', display: 'swap' });

export const viewport: Viewport = {
  themeColor: '#ffffff',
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
  return (
    <html
      lang="en"
      className={`${geist.variable} ${mono.variable} ${instrument.variable}`}
      data-scroll-behavior="smooth"
    >
      <body suppressHydrationWarning>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <BrowserInstallProvider listings={SUPPORTED_BROWSERS.map(({ installName, storeUrl }) => ({ name: installName, storeUrl }))}>
          <Navbar />
          <main id="main-content">{children}</main>
          <Footer />
        </BrowserInstallProvider>
      </body>
    </html>
  );
}
