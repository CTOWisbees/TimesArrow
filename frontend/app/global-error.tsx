'use client';

// Shown when even the header cannot load, most often because the backend is not running.
export default function GlobalError() {
  return (
    <html lang="en">
      <body
        style={{
          font: '18px/1.5 system-ui, sans-serif',
          color: '#10221b',
          background: '#fff',
          padding: '12vh 6vw',
        }}
      >
        <title>TimesArrow</title>
        <h1 style={{ fontSize: 40, lineHeight: 1.1 }}>We will be right back.</h1>
        <p>The site could not load just now.</p>
        <button
          type="button"
          onClick={() => location.reload()}
          style={{
            font: 'inherit',
            fontWeight: 700,
            padding: '14px 22px',
            border: 0,
            background: '#0f6b4c',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
