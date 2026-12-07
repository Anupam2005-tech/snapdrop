import { Reveal } from './Reveal';
import Link from 'next/link';
import { FOOTER_COLUMNS, SITE_META } from '@/lib/site-config';
import { safeExternalLinkProps } from '@/lib/security';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-orbit" aria-hidden="true" /><div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link className="wordmark" href="/">
              <img className="brand-mark" src="/icon.svg" width="32" height="32" alt="" /> {SITE_META.name}
            </Link>
            <p>{SITE_META.shortDescription}</p>
            <span className="meta-pill">
              v{SITE_META.version} · Chrome · Edge · Opera · Ulaa · Brave · Firefox
            </span>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="footer-col">
              <h3>{col.title}</h3>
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
          <Reveal><Link className="button footer-report" href="/report">Report a bug ↗</Link></Reveal>
          <span>© 2026 {SITE_META.name}</span>
          <p className="footer-credit">Made with love and passion by <strong>Anupam</strong>.</p>
        </div>
      </div>
    </footer>
  );
}
