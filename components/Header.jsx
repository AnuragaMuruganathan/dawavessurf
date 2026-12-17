'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { NAV } from '@/lib/data';

export default function Header() {
  const [active, setActive] = useState('home');
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-50% 0px -49% 0px' }
    );
    document.querySelectorAll('[data-panel]').forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('dw:lock', { detail: open }));
    if (!open) return;
    const esc = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const wide = window.matchMedia('(min-width: 1024px)');
    const close = () => setOpen(false);
    document.addEventListener('keydown', esc);
    wide.addEventListener('change', close);
    return () => {
      document.removeEventListener('keydown', esc);
      wide.removeEventListener('change', close);
    };
  }, [open]);

  // Unlock scrolling before the shared link handler runs
  const pick = () => {
    window.dispatchEvent(new CustomEvent('dw:lock', { detail: false }));
    setOpen(false);
  };

  return (
    <header className="header" data-open={open}>
      <a href="#home" className="logo" aria-label="Da Waves Surf, home" onClick={pick}>
        <Image src="/img/logo.webp" alt="" width={230} height={120} priority />
      </a>
      <nav id="site-nav" className="nav" aria-label="Main">
        {NAV.map(([id, label], i) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined} onClick={pick} style={{ '--i': i }}>
            {label}
          </a>
        ))}
        <a href="#contact" className="nav-cta" aria-current={active === 'contact' ? 'true' : undefined} onClick={pick} style={{ '--i': NAV.length }}>
          Contact
        </a>
      </nav>
      <button ref={toggle} className="burger" aria-expanded={open} aria-controls="site-nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 28 28" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path className="b1" d="M3 9c3.7-3 7.300-3 11 0s7.300 3 11 0" />
          <path className="b2" d="M3 19c3.700-3 7.300-3 11 0s7.300 3 11 0" />
        </svg>
      </button>
    </header>
  );
}
