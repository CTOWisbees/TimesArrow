'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api, why } from '@/lib/admin';
import type { Row } from '@/lib/content';
import type { Site } from '@/lib/site';

type Counts = { requests: number; messages: number };
type Admin = {
  site: Site;
  email: string;
  counts: Counts;
  saves: number;
  setSite: (change: (site: Site) => Site) => void;
  recount: () => void;
  toast: (text: string, undo?: () => void) => void;
  /** Runs one change after another, so an older save never lands on top of a newer one. Resolves to false if it failed. */
  save: (work: () => Promise<unknown>, done?: string) => Promise<boolean>;
  saveText: (key: string, value: string | Row[]) => void;
};
const Context = createContext<Admin | null>(null);
export function useAdmin() {
  const admin = useContext(Context);
  if (!admin) throw new Error('useAdmin needs the admin layout');
  return admin;
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [site, putSite] = useState<Site | null>(null);
  const [email, setEmail] = useState('');
  const [counts, setCounts] = useState<Counts>({ requests: 0, messages: 0 });
  const [error, setError] = useState('');
  const [saves, setSaves] = useState(0);
  const [note, setNote] = useState<{ text: string; undo?: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const unsaved = useRef<Record<string, string | Row[]>>({});

  const recount = useCallback(() => {
    api<Counts>('GET', 'waiting').then(setCounts, () => {});
  }, []);
  const setSite = useCallback((change: (site: Site) => Site) => putSite(s => s && change(s)), []);
  const toast = useCallback((text: string, undo?: () => void) => {
    setNote({ text, undo });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(null), undo ? 8000 : text.startsWith('Not saved') ? 7000 : 2200);
  }, []);
  const save = useCallback(
    (work: () => Promise<unknown>, done = 'Saved. The public site is updated.') => {
      const job = line.current.then(work).then(
        () => {
          setSaves(n => n + 1);
          if (done) toast(done);
          return true;
        },
        e => {
          toast(`Not saved. ${why(e)}`);
          return false;
        },
      );
      line.current = job;
      return job;
    },
    [toast],
  );
  // words save by themselves, a moment after the typing stops
  const flush = useCallback(
    (leaving = false) => {
      clearTimeout(typing.current);
      const words = unsaved.current;
      if (!Object.keys(words).length) return;
      unsaved.current = {};
      if (leaving) {
        api('PUT', 'text', words, true).catch(() => {});
        return;
      }
      save(() => api('PUT', 'text', words)).then(ok => {
        if (!ok) unsaved.current = { ...words, ...unsaved.current };
      });
    },
    [save],
  );
  const saveText = useCallback(
    (key: string, value: string | Row[]) => {
      setSite(s => ({ ...s, text: { ...s.text, [key]: value } }));
      unsaved.current[key] = value;
      clearTimeout(typing.current);
      typing.current = setTimeout(flush, 600);
    },
    [flush, setSite],
  );

  useEffect(() => {
    api<{ email: string }>('GET', 'me')
      .then(async who => {
        if (!who.email) return location.replace('/admin/login');
        setEmail(who.email);
        recount();
        putSite(await api<Site>('GET', 'catalogue'));
      })
      .catch(e => setError(why(e)));
    const back = () => {
      if (document.visibilityState === 'visible') recount();
    };
    const leave = () => flush(true);
    document.addEventListener('visibilitychange', back);
    addEventListener('pagehide', leave);
    return () => {
      document.removeEventListener('visibilitychange', back);
      removeEventListener('pagehide', leave);
    };
  }, [recount, flush]);

  // the functions below use refs only when they are called, never while drawing
  /* eslint-disable react-hooks/refs */
  const value = useMemo(
    () => site && { site, email, counts, saves, setSite, recount, toast, save, saveText },
    [site, email, counts, saves, setSite, recount, toast, save, saveText],
  );
  if (!value)
    return (
      <main className="wait">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button type="button" className="btn" onClick={() => location.reload()}>
              Try again
            </button>
          </>
        ) : (
          <p>Opening the portal</p>
        )}
      </main>
    );
  return (
    <Context.Provider value={value}>
      {children}
      <div id="saved" role="status" className={note ? 'on' : undefined}>
        <span>{note?.text}</span>
        {note?.undo && (
          <button
            type="button"
            onClick={() => {
              note.undo!();
              setNote(null);
            }}
          >
            Undo
          </button>
        )}
      </div>
    </Context.Provider>
  );
}
