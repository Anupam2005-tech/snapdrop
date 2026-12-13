import { ProductIcon, type ProductIconName } from './ProductIcon';

export function ArtworkTile({ icon }: { icon: ProductIconName }) {
  return <span className="artwork-tile" aria-hidden="true"><ProductIcon name={icon} /></span>;
}

export function HomeArtwork({ icon }: { icon: ProductIconName }) {
  return (
    <div className="home-artwork" data-icon={icon} aria-hidden="true">
      <div className="artwork-grid" />
      <ArtworkTile icon={icon} />
      <span className="artwork-detail"><i /><i /><i /></span>
    </div>
  );
}
