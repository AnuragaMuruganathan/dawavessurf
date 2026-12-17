'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';
import Snap from 'lenis/snap';
import { gsap, ScrollTrigger, reduced } from '@/lib/motion';

const headerH = () => document.querySelector('.header')?.offsetHeight || 72;

/* Smooth scrolling, section snapping on large screens, and in-page links. */
export default function Scroll() {
  useEffect(() => {
    const still = reduced();
    const lenis = still ? null : new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
    let snap;
    let removers = [];
    const tick = (t) => lenis?.raf(t * 1000);

    const points = () => {
      removers.forEach((r) => r());
      removers = [];
      snap?.destroy();
      snap = null;
      if (!lenis || !window.matchMedia('(min-width: 1024px) and (min-height: 620px)').matches) return;
      snap = new Snap(lenis, { type: 'proximity', distanceThreshold: '48%', debounce: 260, duration: 0.9, easing: (x) => 1 - Math.pow(1 - x, 4) });
      const h = headerH();
      document.querySelectorAll('[data-panel]').forEach((el) => {
        const top = el.getBoundingClientRect().top + window.scrollY - h;
        const n = Number(el.dataset.steps || 1);
        const room = el.offsetHeight - (window.innerHeight - h);
        for (let i = 0; i < n; i++) removers.push(snap.add(Math.round(top + (n > 1 ? (room * i) / (n - 1) : 0))));
      });
    };

    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const go = (hash, immediate) => {
      const el = hash === '#main' ? document.querySelector('#home') : document.querySelector(hash);
      if (!el) return;
      const y = el.getBoundingClientRect().top + window.scrollY - headerH();
      if (lenis) lenis.scrollTo(y, { duration: 1.25, immediate, force: true, easing: (x) => 1 - Math.pow(1 - x, 4) });
      else window.scrollTo(0, y);
    };
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const hash = a.getAttribute('href');
      history.pushState(null, '', hash);
      go(hash);
      const t = document.querySelector(hash);
      if (t) {
        t.setAttribute('tabindex', '-1');
        t.focus({ preventScroll: true });
      }
    };
    const onPop = () => go(location.hash || '#home', true);
    const onTo = (e) => (lenis ? lenis.scrollTo(e.detail, { duration: 1.1, force: true }) : window.scrollTo(0, e.detail));
    const onLock = (e) => (e.detail ? lenis?.stop() : lenis?.start());
    const onFocus = (e) => {
      // keyboard users tabbing between panels land on the whole panel
      if (!e.target.matches?.(':focus-visible')) return;
      const p = e.target.closest?.('[data-panel]');
      if (p && !p.dataset.steps && p.id && p.offsetHeight <= window.innerHeight) go('#' + p.id);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('focusin', onFocus);
    window.addEventListener('popstate', onPop);
    window.addEventListener('dw:lock', onLock);
    window.addEventListener('dw:to', onTo);

    let w = window.innerWidth;
    let h0 = window.innerHeight;
    let rt;
    const onResize = () => {
      if (window.innerWidth === w && Math.abs(window.innerHeight - h0) < 120) return;
      w = window.innerWidth;
      h0 = window.innerHeight;
      clearTimeout(rt);
      rt = setTimeout(points, 250);
    };
    window.addEventListener('resize', onResize);
    const boot = setTimeout(() => {
      ScrollTrigger.refresh();
      points();
      if (location.hash) go(location.hash, true);
    }, 300);

    return () => {
      clearTimeout(boot);
      clearTimeout(rt);
      document.removeEventListener('click', onClick);
      document.removeEventListener('focusin', onFocus);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('dw:lock', onLock);
      window.removeEventListener('dw:to', onTo);
      window.removeEventListener('resize', onResize);
      snap?.destroy();
      gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, []);
  return null;
}
