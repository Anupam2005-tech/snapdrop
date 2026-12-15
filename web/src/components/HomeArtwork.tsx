import { Files } from '@/components/ui/isometric/files';
import { Keys } from '@/components/ui/isometric/keys';
import { Laptop } from '@/components/ui/isometric/laptop';
import { Nodes } from '@/components/ui/isometric/nodes';
import { Skyline } from '@/components/ui/isometric/skyline';
import { Stack } from '@/components/ui/isometric/stack';
import { Steps } from '@/components/ui/isometric/steps';
import type { ProductIconName } from './ProductIcon';

const scenes: Partial<Record<ProductIconName, typeof Stack>> = {
  'ai-annotations': Nodes,
  annotate: Stack,
  capture: Laptop,
  drive: Files,
  key: Keys,
  'screen-recording': Skyline,
  trim: Steps,
  voiceover: Nodes,
};

function Artwork({ icon }: { icon: ProductIconName }) {
  const Scene = scenes[icon] ?? Stack;
  return <Scene className="artwork-figure" aria-hidden="true" />;
}

export function ArtworkTile({ icon }: { icon: ProductIconName }) {
  return <div className="artwork-tile"><Artwork icon={icon} /></div>;
}

export function HomeArtwork({ icon }: { icon: ProductIconName }) {
  return (
    <div className="home-artwork" data-icon={icon} aria-hidden="true">
      <Artwork icon={icon} />
    </div>
  );
}
