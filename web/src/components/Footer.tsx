'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import PushpinTearFooter from '@/components/ui/pushpin-tear-footer';
import { FOOTER_COLUMNS, SITE_META } from '@/config/site';
import { WEBSITE_LOGO } from '@/config/assets';
import { safeExternalLinkProps } from '@/lib/security';
import { BrowserInstallLink } from './BrowserInstall';
import { CookieSettingsButton } from './SitePreferences';

export function Footer() {
  const isHome = usePathname() === '/';
  const author = safeExternalLinkProps(SITE_META.author.githubUrl);
  const repository = safeExternalLinkProps(SITE_META.repo);

  return (
    <PushpinTearFooter
      sheet={
        <div className="tpf-inner">
          <div className="tpf-top">
            <div className="tpf-tools">
              <button type="button" aria-label="Back to top" title="Back to top" onClick={() => {
                const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
                window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
              }}>
                <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 15V5m-4 4 4-4 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <a {...repository} aria-label="SnapDrop on GitHub" title="SnapDrop on GitHub">
                <svg width="17" height="17" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.23.48-2.7-.95-2.7-.95-.36-.92-.89-1.16-.89-1.16-.72-.49.06-.48.06-.48.8.05 1.22.82 1.22.82.71 1.22 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.96 0-.88.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.66 7.66 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.08-1.87 3.75-3.65 3.95.29.25.54.74.54 1.48v2.19c0 .21.14.46.55.38A8 8 0 0 0 8 0Z" />
                </svg>
              </a>
            </div>
            <Link href="/" className="tpf-logo" aria-label="SnapDrop home">
              <Image unoptimized src={WEBSITE_LOGO} width={34} height={34} alt={SITE_META.logo.alt} />
            </Link>
            <Link className="tpf-contact" href={isHome ? "#contact" : "/#contact"}>Contact</Link>
          </div>

          <div className="tpf-content">
            <div className="tpf-grid">
              <div className="tpf-summary">
                <strong>{SITE_META.tagline}</strong>
                <p>{SITE_META.shortDescription}</p>
                <span className="meta-pill">v{SITE_META.version}</span>
                <div style={{ marginTop: '0.85rem', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <a
                    href="https://sitepatent.com/?utm_source=sdrop.org&utm_medium=badge"
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    style={{ display: 'inline-block' }}
                  >
                    <img
                      src="/sitepatent-badge.svg"
                      alt="Featured on SitePatent"
                      width={212}
                      height={54}
                      style={{ display: 'block', width: 'auto', height: '54px' }}
                    />
                  </a>
                  <a
                    href="https://shipx.live/products/snapdrop?ref=badge"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <img
                      src="https://shipx.live/api/badge/snapdrop"
                      alt="Featured on ShipX"
                      width={176}
                      height={54}
                      loading="lazy"
                      style={{ display: 'block' }}
                    />
                  </a>
                </div>
              </div>
              {FOOTER_COLUMNS.map(column => (
                <nav key={column.title} className="tpf-column" aria-label={column.title}>
                  <h2>{column.title}</h2>
                  <ul>
                    {column.links.map(link => (
                      <li key={link.label}>
                        {link.href === '/install' && link.label === 'Install'
                          ? <BrowserInstallLink fallback="Install" keepLabel icon={false} />
                          : 'external' in link && link.external
                          ? <a {...safeExternalLinkProps(link.href)}>{link.label}</a>
                          : <Link href={link.href}>{link.label}</Link>}
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>
        </div>
      }
      paper={
        <div className="tpf-inner">
          <Link href="/" className="tpf-word" aria-label="SnapDrop home">
            <svg viewBox="0 0 1152 245" aria-hidden="true">
              <text x="5" y="195" textLength="1142" lengthAdjust="spacingAndGlyphs">{SITE_META.name}</text>
            </svg>
          </Link>
          <div className="tpf-print">
            <span>© 2026 {SITE_META.name}</span>
            <nav aria-label="Legal">
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
              <CookieSettingsButton />
            </nav>
            <span>Made with love and passion by <a {...author}>{SITE_META.author.name}</a></span>
          </div>
        </div>
      }
    />
  );
}
