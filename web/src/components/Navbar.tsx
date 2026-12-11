'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { FEATURES, NAV_LINKS, SITE_META } from '@/config/site';
import { ProductIcon, type ProductIconName } from './ProductIcon';

const homeSections: Record<string, string> = {
  '/features': 'features',
  '/journey': 'journey',
  '/roadmap': 'next',
  '/faq': 'faq',
};
const featureLabels: Record<string, string> = {
  capture: 'Screenshot editing',
  voiceover: 'Voice notes',
  'screen-recording': 'Screen recording',
  drive: 'Google Drive saves',
  browsers: 'Supported browsers',
  'ai-annotations': 'AI suggestions',
};

type Browser = 'Chrome' | 'Firefox';
type StoreLinks = Partial<Record<Browser, string | null>>;

function FeaturesNav({ active, onNavigate }: { active?: 'page' | 'location'; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const close = () => { setOpen(false); onNavigate(); };

  return (
    <div ref={root} className="nav-item nav-feature" data-active={active} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <Link className="nav-link" href="/features" aria-current={active} onClick={close}>Features</Link>
      <button ref={trigger} className="nav-disclosure" type="button" aria-label="Browse features"
        aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <ul id={id} className="nav-features-menu" hidden={!open}>
        {FEATURES.map(feature => (
          <li key={feature.id}>
            <Link href={`/features#${feature.id}`} onClick={close}>
              <span className="product-icon"><ProductIcon name={feature.id as ProductIconName} /></span>
              {featureLabels[feature.id]}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Navbar({ stores }: { stores: StoreLinks }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [section, setSection] = useState('');
  const [browser, setBrowser] = useState<Browser>();
  const header = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const ua = navigator.userAgent;
    if (/Firefox\//.test(ua)) setBrowser('Firefox');
    else if (/Chrome\//.test(ua) && !/Edg\/|OPR\/|Vivaldi\/|Ulaa\/|Android/.test(ua)
      && !('brave' in navigator)) setBrowser('Chrome');
  }, []);

  useEffect(() => {
    let frame = 0;
    const targets = pathname === '/' ? Object.values(homeSections)
      .map(id => document.getElementById(id)).filter(node => node !== null) : [];

    const sync = () => {
      frame = 0;
      const top = window.scrollY;
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      header.current?.toggleAttribute('data-scrolled', top > 8);
      header.current?.style.setProperty('--nav-progress', String(distance > 0 ? Math.min(1, Math.max(0, top / distance)) : 0));
      const anchor = Math.min(window.innerHeight * 0.4, 280);
      const current = targets.find(target => {
        const bounds = target.getBoundingClientRect();
        return bounds.top <= anchor && bounds.bottom > anchor;
      });
      setSection(current?.id ?? '');
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    sync();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuToggle.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  function showPill(target?: HTMLElement | null) {
    const group = track.current;
    if (!group) return;
    const active = target || group.querySelector<HTMLElement>('[data-active]');
    group.style.setProperty('--pill-opacity', active ? '1' : '0');
    if (!active) return;
    group.style.setProperty('--pill-x', active.offsetLeft + 'px');
    group.style.setProperty('--pill-width', active.offsetWidth + 'px');
  }

  useEffect(() => {
    showPill();
    const sync = () => showPill();
    const observer = new ResizeObserver(sync);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, [pathname, section]);

  const closeMenu = () => setMenuOpen(false);
  const entries = () => NAV_LINKS.map(item => {
    const active = pathname === item.href || pathname.startsWith(item.href + '/') ? 'page'
      : pathname === '/' && section && section === homeSections[item.href] ? 'location' : undefined;
    return item.href === '/features'
      ? <FeaturesNav key={item.href} active={active} onNavigate={closeMenu} />
      : <div key={item.href} className="nav-item" data-active={active}>
          <Link href={item.href} className="nav-link" aria-current={active} onClick={closeMenu}>{item.label}</Link>
        </div>;
  });

  const storeUrl = browser ? stores[browser] : null;
  const label = browser ? (storeUrl ? `Add to ${browser}` : `Get for ${browser}`) : `Get ${SITE_META.name}`;
  const cta = () => storeUrl
    ? <a href={storeUrl} className="nav-cta" onClick={closeMenu}>{label} <span aria-hidden="true">↗</span></a>
    : <Link href="/install" className="nav-cta" onClick={closeMenu}>{label} <span aria-hidden="true">↘</span></Link>;

  return (
    <header className="site-header" ref={header}>
      <div className="header-inner">
        <Link className="wordmark" href="/" aria-label={`${SITE_META.name} home`} onClick={closeMenu}>
          <Image className="brand-mark" src={SITE_META.logo.svgPath} width="32" height="32" alt={SITE_META.logo.alt} loading="eager" />
          {SITE_META.name}
        </Link>

        <nav className="nav-desktop" aria-label="Primary">
          <div className="nav-track" ref={track}
            onPointerOver={event => showPill((event.target as HTMLElement).closest<HTMLElement>('.nav-item'))}
            onPointerLeave={() => showPill()}
            onFocus={event => showPill(event.target.closest<HTMLElement>('.nav-item'))}
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) showPill(); }}>
            <span className="nav-sliding-pill" aria-hidden="true" />
            {entries()}
          </div>
          {cta()}
        </nav>

        <button ref={menuToggle} type="button" className="nav-toggle" aria-expanded={menuOpen}
          aria-controls="mobile-primary-nav" onClick={() => setMenuOpen(value => !value)}>
          {menuOpen ? 'Close ✕' : 'Menu ☰'}
        </button>
        <div className="nav-progress-track" aria-hidden="true"><div className="nav-progress" /></div>
      </div>

      <nav id="mobile-primary-nav" className="nav-mobile-panel" data-open={menuOpen} aria-label="Mobile navigation">
        <div className="nav-mobile-list">{entries()}{cta()}</div>
      </nav>
    </header>
  );
}
