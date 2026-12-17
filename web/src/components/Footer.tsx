'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import PushpinTearFooter from '@/components/ui/pushpin-tear-footer';
import { FooterContact } from '@/components/FooterContact';
import { FOOTER_COLUMNS, SITE_META } from '@/config/site';
import { safeExternalLinkProps } from '@/lib/security';

export function Footer() {
  const isHome = usePathname() === '/';
  const author = safeExternalLinkProps(SITE_META.author.githubUrl);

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
            </div>
            <Link href="/" className="tpf-logo" aria-label="SnapDrop home">
              <Image src={SITE_META.logo.svgPath} width={34} height={34} alt={SITE_META.logo.alt} />
            </Link>
            <Link className="tpf-contact" href={isHome ? "#contact" : "/#contact"}>Contact</Link>
          </div>

          <div className="tpf-content">
            <div className="tpf-grid">
              <div className="tpf-summary">
                <strong>{SITE_META.tagline}</strong>
                <p>{SITE_META.shortDescription}</p>
                <span className="meta-pill">v{SITE_META.version}</span>
                <div style={{ marginTop: '0.85rem' }}>
                  <a
                    href="https://sitepatent.com/?utm_source=sdrop.org&utm_medium=badge"
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                  >
                    <img
                      src="https://sitepatent.com/api/badge?style=classic"
                      alt="Check it out"
                      height={54}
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
                        {'external' in link && link.external
                          ? <a {...safeExternalLinkProps(link.href)}>{link.label}</a>
                          : <Link href={link.href}>{link.label}</Link>}
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
            {isHome && <FooterContact />}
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
            </nav>
            <span>Made with love and passion by <a {...author}>{SITE_META.author.name}</a></span>
          </div>
        </div>
      }
    />
  );
}
