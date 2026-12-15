import { SITE_META } from '@/config/site';
import { NavbarMenu } from './NavbarMenu';

async function readStars() {
  const repo = new URL(SITE_META.repo).pathname.replace(/^\//, '');
  try {
    const response = await fetch('https://api.github.com/repos/' + repo, {
      headers: { Accept: 'application/vnd.github+json' },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(2200),
    });
    if (!response.ok) return null;
    const { stargazers_count } = await response.json();
    return Number.isSafeInteger(stargazers_count) && stargazers_count >= 0 ? Number(stargazers_count) : null;
  } catch {
    return null;
  }
}

export async function Navbar() {
  return <NavbarMenu count={await readStars()} repo={SITE_META.repo} logo={SITE_META.logo.svgPath} />;
}
