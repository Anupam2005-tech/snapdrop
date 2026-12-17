'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Listing = { name: string; storeUrl: string | null };
const InstallContext = createContext<{ browser?: string; storeUrl?: string | null }>({});

export function BrowserInstallProvider({ listings, children }: { listings: Listing[]; children: ReactNode }) {
  const [browser, setBrowser] = useState<string>();
  useEffect(() => {
    let cancelled = false;
    async function detect() {
      const ua = navigator.userAgent;
      if (/Android|iPhone|iPad|iPod/.test(ua)) return;
      const agent = navigator as Navigator & {
        brave?: { isBrave: () => Promise<boolean> };
        userAgentData?: { brands: { brand: string }[] };
      };
      const brands = agent.userAgentData?.brands.map(({ brand }) => brand) ?? [];
      const detected =
        /Ulaa\//i.test(ua) || brands.includes('Ulaa') ? 'Ulaa'
        : /OPR\/|Opera\//i.test(ua) || brands.includes('Opera') ? 'Opera'
        : /Edg\//.test(ua) || brands.includes('Microsoft Edge') ? 'Edge'
        : /Firefox\//.test(ua) ? 'Firefox'
        : brands.includes('Brave') || await agent.brave?.isBrave().catch(() => false) ? 'Brave'
        : /Chrome\//.test(ua) && !/Vivaldi\/|SamsungBrowser\//.test(ua) ? 'Chrome'
        : undefined;
      if (!cancelled) setBrowser(detected);
    }
    void detect();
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
