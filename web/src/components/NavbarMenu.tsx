'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import './navbar.css';
import { BrowserInstallLink } from './BrowserInstall';

const items = [
  { label: 'Features', id: 'features' },
  { label: 'Our Journey', id: 'journey' },
  { label: 'Roadmap', id: 'next' },
  { label: 'FAQ', id: 'faq' },
] as const;

function StarLink({ repo, compact = false, onClick }: { repo: string; compact?: boolean; onClick?: () => void }) {
  return (
    <a className={compact ? "sd-star sd-star-compact" : "sd-star"} href={repo} onClick={onClick} target="_blank" rel="noopener noreferrer"
      aria-label={compact ? "Star SnapDrop on GitHub" : "Star us on GitHub"}>
      <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
        <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.49c-2.23.49-2.7-.95-2.7-.95-.36-.92-.89-1.16-.89-1.16-.73-.5.06-.49.06-.49.8.06 1.22.82 1.22.82.72 1.22 1.88.87 2.34.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.58.82-2.14-.08-.2-.35-1.01.08-2.11 0 0 .67-.21 2.2.82a7.66 7.66 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.43 1.1.16 1.91.08 2.11.51.56.82 1.27.82 2.14 0 3.07-1.87 3.75-3.65 3.95.29.25.54.74.54 1.49l-.01 2.19c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
      </svg>
      {!compact && 'Star us'}
    </a>
  );
}

function InstallLink({ onClick }: { onClick?: () => void }) {
  return <BrowserInstallLink keepLabel className="nav-cta sd-nav-install" onClick={onClick} icon={
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h10m-4-4 4 4-4 4" />
    </svg>
  } />;
}

export function NavbarMenu({ repo, logo }: { repo: string; logo: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const wordmark = useRef<HTMLAnchorElement>(null);
  const panel = useRef<HTMLElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const sectionTarget = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const compact = scrolled || open;

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      const belowTop = window.scrollY >= 24;
      const active = document.activeElement;
      if (shell.current?.getAttribute('aria-modal') !== 'true') {
        const leavingCluster = !belowTop && active?.closest('.sd-nav-cluster');
        const leavingTop = belowTop && active?.closest('.sd-nav-frame');
        if (leavingCluster || leavingTop) {
          requestAnimationFrame(() => {
            const target = leavingCluster ? wordmark.current : toggle.current;
            if (document.activeElement === active || document.activeElement === document.body) {
              target?.focus({ preventScroll: true });
            }
          });
        }
      }
      setScrolled(belowTop);
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pageshow', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pageshow', schedule);
    };
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const lockedScroll = window.scrollY;
    const { overflow, scrollbarGutter, scrollBehavior } = root.style;
    root.style.scrollBehavior = 'auto';
    window.scrollTo({ top: lockedScroll, behavior: 'instant' });
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable';
    root.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); toggle.current?.focus({ preventScroll: true }); setOpen(false); }
      if (event.key !== 'Tab') return;
      const first = shell.current?.querySelector<HTMLAnchorElement>('.sd-nav-cluster a');
      const last = Array.from(panel.current?.querySelectorAll('a[href]') ?? []).at(-1) as HTMLElement | undefined;
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus({ preventScroll: true }); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus({ preventScroll: true }); }
    }
    function onFocus(event: FocusEvent) {
      if (!shell.current?.contains(event.target as Node)) toggle.current?.focus({ preventScroll: true });
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      root.style.overflow = overflow;
      root.style.scrollbarGutter = scrollbarGutter;
      root.style.scrollBehavior = scrollBehavior;
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
      const destination = sectionTarget.current;
      sectionTarget.current = null;
      requestAnimationFrame(() => {
        if (location.pathname !== pathname || shell.current?.getAttribute('aria-modal') === 'true') return;
        (lockedScroll < 24 ? wordmark.current : toggle.current)?.focus({ preventScroll: true });
        if (destination) {
          scrollToSection(destination);
        } else {
          window.scrollTo({ top: lockedScroll, behavior: 'instant' });
        }
      });
    };
  }, [open, pathname]);

  function scrollToSection(destination: HTMLElement) {
    history.pushState(null, '', '#' + destination.id);
    destination.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const destination = pathname === '/' ? document.getElementById(id) : null;
    if (!destination) {
      setOpen(false);
      return;
    }
    event.preventDefault();
    if (open) {
      sectionTarget.current = destination;
      setOpen(false);
    } else {
      scrollToSection(destination);
    }
  }

  function navigateHome(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || pathname !== '/') return;
    event.preventDefault();
    if (location.hash) history.pushState(null, '', '/');
    window.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return (
    <header className="sd-header" data-compact={compact} data-menu={open}>
      <div className="sd-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
      <div ref={shell} className="sd-nav-shell" role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined} aria-label={open ? 'SnapDrop menu' : undefined}>
        <nav className="sd-nav-frame" aria-label="SnapDrop" inert={compact}>
          <Link ref={wordmark} className="sd-nav-logo" href="/" aria-label="SnapDrop home" onClick={navigateHome}>
            <Image unoptimized src={logo} alt="" width={32} height={32} /><span>SnapDrop</span>
          </Link>
          <ul className="sd-nav-center">
            {items.map(({ label, id }) => (
              <li key={id}>
                <Link href={'/#' + id} onClick={event => navigate(event, id)}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="sd-nav-top-actions">
            <div className="sd-nav-top-star"><StarLink repo={repo} /></div>
            <div className="sd-nav-top-install"><InstallLink /></div>
          </div>
        </nav>
        <div className="sd-nav-cluster" inert={!compact}>
          <StarLink repo={repo} compact onClick={open ? () => setOpen(false) : undefined} />
          <button ref={toggle} type="button" className="sd-hamburger"
            aria-label={open ? 'Close menu' : 'Open menu'} aria-controls="snapdrop-menu" aria-expanded={open}
            onClick={() => setOpen(value => !value)}>
            <span /><span /><span />
          </button>
        </div>
        <nav ref={panel} className="sd-menu" id="snapdrop-menu" aria-label="Primary" inert={!open}>
          <ol>
            {items.map(({ label, id }, index) => (
              <li key={id} style={{ transitionDelay: open ? `${80 + index * 45}ms` : '0ms' }}>
                <Link href={'/#' + id} onClick={event => navigate(event, id)}>
                  <span aria-hidden="true">0{index + 1}</span>
                  <strong>{label === 'Our Journey' ? <>Our <em>Journey</em></> : <em>{label}</em>}</strong>
                </Link>
              </li>
            ))}
          </ol>
          <div className="sd-menu-footer">
            <InstallLink onClick={() => setOpen(false)} />
            <StarLink repo={repo} onClick={() => setOpen(false)} />
          </div>
        </nav>
      </div>
    </header>
  );
}
