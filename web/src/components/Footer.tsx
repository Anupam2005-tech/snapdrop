import Link from 'next/link';
import { FOOTER_COLUMNS, SITE_META } from '@/lib/site-config';
import { safeExternalLinkProps } from '@/lib/security';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link className="wordmark" href="/">
              <span aria-hidden="true">◩</span> {SITE_META.name}
            </Link>
            <p>{SITE_META.shortDescription}</p>
            <span className="meta-pill">MV3 · v{SITE_META.version} · Private by default</span>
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
          <span>
            © 2026 {SITE_META.name}. Built for Chrome &amp; Google Drive.
          </span>
          <span>
            <Link href="/privacy">Privacy Policy</Link> ·{' '}
            <Link href="/sitemap.xml">Sitemap</Link> ·{' '}
            <Link href="/llms.txt">llms.txt</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

