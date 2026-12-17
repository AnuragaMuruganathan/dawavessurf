'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { gsap, SplitText, useGSAP } from '@/lib/motion';
import { useStage } from '@/lib/useStage';
import { ride } from '@/lib/ride';
import Guard from './Guard';
import Dock, { grab } from './Dock';

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false });

export default function Hero() {
  const root = useRef(null);
  const stage = useRef(null);
  const [ready, setReady] = useState(false);
  const ctl = useRef({ splash: null });
  const { mount, active, still } = useStage(stage);
  const [open, setOpen] = useState(false);

  // the photo's own 3D waits until the opening is over, so the board gets the whole machine
  useEffect(() => {
    const go = () => setOpen(true);
    if (document.documentElement.dataset.intro !== 'on') go();
    window.addEventListener('dw:open', go);
    return () => window.removeEventListener('dw:open', go);
  }, []);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      let wait = document.documentElement.dataset.intro === 'on'; // the opening uncovers the hero first
      const shows = [];
      SplitText.create('.hero-copy h1', {
        type: 'lines,words', linesClass: 'ln',
        mask: 'lines',
        autoSplit: true,
        onSplit: (s) => {
          const t = gsap.from(s.words, { yPercent: 115, rotate: 5, duration: 1.1, stagger: 0.05, ease: 'power4.out', paused: wait });
          shows[0] = t;
          return t;
        },
      });
      shows[1] = gsap.from('.hero-copy > :not(h1)', { y: 26, autoAlpha: 0, duration: 0.9, stagger: 0.1, delay: 0.35, ease: 'power3.out', paused: wait });
      const go = () => {
        wait = false;
        shows.forEach((t) => t?.play());
      };
      window.addEventListener('dw:reveal', go, { once: true });
      return () => window.removeEventListener('dw:reveal', go);
    });
  }, { scope: root });

  const up = (e) => {
    if (ride.drag && ride.moved < 6) ctl.current.splash = true;
    grab.onPointerUp(e);
  };

  return (
    <section id="home" data-panel ref={root} className="panel hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1 id="hero-title">Enjoy the waves right from the start</h1>
          <p className="lead">Surf lessons at Double Six, Bali.</p>
          <div className="row">
            <a className="btn" href="#lessons"><span>See Lessons &amp; Prices</span></a>
          </div>
        </div>
        <div className="hero-stage" ref={stage} data-ready={ready} {...grab} onPointerUp={up}>
          <Image className="hero-poster" src="/img/wave.webp" alt="A surfer riding inside a turquoise barrel beside a Bali cliff" width={1600} height={1064} draggable={false} priority fetchPriority="high" />
          {mount && open && <Guard><HeroScene ctl={ctl} active={active} still={still} onReady={() => setTimeout(() => setReady(true), 60)} /></Guard>}
          <Dock at="home" still />
        </div>
      </div>
    </section>
  );
}
