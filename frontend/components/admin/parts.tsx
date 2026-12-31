'use client';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { FIELD, type Row } from '@/lib/content';
import { useAdmin } from './context';

export const Head = ({
  title,
  children,
  extra,
}: {
  title: string;
  children: ReactNode;
  extra?: ReactNode;
}) => (
  <div className="head">
    <div>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
    {extra}
  </div>
);

/** A link that changes only the part of the address after "?", without loading the page again. */
export function Q({
  set,
  children,
  onGo,
  ...rest
}: { set: Record<string, string>; children: ReactNode; onGo?: () => void } & Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  'href' | 'set'
>) {
  const params = new URLSearchParams(useSearchParams());
  for (const [k, v] of Object.entries(set))
    if (v) params.set(k, v);
    else params.delete(k);
  return (
    <a
      {...rest}
      href={`?${params}`}
      onClick={e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (location.search.slice(1) !== params.toString())
          history.pushState(null, '', params.size ? `?${params}` : location.pathname);
        onGo?.();
      }}
    >
      {children}
    </a>
  );
}

/** A panel that slides in from the right. */
export function Drawer({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    const dialog = box.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      from?.focus?.();
    };
  }, []);
  return (
    <dialog
      ref={box}
      aria-label={label}
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={e => {
        if (e.target === box.current) onClose();
      }}
    >
      <div className="inner">{children}</div>
    </dialog>
  );
}

/** One editable piece of the public site's wording. */
export function Words({ id }: { id: string }) {
  const { site, saveText } = useAdmin();
  const field = FIELD[id];
  const saved = site.text[id];
  const box = useRef<HTMLFieldSetElement>(null);
  if (field.kind !== 'list') {
    const value = typeof saved === 'string' ? saved : (field.def as string);
    const props = {
      value,
      maxLength: 5000,
      onChange: (e: { target: { value: string } }) => saveText(id, e.target.value),
    };
    return (
      <label>
        {field.label}
        {field.kind === 'line' ? (
          <input {...props} placeholder={field.def as string} />
        ) : (
          <textarea {...props} />
        )}
      </label>
    );
  }
  const rows = Array.isArray(saved) ? saved : (field.def as Row[]);
  const change = (i: number, part: Partial<Row>) =>
    saveText(
      id,
      rows.map((r, k) => (k === i ? { ...r, ...part } : r)),
    );
  const focus = (what: string) =>
    requestAnimationFrame(() =>
      [...(box.current?.querySelectorAll<HTMLElement>(what) ?? [])].at(-1)?.focus(),
    );
  return (
    <fieldset ref={box}>
      <legend>{field.label}</legend>
      {rows.map((r, i) => (
        <div className="item" key={i}>
          <label>
            <span className="sr">Title {i + 1}</span>
            <input value={r.a} maxLength={5000} onChange={e => change(i, { a: e.target.value })} />
          </label>
          <label>
            <span className="sr">Text {i + 1}</span>
            <textarea value={r.b} maxLength={5000} onChange={e => change(i, { b: e.target.value })} />
          </label>
          <button
            type="button"
            className="plain"
            onClick={() => {
              saveText(
                id,
                rows.filter((_, k) => k !== i),
              );
              focus('.ghost');
            }}
          >
            Remove<span className="sr"> {r.a}</span>
          </button>
        </div>
      ))}
      <button
        type="button"
        className="ghost"
        onClick={() => {
          saveText(id, [...rows, { a: '', b: '' }]);
          focus('.item input');
        }}
      >
        Add another
      </button>
    </fieldset>
  );
}
