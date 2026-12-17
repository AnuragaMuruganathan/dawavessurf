'use client';
import { useRef, useState } from 'react';
import { REVIEWS } from '@/lib/data';
import { gsap, SplitText, useGSAP, reduced } from '@/lib/motion';

export default function Reviews() {
  const root = useRef(null);
  const [cur, setCur] = useState(0);
  const r = REVIEWS[cur];

  useGSAP(() => {
    if (reduced()) return;
    const el = root.current.querySelector('.quote p');
    const s = SplitText.create(el, { type: 'words', aria: 'none' });
    // words arrive as a swell passing through the line
    gsap.from(s.words, {
      y: (i) => 26 + Math.sin(i * 0.7) * 22, rotate: (i) => Math.sin(i * 0.7) * 9, autoAlpha: 0, duration: 0.75, stagger: 0.018, ease: 'power3.out',
      scrollTrigger: { trigger: root.current, start: 'top 55%' },
    });
  }, { dependencies: [cur], scope: root });

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.names button', { y: 30, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: root.current, start: 'top 50%' } });
      gsap.from('#reviews-title', { y: 40, autoAlpha: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 60%' } });
    });
  }, { scope: root });

  const grab = useRef(null);
  const swipe = {
    onPointerDown: (e) => {
      if (e.button) return;
      grab.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e) => grab.current !== null && gsap.set(e.currentTarget, { x: (e.clientX - grab.current) * 0.6, rotate: (e.clientX - grab.current) * 0.012 }),
    onPointerUp: (e) => {
      if (grab.current === null) return;
      const dx = e.clientX - grab.current;
      grab.current = null;
      gsap.to(e.currentTarget, { x: 0, rotate: 0, duration: Math.abs(dx) > 60 || reduced() ? 0 : 0.6, ease: 'power3.out' });
      if (Math.abs(dx) > 60) setCur((c) => (c + (dx < 0 ? 1 : -1) + REVIEWS.length) % REVIEWS.length);
    },
    onPointerCancel: (e) => {
      grab.current = null;
      gsap.to(e.currentTarget, { x: 0, rotate: 0, duration: 0.3 });
    },
  };

  return (
    <div ref={root} className="reviews">
      <h2 id="reviews-title">Google reviews</h2>
      <div className="swipe" aria-live="polite" {...swipe}>
        <blockquote className="quote" key={cur}>
          <p lang={r.lang}>{`“${r.text}”`}</p>
          <footer>{r.name}</footer>
        </blockquote>
      </div>
      <div className="names" role="group" aria-label="Choose a review">
        {REVIEWS.map((x, i) => <button key={x.name} aria-pressed={i === cur} onClick={() => setCur(i)}>{x.name}</button>)}
      </div>
    </div>
  );
}
