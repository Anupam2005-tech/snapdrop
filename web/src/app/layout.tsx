import type { Metadata, Viewport } from 'next';
import '@fontsource/archivo-black/latin-400.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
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
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
    >
      <body suppressHydrationWarning>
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
