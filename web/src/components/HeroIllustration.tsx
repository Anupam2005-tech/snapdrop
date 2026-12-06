export function HeroIllustration() {
  return (
    <figure
      className="hero-figure"
      aria-label="Illustration of a screenshot saved as a WebP file in snapdrop/photos"
    >
      <div className="window">
        <div className="chrome">
          <b aria-hidden="true">● ● ●</b>
          <span>Capture.webp</span>
        </div>
        <div className="poster">
          <i aria-hidden="true" />
          <strong>
            SNAP
            <br />
            SHOT.
          </strong>
        </div>
      </div>
      <figcaption className="hero-figcaption">↳ snapdrop/photos</figcaption>
    </figure>
  );
}

