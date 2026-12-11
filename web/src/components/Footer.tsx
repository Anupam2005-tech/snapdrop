'use client';

import Link from 'next/link';
import Image from 'next/image';
import { FOOTER_COLUMNS, SITE_META } from '@/config/site';
import { safeExternalLinkProps } from '@/lib/security';

export function Footer() {
  const authorLink = safeExternalLinkProps(SITE_META.author.githubUrl);

  return (
    <footer className="site-footer" onPointerMove={event => {
      if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const node = event.currentTarget;
      node.style.setProperty('--footer-x', event.clientX - node.getBoundingClientRect().left + 'px');
      node.style.setProperty('--footer-y', event.clientY - node.getBoundingClientRect().top + 'px');
      node.toggleAttribute('data-cursor', true);
    }} onPointerLeave={event => event.currentTarget.removeAttribute('data-cursor')}>
      <span className="footer-cursor" aria-hidden="true">↖ Anupam</span>
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link className="wordmark" href="/">
              <Image
                className="brand-mark"
                src={SITE_META.logo.svgPath}
                width="32"
                height="32"
                alt={SITE_META.logo.alt}
              />{' '}
              {SITE_META.name}
            </Link>
            <p>{SITE_META.tagline}</p>
            <p style={{ fontSize: '0.92rem' }}>{SITE_META.shortDescription}</p>
            <span className="meta-pill">
              v{SITE_META.version} · Chrome · Edge · Brave · Opera · Ulaa · Firefox
            </span>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="footer-col">
              <h2>{col.title}</h2>
              <ul className="footer-links">
                {col.links.map((item) => {
                  const isExternal = 'external' in item && item.external;
                  if (isExternal) {
                    const ext = safeExternalLinkProps(item.href);
                    return (
                      <li key={item.label}>
                        <a {...ext}>{item.label}</a>
                      </li>
                    );
                  }
                  return (
                    <li key={item.label}>
                      <Link href={item.href}>{item.label}</Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="footer-bottom">
          <span>
            © 2026 {SITE_META.name} ·{' '}
            <Link href="/privacy">Privacy Policy</Link> ·{' '}
            <Link href="/terms">Terms of Service</Link>
          </span>
          <span>
            {SITE_META.supportEmail ? (
              <>
                Contact:{' '}
                <a href={`mailto:${SITE_META.supportEmail}`}>{SITE_META.supportEmail}</a>{' '}
                ·{' '}
              </>
            ) : (
              <>
                <Link href="/report">Contact &amp; bug reports</Link> ·{' '}
              </>
            )}
            Made with love and passion by <a {...authorLink}>{SITE_META.author.name}</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
