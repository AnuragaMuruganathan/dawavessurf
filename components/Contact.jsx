'use client';
import { useRef, useState } from 'react';
import { gsap, useGSAP, fromBoard } from '@/lib/motion';
import Dock from './Dock';
import Reviews from './Reviews';

const MAIL = 'dawavessurfbali@gmail.com';
const CHECK = {
  name: (v) => (v.trim() ? '' : 'Enter your name.'),
  email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter an email like name@example.com.'),
  message: (v) => (v.trim() ? '' : 'Add a lesson and dates.'),
};

export default function Contact() {
  const root = useRef(null);
  const [err, setErr] = useState({});
  const [sent, setSent] = useState(false);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const st = { trigger: root.current, start: 'top 55%' };
      gsap.from('.contact-card h2, address a', { y: 34, autoAlpha: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out', scrollTrigger: st });
      fromBoard('.contact-card', root.current);
      gsap.from('.form > *', { y: 30, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 35%' } });
    });
  }, { scope: root });

  const submit = (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const d = Object.fromEntries(new FormData(f));
    const x = {};
    for (const k in CHECK) {
      const m = CHECK[k](d[k]);
      if (m) x[k] = m;
    }
    setErr(x);
    const bad = Object.keys(x)[0];
    if (bad) {
      setSent(false);
      f.elements[bad].focus();
      return;
    }
    setSent(true);
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Surf inquiry from ' + d.name)}&body=${encodeURIComponent(`${d.message}\n\n${d.name}\n${d.email}`)}`;
  };
  const field = (k, label, props, Tag = 'input') => (
    <div className="field">
      <label htmlFor={k}>{label}</label>
      <Tag id={k} name={k} aria-invalid={!!err[k]} aria-describedby={err[k] ? `${k}-e` : undefined} onInput={() => err[k] && setErr({ ...err, [k]: '' })} {...props} />
      {err[k] && <p className="err" id={`${k}-e`}>{err[k]}</p>}
    </div>
  );

  return (
    <section id="contact" data-panel ref={root} className="panel contact" aria-labelledby="contact-title">
      <div className="wrap contact-grid">
        <Reviews />
        <Dock at="contact" />
        <div className="contact-card">
          <h2 id="contact-title">Start surfing now</h2>
          <address>
            <a href="https://maps.app.goo.gl/J2QhEhy1j7Dobt6b6" target="_blank" rel="noopener">Jl. Double Six, Seminyak, Bali</a>
            <a href="tel:+6282341915509">+62 82341915509</a>
            <a href={`mailto:${MAIL}`}>{MAIL}</a>
          </address>
          <form className="form" onSubmit={submit} noValidate>
            {field('name', 'Name', { type: 'text', autoComplete: 'name' })}
            {field('email', 'Email', { type: 'email', autoComplete: 'email', inputMode: 'email', spellCheck: false })}
            {field('message', 'Message', { rows: 3, autoComplete: 'off', placeholder: 'Two beginners this Saturday…' }, 'textarea')}
            <button className="btn" type="submit"><span>Write Email</span></button>
            <p className="note" aria-live="polite">{sent ? 'Your email app should now be open.' : 'Opens your email app.'}</p>
          </form>
        </div>
      </div>
      <footer className="wrap foot"><p>Copyright © 2025 <span translate="no">Da Waves Surf</span></p></footer>
    </section>
  );
}
