'use client';
import { useRef } from 'react';
import { ScrollTrigger, useGSAP, reduced } from '@/lib/motion';

/* Marks the seam above a section. Surge draws the water here; this pulls the section being left back under it. */
export default function Tide({ color }) {
  const root = useRef(null);
  useGSAP(() => {
    if (reduced()) return;
    const el = root.current;
    const prev = el.previousElementSibling;
    const stage = prev.querySelector('.learn-view') || prev;
    const kids = [...stage.children].filter((k) => !/^(canvas|svg|dialog)$/i.test(k.tagName));
    const draw = (p) => {
      const idle = p < 0.004 || p > 0.996;
      kids.forEach((k) => {
        k.style.transform = idle ? '' : `translateY(${(p * 16).toFixed(2)}vh) scale(${(1 - p * 0.12).toFixed(4)})`;
      });
    };
    ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: () => `top top+=${document.querySelector('.header').offsetHeight}`,
      onUpdate: (s) => draw(s.progress),
      onRefresh: (s) => draw(s.progress),
    });
  }, { scope: root });
  return <div className="tide" ref={root} data-tide={color} aria-hidden="true" />;
}
