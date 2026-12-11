import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="section-block">
      <div className="callout-box tone-lilac">
        <span className="card-badge">404 · PAGE NOT FOUND</span>
        <h1 className="page-title" style={{ marginTop: '0.5rem' }}>
          Missed the drop.
        </h1>
        <p className="section-lead">
          That route does not exist on SnapDrop. Jump back to the homepage or
          open the installation guide for your browser.
        </p>
        <div className="button-row">
          <Link href="/" className="button">
            Back to Home <span aria-hidden="true">↘</span>
          </Link>
          <Link href="/install" className="button-secondary">
            Install Guide
          </Link>
        </div>
      </div>
    </section>
  );
}

