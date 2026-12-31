'use client';
import Link from 'next/link';
import { SECTIONS, words } from '@/lib/site';
import { Go, samePageToTop } from './go';
import { usePiles, useSite } from './site-context';

export function Footer() {
  const site = useSite();
  const email = words(site, 'contact.email');
  const phone = words(site, 'contact.phone');
  return (
    <footer onClick={samePageToTop}>
      <div className="who">
        <b>TimesArrow</b>
        <p>
          {email && <a href={`mailto:${email}`}>{email}</a>}
          {email && phone && <br />}
          {phone && <a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a>}
          {!email && !phone && <Go to="contact">Talk to us</Go>}
        </p>
      </div>
      <nav aria-label="Services">
        <h2>Services</h2>
        {SECTIONS.map(s => (
          <Link key={s.side} href={`/custom?show=${s.side}`}>
            {words(site, s.name)}
          </Link>
        ))}
        {usePiles().map(p => (
          <Go key={p.id} to={p.id}>
            {p.name}
          </Go>
        ))}
      </nav>
      <nav aria-label="Plans">
        <h2>Plans</h2>
        <Go to="plans">Ready plans</Go>
        <Link href="/custom">Build your own</Link>
        <Go to="how">How it works</Go>
      </nav>
      <nav aria-label="Company">
        <h2>Company</h2>
        <Go to="about">About</Go>
        <Go to="contact">Contact</Go>
        <Go to="questions">Questions</Go>
      </nav>
      <nav aria-label="Legal">
        <h2>Legal</h2>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </nav>
      <small>TimeArrow Private Limited</small>
    </footer>
  );
}
