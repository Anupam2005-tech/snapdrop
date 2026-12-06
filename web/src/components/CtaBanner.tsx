import Link from 'next/link';

interface CtaBannerProps {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export function CtaBanner({
  title = 'Ready to drop your first screenshot?',
  description = 'Install SnapDrop in under two minutes, connect Google Drive via OAuth 2.0, and copy your first shareable link.',
  primaryLabel = 'Install SnapDrop',
  primaryHref = '/install',
  secondaryLabel = 'OAuth Setup Guide',
  secondaryHref = '/docs/oauth',
}: CtaBannerProps) {
  return (
    <section className="section-block section-divider" aria-label="Call to action">
      <div className="cta-banner">
        <div>
          <h2>{title}</h2>
          <p className="section-lead">{description}</p>
        </div>
        <div className="button-row" style={{ marginTop: 0 }}>
          <Link href={primaryHref} className="button">
            {primaryLabel} <span aria-hidden="true">↘</span>
          </Link>
          <Link href={secondaryHref} className="button-secondary">
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}

