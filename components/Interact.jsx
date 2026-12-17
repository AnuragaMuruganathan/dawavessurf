'use client';
import { useEffect } from 'react';
import { gsap, reduced } from '@/lib/motion';

/* Photos lean toward the cursor and buttons pull to it. Mouse only. */
export default function Interact() {
  useEffect(() => {
    if (reduced() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const off = [];
    const bind = (el, onMove, onOut) => {
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onOut);
      off.push(() => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onOut);
      });
    };
    const at = (el, e) => {
      const r = el.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5];
    };
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      const k = Number(el.dataset.tilt);
      const to = (x, y) => gsap.to(el, { rotationY: x * k * 2, rotationX: -y * k * 2, transformPerspective: 1100, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
      bind(el, (e) => to(...at(el, e)), () => to(0, 0));
    });
    document.querySelectorAll('.btn, .logo').forEach((el) => {
      const to = (x, y) => gsap.to(el, { x: x * 16, y: y * 12, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
      bind(el, (e) => to(...at(el, e)), () => to(0, 0));
    });
    return () => off.forEach((f) => f());
  }, []);
  return null;
}
