'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { INCLUDED, LESSONS } from '@/lib/data';
import { gsap, useGSAP, waveClip, reduced, fromBoard } from '@/lib/motion';
import Price from './Price';
import Dock from './Dock';
import { ride } from '@/lib/ride';

const size = (id) => (id === 'kids' ? [900, 1200] : id === 'guiding' ? [1400, 788] : [1100, 825]);

export default function Lessons() {
  const root = useRef(null);
  const [cur, setCur] = useState(0);
  const [prev, setPrev] = useState(null);
  const [n, setN] = useState(1);
  const l = LESSONS[cur];
  const counts = l.prices ? Object.keys(l.prices).map(Number) : [];
  const count = counts.includes(n) ? n : 1;

  const pick = (i) => {
    if (i === cur) return;
    ride.lesson = i; // the travelling board reshapes to suit
    setPrev(cur);
    setCur(i);
  };
  const onKey = (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = (cur + d + LESSONS.length) % LESSONS.length;
    pick(i);
    root.current.querySelectorAll('[role=tab]')[i].focus();
  };

  useGSAP(() => {
    const el = root.current.querySelector('.lesson-photo .top');
    if (prev === null || reduced()) return;
    const o = { p: 0 };
    el.style.clipPath = waveClip(0);
    gsap.to(o, { p: 1, duration: 1, ease: 'power2.inOut', onUpdate: () => (el.style.clipPath = waveClip(o.p)) });
    gsap.fromTo(el.firstElementChild, { scale: 1.15 }, { scale: 1, duration: 1.3, ease: 'power3.out' });
    gsap.fromTo('.lesson-info > *', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.045, ease: 'power3.out' });
  }, { dependencies: [cur], scope: root });

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const st = { trigger: root.current, start: 'top 60%' };
      gsap.from('.lesson-tabs button', { x: -50, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out', scrollTrigger: st, clearProps: 'all' });
      fromBoard('.lesson-photo', root.current);
      gsap.from('#lessons-title', { y: 40, autoAlpha: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: st });
    });
  }, { scope: root });

  const [w, h] = size(l.id);
  const old = prev !== null ? LESSONS[prev].id : null;

  return (
    <section id="lessons" data-panel ref={root} className="panel lessons" aria-labelledby="lessons-title">
      <div className="wrap lessons-grid">
        <div className="lessons-side">
          <h2 id="lessons-title">Pick a lesson</h2>
          <div className="lesson-tabs" role="tablist" aria-label="Surf lessons" onKeyDown={onKey} data-lenis-prevent-touch>
            {LESSONS.map((x, i) => (
              <button key={x.id} id={`tab-${x.id}`} role="tab" aria-selected={i === cur} aria-controls="lesson-panel" tabIndex={i === cur ? 0 : -1} onClick={() => pick(i)}>
                {x.name}
              </button>
            ))}
          </div>
        </div>
        <Dock at="lessons" />
        <div className="lesson-card" id="lesson-panel" role="tabpanel" aria-labelledby={`tab-${l.id}`}>
          <div className="lesson-photo" data-tilt="7">
            {old && <div className="under" aria-hidden="true"><Image src={`/img/${old}.webp`} alt="" width={size(old)[0]} height={size(old)[1]} /></div>}
            <div className="top" key={l.id}><Image src={`/img/${l.id}.webp`} alt={l.alt} width={w} height={h} loading="lazy" /></div>
          </div>
          <div className="lesson-info">
            <h3 className="sr">{l.name}</h3>
            <p className="who">{l.who}</p>
            <ul className="inc">{INCLUDED.map((x) => <li key={x}>{x}</li>)}</ul>
            {l.prices ? (
              <div className="price-row">
                <div><Price value={l.prices[count]} /><span className="unit">{count === 1 ? '1 session' : `${count} sessions`}, {l.unit}</span></div>
                {counts.length > 1 && (
                  <div className="counts" role="group" aria-label="Number of sessions">
                    {counts.map((c) => <button key={c} aria-pressed={c === count} aria-label={c === 1 ? '1 session' : `${c} sessions`} onClick={() => setN(c)}>{c}</button>)}
                  </div>
                )}
              </div>
            ) : (
              <p className="ask">Ask us for dates and prices</p>
            )}
            <div className="row book">
              <a className="btn" href={l.url} aria-label={`Book Now: ${l.name}`} target="_blank" rel="noopener"><span>Book Now</span></a>
              {l.deal && <p className="deal">20% off over 5 sessions</p>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
