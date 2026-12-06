export function HeroIllustration() {
  return (
    <figure
      className="hero-figure"
      aria-label="Illustration of a screenshot saved privately to Google Drive"
    >
      <div className="window">
        <div className="chrome">
          <span className="preview-brand"><img src="/icon.svg" alt="" width="25" height="25" /> SnapDrop</span>
          <span>capture.webp</span>
        </div>
        <div className="poster">
          <div className="preview-art" aria-hidden="true">
            <img src="/icon.svg" alt="" width="160" height="160" />
          </div>
          <div className="preview-result">
            <strong>Saved to Drive</strong>
            <span>Private</span>
          </div>
        </div>
      </div>
      <figcaption className="hero-figcaption">↳ snapdrop/photos</figcaption>
    </figure>
  );
}

