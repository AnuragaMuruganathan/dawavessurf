'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import Dock from './Dock';
import { STEPS } from '@/lib/data';
import { gsap, ScrollTrigger, useGSAP, waveClip, fromBoard } from '@/lib/motion';

export default function Learn() {
  const root = useRef(null);
  const [step, setStep] = useState(0);

  useGSAP(() => {
    const shots = gsap.utils.toArray('.shot');
    const fills = gsap.utils.toArray('.step-fill');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = -1;
    const apply = (p) => {
      const x = p * (STEPS.length - 1);
      shots.forEach((el, i) => {
        const raw = i === 0 ? 1 : Math.max(0, Math.min(1, (x - (i - 1) - 0.15) / 0.7));
        el.style.clipPath = waveClip(still ? Math.round(raw) : raw);
        if (!still) el.firstElementChild.style.transform = `scale(${1.12 - 0.12 * raw}) translateY(${(1 - raw) * 5}%)`;
      });
      fills.forEach((el, i) => (el.style.transform = `scaleY(${Math.max(0, Math.min(1, x - i + 1))})`));
      const n = Math.round(x);
      if (n !== cur) setStep((cur = n));
    };
    apply(0);
    ScrollTrigger.create({
      trigger: root.current,
      start: () => `top top+=${document.querySelector('.header').offsetHeight}`,
      end: 'bottom bottom',
      onUpdate: (s) => apply(s.progress),
      onRefresh: (s) => apply(s.progress),
    });
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.learn-copy h2, .steps li', { x: -60, autoAlpha: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 55%' } });
      fromBoard('.shots', root.current);
    });
  }, { scope: root });

  const jump = (i) => {
    const h = document.querySelector('.header').offsetHeight;
    const el = root.current;
    const top = el.getBoundingClientRect().top + window.scrollY - h;
    const room = el.offsetHeight - (window.innerHeight - h);
    window.dispatchEvent(new CustomEvent('dw:to', { detail: top + (room * i) / (STEPS.length - 1) }));
  };

  return (
    <section id="learn" data-panel data-steps={STEPS.length} ref={root} className="learn" aria-labelledby="learn-title">
      <div className="panel learn-view">
        <div className="wrap learn-grid">
          <div className="learn-copy">
            <h2 id="learn-title">From sand to line-up</h2>
            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s.title} data-on={step === i}>
                  <button onClick={() => jump(i)} aria-current={step === i ? 'step' : undefined}>
                    <span className="step-bar" aria-hidden="true"><span className="step-fill" /></span>
                    <span><strong>{s.title}</strong><span className="step-text"><span>{s.text}</span></span></span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <Dock at="learn" />
          <div className="shots" data-tilt="5">
            {STEPS.map((s, i) => (
              <div className="shot" key={s.img} style={i ? { clipPath: 'polygon(0% 100%,100% 100%,100% 100%,0% 100%)' } : undefined}>
                <Image src={`/img/${s.img}.webp`} alt={s.alt} width={1280} height={960} loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
