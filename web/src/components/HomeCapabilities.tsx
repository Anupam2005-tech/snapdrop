'use client';

import AccordionGallery, { type AccordionGalleryItem } from '@/components/ui/accordion-gallery';
import {
  aiSuggestScene,
  browsersScene,
  driveScene,
  markupScene,
  recordScene,
  voiceWaveformScene,
  type DotScene,
} from '@/components/ui/dot-matrix-scenes';
import { FEATURES } from '@/config/site';

const scenes: Record<(typeof FEATURES)[number]['id'], { scene: DotScene; stillTime: number }> = {
  capture: { scene: markupScene, stillTime: 4.6 },
  voiceover: { scene: voiceWaveformScene, stillTime: 2.4 },
  'screen-recording': { scene: recordScene, stillTime: 12.4 },
  drive: { scene: driveScene, stillTime: 4.2 },
  browsers: { scene: browsersScene, stillTime: 0.5 },
  'ai-annotations': { scene: aiSuggestScene, stillTime: 4.5 },
};

export function HomeCapabilities() {
  const items: AccordionGalleryItem[] = FEATURES.map((feature) => ({
    id: feature.id,
    label: feature.title,
    description: feature.description,
    scene: scenes[feature.id].scene,
    reducedMotionTime: scenes[feature.id].stillTime,
  }));

  return (
    <AccordionGallery
      items={items}
      defaultIndex={0}
      expandRatio={0.68}
      trigger="click"
      height={420}
      ctaHref="/features"
      ctaLabel="Explore features"
    />
  );
}
