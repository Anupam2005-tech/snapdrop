import { SITE_META } from '@/config/site';
import { WEBSITE_LOGO } from '@/config/assets';
import { NavbarMenu } from './NavbarMenu';

export async function Navbar() {
  return <NavbarMenu repo={SITE_META.repo} logo={WEBSITE_LOGO} />;
}
