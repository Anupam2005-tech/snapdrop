'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { PAGES, SITE_URL } from '@/config/site';
import { useSitePreferences } from './SitePreferences';

const measurementId = 'G-92NERBPSC5';
const disableFlag = `ga-disable-${measurementId}` as const;

export function WebsiteAnalytics() {
  const pathname = usePathname();
  const { analytics } = useSitePreferences();
  const track = useRef<(...args: unknown[]) => void>(null);
  const previousPage = useRef('');

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || location.origin !== new URL(SITE_URL).origin
      || !pathname || !Object.hasOwn(PAGES, pathname)) return;

    const analyticsWindow = window as Window & { dataLayer?: unknown[]; [disableFlag]?: boolean };
    analyticsWindow[disableFlag] = !analytics;
    if (!analytics) {
      if (track.current) {
        for (const name of ['_ga', '_ga_92NERBPSC5']) {
          document.cookie = `${name}=; Max-Age=0; Path=/; Secure; SameSite=Lax`;
        }
        previousPage.current = '';
      }
      return;
    }

    const page = location.origin + pathname;
    if (page === previousPage.current) return;

    if (!track.current) {
      const dataLayer = analyticsWindow.dataLayer ??= [];
      function gtag(..._args: unknown[]) {
        dataLayer.push(arguments);
      }

      gtag('consent', 'default', {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      gtag('js', new Date());
      gtag('config', measurementId, {
        send_page_view: false,
        cookie_domain: 'none',
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: page,
      });
      track.current = gtag;

      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.append(script);
    }

    track.current('event', 'page_view', {
      page_location: page,
      page_title: PAGES[pathname as keyof typeof PAGES].title,
      page_referrer: previousPage.current || (document.referrer ? new URL(document.referrer).origin : ''),
    });
    previousPage.current = page;
  }, [analytics, pathname]);

  useEffect(() => {
    if (!analytics) return;
    const onInstallClick = (event: MouseEvent) => {
      if (event.type === 'auxclick' && event.button !== 1) return;
      const link = event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('a[data-install-destination]')
        : null;
      if (!link || !track.current) return;
      track.current('event', 'install_click', {
        destination_type: link.dataset.installDestination,
        browser_name: link.dataset.installBrowser,
        page_path: location.pathname,
      });
    };

    document.addEventListener('click', onInstallClick, true);
    document.addEventListener('auxclick', onInstallClick, true);
    return () => {
      document.removeEventListener('click', onInstallClick, true);
      document.removeEventListener('auxclick', onInstallClick, true);
    };
  }, [analytics]);

  return null;
}
