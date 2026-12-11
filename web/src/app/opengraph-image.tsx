import { SITE_META } from '@/config/site';
import { renderSocialImage } from '@/lib/social-image';

export const alt = SITE_META.homeTitle;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return renderSocialImage(SITE_META.tagline, SITE_META.shortDescription);
}
