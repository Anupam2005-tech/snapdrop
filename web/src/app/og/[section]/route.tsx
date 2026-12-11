import { PAGES } from '@/config/site';
import { renderSocialImage } from '@/lib/social-image';

const sections = Object.values(PAGES).filter(({ image }) => image !== 'home');

export function generateStaticParams() {
  return sections.map(({ image }) => ({ section: image }));
}

export const dynamicParams = false;

export async function GET(_: Request, { params }: RouteContext<'/og/[section]'>) {
  const { section } = await params;
  const page = sections.find(({ image }) => image === section);
  return page ? renderSocialImage(page.title, page.description) : new Response(null, { status: 404 });
}
