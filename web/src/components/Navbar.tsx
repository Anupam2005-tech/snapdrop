'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { NAV_LINKS, SITE_META } from '@/config/site';

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sync = () => header.current?.toggleAttribute('data-scrolled', window.scrollY > 8);
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, []);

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

  return (
    <header className="site-header" ref={header}>
      <div className="header-inner">
        <Link
          className="wordmark"
          href="/"
          aria-label={`${SITE_META.name} home`}
          onClick={() => setMenuOpen(false)}
        >
          <Image
            className="brand-mark"
            src={SITE_META.logo.svgPath}
            width="32"
            height="32"
            alt={SITE_META.logo.alt}
            loading="eager"
          />{' '}
          {SITE_META.name}
        </Link>

        <nav className="nav-desktop" aria-label="Primary">
          {NAV_LINKS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== '/' &&
                !item.href.startsWith('/#') &&
                pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
          <Link href="/install" className="nav-cta">
            Get {SITE_META.name} <span aria-hidden="true">↘</span>
          </Link>
        </nav>

        <button
          ref={menuToggle}
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-primary-nav"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? 'Close ✕' : 'Menu ☰'}
        </button>
      </div>

      <nav
        id="mobile-primary-nav"
        className="nav-mobile-panel"
        data-open={menuOpen}
        aria-label="Mobile navigation"
      >
        <div className="nav-mobile-list">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={active ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/install"
            className="nav-cta"
            onClick={() => setMenuOpen(false)}
          >
            Get {SITE_META.name} <span aria-hidden="true">↘</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
