import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Ask } from '@/components/public/ask';
import { Desk } from '@/components/public/desk';
import { Answers, Steps } from '@/components/public/lists';
import { Order } from '@/components/public/order';
import { Picture } from '@/components/public/picture';
import { Plans } from '@/components/public/plans';
import { getSite } from '@/lib/server';
import { rows, SECTIONS, words } from '@/lib/site';

export const metadata = { alternates: { canonical: '/' } };

const paper = (colour: string) => ({ '--c': `var(--${colour})` }) as CSSProperties;

export default async function Home() {
  const site = await getSite();
  const t = (key: string) => words(site, key);
  const team = rows(site, 'about.team');
  const questions = rows(site, 'contact.questions');
  const steps = rows(site, 'home.steps');
  const email = t('contact.email');
  const phone = t('contact.phone');
  const address = t('contact.address');
  return (
    <main>
      <Desk />
      <section className="part halves" id="services">
        {SECTIONS.map((s, i) => (
          <div key={s.side} style={paper(i ? 'blue' : 'canary')}>
            <h2>{t(s.name)}</h2>
            <div>
              <p>{t(s.about)}</p>
              <Link href={`/custom?show=${s.side}`}>See all {t(s.name)}</Link>
            </div>
          </div>
        ))}
      </section>
      <Plans />
      <Order />
      {steps.length > 0 && (
        <section className="part split" id="how">
          <h2>{t('home.how')}</h2>
          <Steps rows={steps} ordered />
        </section>
      )}
      <section className="part split" id="about">
        <div>
          <h2>{t('about.headline')}</h2>
          <p className="lead">{t('about.intro')}</p>
        </div>
        <Picture site={site} id="talk" className="sketch" lazy />
      </section>
      {team.length > 0 && (
        <section className="part split">
          <h2>{t('about.teamHead')}</h2>
          <Steps rows={team} />
        </section>
      )}
      {t('home.promise') && (
        <section className="part" id="promise">
          <p>{t('home.promise')}</p>
        </section>
      )}
      {site.media.video && (
        <div data-media="">
          <video
            src={site.media.video}
            controls
            playsInline
            preload="metadata"
            aria-label="Introduction video"
          />
        </div>
      )}
      <section className="part split" id="contact">
        <div>
          <h2>{t('contact.headline')}</h2>
          <p className="lead">{t('contact.intro')}</p>
          {(email || phone || address) && (
            <dl>
              {email && (
                <div>
                  <dt>Email</dt>
                  <dd>
                    <a href={`mailto:${email}`}>{email}</a>
                  </dd>
                </div>
              )}
              {phone && (
                <div>
                  <dt>Phone</dt>
                  <dd>
                    <a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a>
                  </dd>
                </div>
              )}
              {address && (
                <div>
                  <dt>Address</dt>
                  <dd>{address}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
        <div className="slip">
          <Ask />
        </div>
      </section>
      {questions.length > 0 && (
        <section className="part split" id="questions">
          <h2>{t('contact.qHead')}</h2>
          <Answers rows={questions} />
        </section>
      )}
    </main>
  );
}
