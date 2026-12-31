'use client';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { PAGES } from '@/lib/content';
import { useAdmin } from './context';
import { Head, Q, Words } from './parts';

/** The real page, scaled down. It loads again after every save. */
function Preview({ path, name }: { path: string; name: string }) {
  const { saves } = useAdmin();
  const [phone, setPhone] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLIFrameElement>(null);
  const first = useRef(saves);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (first.current !== saves) {
      first.current = saves;
      page.current?.contentWindow?.location.reload();
    }
  }, [saves]);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    if (frame.current) watch.observe(frame.current);
    return () => watch.disconnect();
  }, []);
  const width = phone ? 390 : 1280;
  const scale = Math.min(1, size.w / width || 1);
  return (
    <div className={phone ? 'view phone' : 'view'}>
      <div className="size">
        <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>
          Desktop
        </button>
        <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>
          Phone
        </button>
        <a className="plain" href={path} target="_blank" rel="noopener">
          Open the page
        </a>
      </div>
      <div className="frame" ref={frame}>
        <iframe
          ref={page}
          src={path}
          title={`Preview of ${name}`}
          style={{ width, height: size.h / scale, transform: `scale(${scale})` }}
        />
      </div>
    </div>
  );
}

export function Pages() {
  const id = useSearchParams().get('page');
  const page = PAGES.find(p => p.id === id) ?? PAGES[0];
  return (
    <>
      <Head title="Pages">Change the words and the preview follows. Everything saves by itself.</Head>
      <nav className="tabs" aria-label="Pages">
        {PAGES.map(p => (
          <Q key={p.id} set={{ page: p.id }} aria-current={p === page ? 'page' : undefined}>
            {p.name}
          </Q>
        ))}
      </nav>
      <div className="edit" key={page.id}>
        <div className="fields">
          {page.fields.map(f => (
            <Words key={f.key} id={f.key} />
          ))}
        </div>
        <Preview path={page.path} name={page.name} />
      </div>
    </>
  );
}
