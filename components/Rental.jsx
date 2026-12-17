'use client';
import { useRef, useState } from 'react';
import { RENTAL, RENTAL_URL } from '@/lib/data';
import { gsap, useGSAP } from '@/lib/motion';
import { ride } from '@/lib/ride';
import Dock from './Dock';
import Price from './Price';

const SWELL = Array.from({ length: 11 }, (_, i) => {
  const y = 60 + i * 70;
  const a = 14 + i * 5;
  return `M0 ${y} C 180 ${y - a}, 300 ${y - a * 2}, 480 ${y} S 800 ${y + a * 1.6}, 980 ${y} S 1300 ${y - a}, 1440 ${y + a * 0.4}`;
});

export default function Rental() {
  const root = useRef(null);
  const [opt, setOpt] = useState(RENTAL[0]);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.rental-copy > *', { x: 60, autoAlpha: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 50%' } });
      gsap.fromTo('.swell path', { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'top 5%', scrub: 0.5 } });
    });
  }, { scope: root });

  const flip = () => (ride.turn += Math.PI);

  return (
    <section id="rental" data-panel ref={root} className="panel rental" aria-labelledby="rental-title">
      <svg className="swell" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true">
        {SWELL.map((d) => <path key={d} pathLength="1" strokeDasharray="1" strokeDashoffset="0" d={d} />)}
      </svg>
      <div className="wrap rental-grid">
        <Dock at="rental" className="rental-stage" role="img" aria-label="3D model of a Da Waves Surf soft-top board: amber deck with a blue nose, white base with the Dawaves Surf name" />
        <div className="rental-copy">
          <h2 id="rental-title">Rent a board</h2>
          <p className="lead">Drag to spin it.</p>
          <div className="seg" role="group" aria-label="Rental length" data-i={RENTAL.indexOf(opt)}>
            {RENTAL.map((o) => <button key={o.id} aria-pressed={o === opt} onClick={() => setOpt(o)}>{o.label}</button>)}
          </div>
          <div><Price value={opt.price} /></div>
          <div className="row">
            <a className="btn" href={RENTAL_URL} aria-label="Book Now: board rental" target="_blank" rel="noopener"><span>Book Now</span></a>
            <button className="btn ghost" onClick={flip}><span>Flip It</span></button>
          </div>
        </div>
      </div>
    </section>
  );
}
