'use client';
import { useRef, useState } from 'react';
import WavePhoto from './WavePhoto';
import Caustics from './Caustics';
import Dock from './Dock';
import { gsap, SplitText, useGSAP } from '@/lib/motion';

const PHOTOS = [
  ['carry', 'A surfer carrying a Da Waves Surf board across the beach', 1000, 750],
  ['team', 'Da Waves Surf students and an instructor standing with three boards in the shallows', 768, 584],
  ['lineup', 'Three people walking into the sea with a Da Waves Surf board', 1000, 750],
];

export default function About() {
  const root = useRef(null);
  const [order, setOrder] = useState([0, 1, 2]);
  const front = (slot) => setOrder((o) => { const n = [...o]; [n[0], n[slot]] = [n[slot], n[0]]; return n; });
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // photos arrive as surfboard outlines and open into full frames
      gsap.utils.toArray('.morph').forEach((el, i) => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(0% 36% 0% 36% round 50% 50% 50% 50% / 34% 34% 22% 22%)', y: 90 + i * 50, rotate: i % 2 ? -7 : 7 },
          { clipPath: 'inset(0% 0% 0% 0% round 3% 3% 3% 3% / 3% 3% 3% 3%)', y: 0, rotate: 0, ease: 'power2.out', scrollTrigger: { trigger: root.current, start: `top ${88 - i * 5}%`, end: `top ${22 - i * 4}%`, scrub: 0.6 } }
        );
        gsap.fromTo(el.firstElementChild, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'top 10%', scrub: true } });
      });
      SplitText.create('.about-copy h2', {
        type: 'lines,words', linesClass: 'ln', mask: 'lines', autoSplit: true,
        onSplit: (s) => gsap.from(s.words, { yPercent: 110, duration: 0.9, stagger: 0.04, ease: 'power4.out', scrollTrigger: { trigger: root.current, start: 'top 55%' } }),
      });
      gsap.from('.about-copy p, .about-copy .btn', { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 45%' } });
    });
  }, { scope: root });

  return (
    <section id="about" data-panel ref={root} className="panel about" aria-labelledby="about-title">
      <Caustics color={[1, 1, 1]} />
      <div className="wrap about-grid">
        <div className="about-photos" data-tilt="4">
          {order.map((n, slot) => {
            const photo = <WavePhoto photo={PHOTOS[n]} />;
            return (
              <div key={slot} className={`morph slot-${slot}`}>
                {slot ? <button onClick={() => front(slot)} aria-label={`Show larger: ${PHOTOS[n][1]}`}>{photo}</button> : photo}
              </div>
            );
          })}
        </div>
        <div className="about-copy">
          <h2 id="about-title">Welcome to Da&nbsp;Waves&nbsp;Surf</h2>
          <p className="lead">Safe, open, fun and friendly, with professional trainers.</p>
          <a className="btn" href="#learn"><span>See How It Works</span></a>
          <Dock at="about" />
        </div>
      </div>
    </section>
  );
}
