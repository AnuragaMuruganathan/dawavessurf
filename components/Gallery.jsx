'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Dock from './Dock';
import { GALLERY } from '@/lib/data';
import { gsap, useGSAP, reduced } from '@/lib/motion';

export default function Gallery() {
  const root = useRef(null);
  const dlg = useRef(null);
  const thumb = useRef(null);
  const hold = useRef(null);
  const [open, setOpen] = useState(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray('.g-row').forEach((r, i) => {
        const over = () => Math.max(0, r.scrollWidth - r.closest('.g-view').clientWidth);
        gsap.fromTo(r, { x: () => (i ? -over() : 0) }, { x: () => (i ? 0 : -over()), ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true, onUpdate: () => { const d = r.parentElement; if (!hold.current && Math.abs(gsap.getProperty(d, 'x')) > 1) gsap.to(d, { x: 0, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); } } });
      });
      // thumbnails swell from board outlines into frames
      gsap.fromTo('.g-row button', { clipPath: 'inset(0% 33% 0% 33% round 50% 50% 50% 50% / 50% 50% 50% 50%)', rotate: (i) => (i % 2 ? 9 : -9) }, { clipPath: 'inset(0% 0% 0% 0% round 4% 4% 4% 4% / 5% 5% 5% 5%)', rotate: 0, stagger: { each: 0.02, from: 'center' }, ease: 'power2.out', scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'top 14%', scrub: 0.6 } });
      gsap.from('.gallery-head h2', { y: 36, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 60%' } });
    });
  }, { scope: root });

  // the thumbnail itself grows into the large view
  useEffect(() => {
    if (open === null) return;
    const d = dlg.current;
    d.showModal();
    window.dispatchEvent(new CustomEvent('dw:lock', { detail: true }));
    if (reduced()) return;
    const big = d.querySelector('img');
    const a = thumb.current.getBoundingClientRect();
    const b = big.getBoundingClientRect();
    const tw = gsap.fromTo(big, { x: a.left - b.left, y: a.top - b.top, scaleX: a.width / b.width, scaleY: a.height / b.height, transformOrigin: '0 0' }, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.6, ease: 'power3.inOut' });
    return () => tw.kill();
  }, [open]);

  const close = () => dlg.current.close();
  const onClose = () => {
    setOpen(null);
    window.dispatchEvent(new CustomEvent('dw:lock', { detail: false }));
    thumb.current?.closest('button')?.focus({ preventScroll: true });
  };

  // rows can be grabbed and thrown; limits keep the strip edge to edge
  const limit = (view, x) => {
    const row = view.querySelector('.g-row');
    const base = Number(gsap.getProperty(row, 'x'));
    const over = Math.max(0, row.scrollWidth - view.clientWidth);
    return Math.max(-over - base, Math.min(-base, x));
  };
  const glide = (view, x, duration = 0.9) => gsap.to(view.firstElementChild, { x: limit(view, x), duration: reduced() ? 0 : duration, ease: 'power3.out', overwrite: true });
  const drag = {
    onPointerDown: (e) => {
      if (e.button) return;
      const d = e.currentTarget.firstElementChild;
      gsap.killTweensOf(d);
      hold.current = { x: e.clientX, from: Number(gsap.getProperty(d, 'x')), v: 0, last: e.clientX, far: false };
    },
    onPointerMove: (e) => {
      const h = hold.current;
      if (!h) return;
      const dx = e.clientX - h.x;
      if (!h.far && Math.abs(dx) < 6) return;
      if (!h.far) e.currentTarget.setPointerCapture(e.pointerId);
      h.far = true;
      h.v = h.v * 0.6 + (e.clientX - h.last) * 0.4;
      h.last = e.clientX;
      gsap.set(e.currentTarget.firstElementChild, { x: limit(e.currentTarget, h.from + dx) });
    },
    onPointerUp: (e) => {
      const h = hold.current;
      hold.current = null;
      if (h?.far) glide(e.currentTarget, h.from + (e.clientX - h.x) + h.v * 18);
    },
    onPointerCancel: () => (hold.current = null),
    onPointerLeave: () => { if (hold.current && !hold.current.far) hold.current = null; },
    onFocus: (e) => {
      if (!e.target.matches(':focus-visible')) return;
      const v = e.currentTarget.getBoundingClientRect();
      const b = e.target.getBoundingClientRect();
      if (b.left < v.left || b.right > v.right) glide(e.currentTarget, Number(gsap.getProperty(e.currentTarget.firstElementChild, 'x')) + v.left + v.width / 2 - (b.left + b.width / 2), 0.4);
    },
  };

  const half = GALLERY.length / 2;
  const row = (from) => GALLERY.slice(from, from + half).map(([alt, w, h], k) => {
    const i = from + k;
    return (
      <li key={i}>
        <button aria-label={`Open photo: ${alt}`} onClick={(e) => { thumb.current = e.currentTarget.querySelector('img'); setOpen(i); }}>
          <Image src={`/gallery/${i + 1}.webp`} alt="" width={w} height={h} loading="lazy" draggable={false} />
        </button>
      </li>
    );
  });

  return (
    <section id="gallery" data-panel ref={root} className="panel gallery" aria-labelledby="gallery-title">
      <div className="wrap gallery-head">
        <h2 id="gallery-title">Surf photos included</h2>
        <Dock at="gallery" />
      </div>
      <div className="g-rows">
        <div className="g-view" {...drag}><div className="g-drag"><ul className="g-row">{row(0)}</ul></div></div>
        <div className="g-view" {...drag}><div className="g-drag"><ul className="g-row">{row(half)}</ul></div></div>
      </div>
      <dialog ref={dlg} className="light" aria-label={open !== null ? GALLERY[open][0] : 'Photo'} onClose={onClose} onClick={(e) => e.target === dlg.current && close()}>
        {open !== null && (
          <figure>
            <Image src={`/gallery/${open + 1}.webp`} alt={GALLERY[open][0]} width={GALLERY[open][1]} height={GALLERY[open][2]} />
            <figcaption>{GALLERY[open][0]}<button className="btn" onClick={close}><span>Close</span></button></figcaption>
          </figure>
        )}
      </dialog>
    </section>
  );
}
