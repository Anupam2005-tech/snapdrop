'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function hasScrollableAncestor(target: EventTarget | null, deltaY: number): boolean {
  let node = target instanceof Element ? target : null;
  while (node && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
      const atTop = node.scrollTop <= 0;
      const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
      if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

export function HomeScrollEffects() {
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // 1. Smooth damped wheel scrolling on desktop fine-pointer devices
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let rafId = 0;
    let lastTime = 0;
    let internalScroll = false;
    const html = document.documentElement;
    const prevScrollBehavior = html.style.scrollBehavior;

    const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const stopWheelLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      html.style.scrollBehavior = prevScrollBehavior;
    };

    const stepWheel = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.5) {
        internalScroll = true;
        window.scrollTo(0, targetY);
        currentY = targetY;
        ScrollTrigger.update();
        stopWheelLoop();
        return;
      }

      currentY += diff * (1 - Math.exp(-dt * 10.5));
      internalScroll = true;
      window.scrollTo(0, currentY);
      ScrollTrigger.update();
      rafId = requestAnimationFrame(stepWheel);
    };

    const onWheel = (event: WheelEvent) => {
      if (!finePointer || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
      if (hasScrollableAncestor(event.target, event.deltaY)) return;

      event.preventDefault();
      if (!rafId) {
        currentY = window.scrollY;
        targetY = window.scrollY;
        html.style.scrollBehavior = 'auto';
        lastTime = performance.now();
        rafId = requestAnimationFrame(stepWheel);
      }

      const delta =
        event.deltaMode === 1
          ? event.deltaY * 32
          : event.deltaMode === 2
            ? event.deltaY * window.innerHeight * 0.85
            : event.deltaY;

      targetY = Math.min(maxScroll(), Math.max(0, targetY + delta));
    };

    const onNativeScroll = () => {
      if (internalScroll) {
        internalScroll = false;
        return;
      }
      currentY = window.scrollY;
      targetY = window.scrollY;
      stopWheelLoop();
    };

    const onResize = () => {
      targetY = Math.min(maxScroll(), targetY);
      ScrollTrigger.refresh();
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    // 2. Scroll-triggered & scrubbed text/div animations across the landing page
    const ctx = gsap.context(() => {
      // Hero subtle scroll parallax
      if (document.querySelector('.snapdrop-hero')) {
        gsap.to('.snapdrop-hero .hero-copy', {
          y: -28,
          opacity: 0.72,
          ease: 'none',
          scrollTrigger: {
            trigger: '.snapdrop-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5,
          },
        });
        gsap.to('.snapdrop-hero .collab-stage', {
          y: -44,
          ease: 'none',
          scrollTrigger: {
            trigger: '.snapdrop-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5,
          },
        });
      }

      // Browser marquee band
      gsap.from('.home-browsers', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.home-browsers',
          start: 'top 90%',
          once: true,
        },
      });

      // Section headers (h2 + lead paragraph)
      gsap.utils.toArray<HTMLElement>('.home-section .section-header').forEach((header) => {
        const targets = header.querySelectorAll('h2, .section-lead');
        if (!targets.length) return;
        gsap.from(targets, {
          y: 26,
          opacity: 0,
          duration: 0.75,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: header,
            start: 'top 86%',
            once: true,
          },
        });
      });

      // How SnapDrop works rows & notes
      gsap.utils.toArray<HTMLElement>('.how-row').forEach((row) => {
        const targets = row.querySelectorAll('.how-row-copy h3, .how-row-copy p');
        if (!targets.length) return;
        gsap.from(targets, {
          y: 24,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: row,
            start: 'top 86%',
            once: true,
          },
        });
      });

      const workflowNotes = gsap.utils.toArray<HTMLElement>('.home-workflow-note');
      if (workflowNotes.length) {
        gsap.from(workflowNotes, {
          y: 18,
          opacity: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: workflowNotes[0],
            start: 'top 88%',
            once: true,
          },
        });
      }

      // Capabilities gallery
      const featuresGallery = document.querySelector('#features > :not(.reveal-block)');
      if (featuresGallery) {
        gsap.from(featuresGallery, {
          y: 34,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: featuresGallery,
            start: 'top 85%',
            once: true,
          },
        });
      }

      // Google access section
      const googleIntroItems = gsap.utils.toArray<HTMLElement>('.home-google-intro > *');
      if (googleIntroItems.length) {
        gsap.from(googleIntroItems, {
          y: 24,
          opacity: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.home-google-intro',
            start: 'top 84%',
            once: true,
          },
        });
      }

      const scopeRows = gsap.utils.toArray<HTMLElement>('.google-scope-row');
      if (scopeRows.length) {
        gsap.from(scopeRows, {
          y: 32,
          scale: 0.98,
          opacity: 0,
          duration: 0.75,
          stagger: 0.14,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.google-scope-panel',
            start: 'top 84%',
            once: true,
          },
        });
      }

      gsap.utils.toArray<HTMLElement>('.google-scope-visual img').forEach((img) => {
        gsap.fromTo(
          img,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: img.closest('.google-scope-row') || img,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          },
        );
      });

      // Roadmap & origin line
      if (document.querySelector('#next')) {
        gsap.from('#next', {
          y: 32,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '#next',
            start: 'top 85%',
            once: true,
          },
        });
      }

      if (document.querySelector('.home-origin-line')) {
        gsap.from('.home-origin-line', {
          y: 20,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.home-origin-line',
            start: 'top 90%',
            once: true,
          },
        });
      }

      // CTA banner
      if (document.querySelector('.cta-banner')) {
        gsap.from('.cta-banner', {
          y: 30,
          opacity: 0,
          duration: 0.75,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.cta-banner',
            start: 'top 86%',
            once: true,
          },
        });
      }
    });

    ScrollTrigger.refresh();

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('resize', onResize);
      stopWheelLoop();
      ctx.revert();
    };
  }, []);

  return null;
}

