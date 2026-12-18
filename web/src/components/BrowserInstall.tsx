'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Listing = { name: string; storeUrl: string | null };
const InstallContext = createContext<{ browser?: string; storeUrl?: string | null }>({});

type BrowserNavigator = Navigator & {
  brave?: { isBrave: () => Promise<boolean> };
  userAgentData?: { mobile?: boolean; brands: { brand: string }[] };
};

async function detectBrowser(agent: BrowserNavigator) {
  const ua = agent.userAgent;
  if (agent.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(ua)
    || (/Macintosh/.test(ua) && agent.maxTouchPoints > 1)) return undefined;

  const brands = agent.userAgentData?.brands.map(({ brand }) => brand.toLowerCase()) ?? [];
  if (/Edg\//i.test(ua) || brands.includes('microsoft edge')) return 'Edge';
  if (/Firefox\//i.test(ua)) return 'Firefox';
  if (/Ulaa\//i.test(ua) || brands.includes('ulaa')) return 'Ulaa';
  if (/\b(?:OPR|Opera|Vivaldi|SamsungBrowser|YaBrowser)\//i.test(ua) || brands.includes('opera')) return undefined;
  if (brands.includes('brave') || await agent.brave?.isBrave().catch(() => false)) return 'Brave';
  if (/Chrome\//i.test(ua) || brands.includes('google chrome')) return 'Chrome';
  return undefined;
}

export function BrowserInstallProvider({ listings, children }: { listings: Listing[]; children: ReactNode }) {
  const [browser, setBrowser] = useState<string>();
  useEffect(() => {
    let cancelled = false;
    void detectBrowser(navigator).then(detected => {
      if (!cancelled) setBrowser(detected);
    });
    return () => { cancelled = true; };
  }, []);
  return <InstallContext.Provider value={{ browser, storeUrl: listings.find(item => item.name === browser)?.storeUrl }}>
    {children}
  </InstallContext.Provider>;
}

export function BrowserInstallLink({
  className, fallback = 'Get SnapDrop', fallbackHref = '/install', onClick, arrow, icon, keepLabel,
}: {
  className?: string; fallback?: string; fallbackHref?: string; onClick?: () => void;
  arrow?: string; icon?: ReactNode; keepLabel?: boolean;
}) {
  const { browser, storeUrl } = useContext(InstallContext);
  const indicator = icon ?? <span aria-hidden="true">{arrow ?? (storeUrl ? '↗' : '↘')}</span>;
  const tracking = {
    'data-install-destination': storeUrl ? 'store' : 'instructions',
    'data-install-browser': browser ?? 'unknown',
  };
  if (storeUrl) return (
    <a href={storeUrl} className={className} onClick={onClick} {...tracking}>
      {keepLabel ? fallback : `Add to ${browser}`} {indicator}
    </a>
  );
  return (
    <Link href={fallbackHref} className={className} onClick={onClick} {...tracking}>
      {fallback} {indicator}
    </Link>
  );
}
