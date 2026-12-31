'use client';
import { Fragment, useState, type CSSProperties, type FormEvent } from 'react';
import { api, why } from '@/lib/admin';
import { PILES, reads, rupees, SECTIONS, sectionOf, words, type Service } from '@/lib/site';
import { useAdmin } from './context';
import { Drawer, Head } from './parts';

function Editor({ service: s, onClose }: { service: Service | null; onClose: () => void }) {
  const { site, setSite, save, toast } = useAdmin();
  const [side, setSide] = useState<string>(s?.side ?? 'tech');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const data = {
      name: f.name,
      plain: f.plain,
      detail: f.detail,
      extra: f.extra,
      pile: f.pile,
      ...(s ? {} : { side }),
      ...(side === 'tech' ? { price: f.price ? Number(f.price) : null } : {}),
    };
    setBusy(true);
    setError('');
    try {
      const made = await api<Service>(s ? 'PATCH' : 'POST', s ? `services/${s.slug}` : 'services', data);
      setSite(now => ({
        ...now,
        services: s ? now.services.map(x => (x.slug === s.slug ? made : x)) : [...now.services, made],
      }));
      toast('Saved. The public site is updated.');
      onClose();
    } catch (x) {
      setError(why(x));
      setBusy(false);
    }
  }
  async function remove() {
    if (!s) return;
    onClose();
    const all = site.services;
    if (!(await save(() => api('PATCH', `services/${s.slug}`, { deleted: true }), ''))) return;
    setSite(now => ({ ...now, services: now.services.filter(x => x.slug !== s.slug) }));
    toast('Deleted from the site.', () => {
      save(() => api('PATCH', `services/${s.slug}`, { deleted: false }), 'Put back.').then(ok => {
        if (ok)
          setSite(now => ({
            ...now,
            services: [...now.services, s].sort(
              (a, b) => all.findIndex(x => x.slug === a.slug) - all.findIndex(x => x.slug === b.slug),
            ),
          }));
      });
    });
  }
  const title = s ? 'Edit service' : 'Add a service';
  return (
    <Drawer label={title} onClose={onClose}>
      <form onSubmit={submit}>
        <h2>{title}</h2>
        <label>
          What visitors read
          <input name="plain" maxLength={120} defaultValue={s?.plain} placeholder="In plain words" />
        </label>
        <label>
          Its proper name
          <input name="name" required maxLength={120} defaultValue={s?.name} />
        </label>
        <label>
          What they get (empty shows nothing)
          <textarea name="detail" rows={4} maxLength={1000} defaultValue={s?.detail} />
        </label>
        <label>
          Extra cost, always shown
          <input
            name="extra"
            maxLength={200}
            defaultValue={s?.extra}
            placeholder="Only if something is charged on top"
          />
        </label>
        <label>
          Pile
          <select name="pile" defaultValue={s?.pile ?? 'win'}>
            {PILES.map(p => (
              <option key={p.id} value={p.id}>
                {words(site, `home.name_${p.id}`)}
              </option>
            ))}
          </select>
        </label>
        {!s && (
          <label>
            Section
            <select value={side} onChange={e => setSide(e.target.value)}>
              {SECTIONS.map(x => (
                <option key={x.side} value={x.side}>
                  {words(site, x.name)}
                </option>
              ))}
            </select>
          </label>
        )}
        {side === 'tech' && (
          <label>
            Price (₹)
            <input
              name="price"
              type="number"
              min="0"
              max="1000000000"
              step="1"
              defaultValue={s?.price ?? ''}
            />
          </label>
        )}
        {error && (
          <p className="wrong" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button className="btn" disabled={busy}>
            Save
          </button>
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>
          {s && (
            <button type="button" className="plain bin" onClick={remove}>
              Delete
            </button>
          )}
        </div>
      </form>
    </Drawer>
  );
}

export function Services() {
  const { site, setSite, save } = useAdmin();
  const [editing, setEditing] = useState<Service | null | undefined>();
  const hidden = site.services.filter(s => s.hidden).length;
  const bare = site.services.filter(s => !s.detail).length;
  const show = (s: Service, on: boolean) => {
    const put = (value: boolean) =>
      setSite(now => ({
        ...now,
        services: now.services.map(x => (x.slug === s.slug ? { ...x, hidden: value } : x)),
      }));
    put(!on);
    save(() => api('PATCH', `services/${s.slug}`, { hidden: !on })).then(ok => {
      if (!ok) put(on);
    });
  };
  return (
    <>
      <Head
        title="Services"
        extra={
          <button type="button" className="btn" onClick={() => setEditing(null)}>
            Add a service
          </button>
        }
      >
        {site.services.length - hidden} on the site{hidden ? `, ${hidden} hidden` : ''}
        {bare ? `, ${bare} without details` : ''}.
      </Head>
      <table>
        <thead>
          <tr>
            <th>What visitors read</th>
            <th>Section</th>
            <th className="r">Price</th>
            <th>On the site</th>
            <th>
              <span className="sr">Edit</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {PILES.map(p => (
            <Fragment key={p.id}>
              <tr className="grp" style={{ '--p': `var(--${p.colour})` } as CSSProperties}>
                <td colSpan={5}>
                  <h2>{words(site, `home.name_${p.id}`)}</h2>
                </td>
              </tr>
              {site.services
                .filter(s => s.pile === p.id)
                .map(s => (
                  <tr key={s.slug} className={s.hidden ? 'off' : undefined}>
                    <td>
                      {reads(s)}
                      {s.plain && <small>{s.name}</small>}
                      {!s.detail && <small>No details yet</small>}
                    </td>
                    <td>{words(site, sectionOf(s.side).name)}</td>
                    <td className="r">{s.price ? rupees(s.price) : 'Quoted'}</td>
                    <td>
                      <label className="tick">
                        <input
                          type="checkbox"
                          checked={!s.hidden}
                          onChange={e => show(s, e.target.checked)}
                        />
                        <span>
                          Show<span className="sr"> {s.name}</span>
                        </span>
                      </label>
                    </td>
                    <td className="r">
                      <button type="button" className="plain" onClick={() => setEditing(s)}>
                        Edit<span className="sr"> {s.name}</span>
                      </button>
                    </td>
                  </tr>
                ))}
            </Fragment>
          ))}
        </tbody>
      </table>
      {editing !== undefined && <Editor service={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}
