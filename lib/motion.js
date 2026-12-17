import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
}

export const reduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* A breaking-wave wipe: the reveal edge is a moving swell, not a straight line. p: 0 hidden, 1 shown. */
export function waveClip(p) {
  if (p <= 0.001) return 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)';
  if (p >= 0.999) return 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
  const pts = [];
  const amp = 13 * Math.sin(Math.PI * p);
  for (let i = 0; i <= 28; i++) {
    const x = i / 28;
    const lean = (x - 0.5) * 42 * Math.sin(Math.PI * p);
    const y = 100 - p * 100 + lean + Math.sin(x * 7.5 + p * 8) * amp + Math.sin(x * 16 - p * 11) * amp * 0.28;
    pts.push(`${(x * 100).toFixed(1)}% ${Math.max(0, Math.min(100, y)).toFixed(2)}%`);
  }
  return `polygon(${pts.join(',')},100% 100%,0% 100%)`;
}

/* A frame arrives as a surfboard outline and opens to its full shape as the section rolls in. */
export const fromBoard = (target, trigger) =>
  gsap.fromTo(
    target,
    { clipPath: 'inset(0% 36% 0% 36% round 50% 50% 50% 50% / 38% 38% 24% 24%)', rotate: 9, y: 70 },
    { clipPath: 'inset(0% 0% 0% 0% round 14px 14px 14px 14px / 14px 14px 14px 14px)', rotate: 0, y: 0, ease: 'power2.out', clearProps: 'clipPath', scrollTrigger: { trigger, start: 'top 88%', end: 'top 14%', scrub: 0.5 } }
  );

export { gsap, ScrollTrigger, SplitText, useGSAP };
