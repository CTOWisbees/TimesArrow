import type { Row } from '@/lib/content';

export const Steps = ({ rows, ordered }: { rows: Row[]; ordered?: boolean }) => {
  const items = rows.map((r, i) => (
    <li key={i}>
      <b>{r.a}</b>
      <p>{r.b}</p>
    </li>
  ));
  return ordered ? <ol className="steps">{items}</ol> : <ul className="steps">{items}</ul>;
};
export const Answers = ({ rows }: { rows: Row[] }) => (
  <div className="qa">
    {rows.map((r, i) => (
      <details key={i}>
        <summary>{r.a}</summary>
        <p>{r.b}</p>
      </details>
    ))}
  </div>
);
