import { ASSET_ORIGIN } from '@/config/assets';
import { SEARCH_ORIGIN } from '@/config/search';
import { BrowserInstallProvider } from '@/components/BrowserInstall';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { WebsiteAnalytics } from '@/components/WebsiteAnalytics';
import { SitePreferences } from '@/components/SitePreferences';
import { SITE_META, SUPPORTED_BROWSERS } from '@/config/site';

const geist = localFont({ src: '../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', weight: '100 900', variable: '--font-geist', display: 'swap', preload: false });
const mono = localFont({ src: '../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2', weight: '100 900', variable: '--font-geist-mono', display: 'swap', preload: false });
const instrument = localFont({ src: '../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2', weight: '400', style: 'italic', variable: '--font-instrument', display: 'swap', preload: false });

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SEARCH_ORIGIN),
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
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: SITE_META.logo.pngPath, sizes: '192x192', type: 'image/png' },
      { url: SITE_META.logo.svgPath, type: 'image/svg+xml' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [{ url: SITE_META.logo.pngPath, sizes: '192x192', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SEARCH_ORIGIN,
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
      <head>
        <link rel="preconnect" href={ASSET_ORIGIN} crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Google+Sans:ital,opsz,wght@0,17..18,400..700;1,17..18,400..700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <SitePreferences>
          <WebsiteAnalytics />
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>
          <BrowserInstallProvider listings={SUPPORTED_BROWSERS.map(({ installName, storeUrl }) => ({ name: installName, storeUrl }))}>
            <Navbar />
            <main id="main-content">{children}</main>
            <Footer />
          </BrowserInstallProvider>
        </SitePreferences>
      </body>
    </html>
  );
}
