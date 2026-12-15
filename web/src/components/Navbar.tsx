import { SITE_META } from '@/config/site';
import { NavbarMenu } from './NavbarMenu';

export async function Navbar() {
  return <NavbarMenu repo={SITE_META.repo} logo={SITE_META.logo.svgPath} />;
}
