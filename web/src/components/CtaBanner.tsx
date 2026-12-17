import { BrowserInstallLink } from '@/components/BrowserInstall';
import Link from 'next/link';

interface CtaBannerProps {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
  arrow?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export function CtaBanner({
  title = 'Ready to drop your first screenshot?',
  description = 'Install SnapDrop in a supported browser. Sign in to capture and choose where to save.',
  primaryLabel = 'Install SnapDrop',
  primaryHref = '/install',
  arrow,
  secondaryLabel = 'Set up Google Drive',
  secondaryHref = '/docs/oauth',
}: CtaBannerProps) {
  return (
    <section className="section-block section-divider" aria-label="Call to action">
      <div className="cta-banner">
        <div>
          <h2>{title === 'Ready to drop your first screenshot?' ? <>Ready to drop your first <em className="accent">screenshot?</em></> : title}</h2>
          <p className="section-lead">{description}</p>
        </div>
        <div className="button-row" style={{ marginTop: 0 }}>
          {primaryHref === '/install' ? <BrowserInstallLink className="button" fallback={primaryLabel} arrow={arrow} /> : <Link href={primaryHref} className="button">
            {primaryLabel} <span aria-hidden="true">{arrow ?? '↘'}</span>
          </Link>}
          <Link href={secondaryHref} className="button-secondary">
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}

