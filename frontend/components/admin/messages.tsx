'use client';
import { api, fullDate, shortDate, why, type Message } from '@/lib/admin';
import { useAdmin } from './context';
import { Inbox } from './inbox';

function Open({ m, change }: { m: Message; change: (next: Partial<Message>) => void }) {
  const { toast } = useAdmin();
  const fresh = m.status === 'New';
  const mark = () =>
    api<Message>('POST', `messages/${m.id}/answer`, { status: fresh ? 'Answered' : 'New' }).then(
      n => {
        change({ status: n.status });
        toast('Saved.');
      },
      e => toast(`Not saved. ${why(e)}`),
    );
  return (
    <>
      <h2>{m.name}</h2>
      <p>
        {m.company && `${m.company}, `}
        <a href={`mailto:${m.email}`}>{m.email}</a>
      </p>
      <p className="date">{fullDate(m.at)}</p>
      <p className="quote">{m.text}</p>
      <div className="act">
        <a
          className={fresh ? 'btn' : 'ghost'}
          href={`mailto:${m.email}?subject=${encodeURIComponent('Your question to TimesArrow')}`}
        >
          Reply by email
        </a>
        <button type="button" className="ghost" onClick={mark}>
          {fresh ? 'Mark as answered' : 'Mark as new'}
        </button>
      </div>
    </>
  );
}

export const Messages = () => (
  <Inbox<Message>
    kind="messages"
    title="Messages"
    done="Nothing left to answer."
    none="No messages yet. They show up here when a visitor uses the contact form."
    row={m => (
      <>
        <b>{m.name}</b>
        <span className={`st ${m.status}`}>{m.status}</span>
        <span>
          {m.company || m.email}, {shortDate(m.at)}
        </span>
      </>
    )}
    open={(m, change) => <Open m={m} change={change} />}
  />
);
