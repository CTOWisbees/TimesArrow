'use client';
import { useState } from 'react';
import { api } from '@/lib/admin';
import { PICTURES } from '@/lib/content';
import { useAdmin } from './context';
import { Head, Words } from './parts';

function Slot({ id, name, original }: { id: string; name: string; original?: string }) {
  const { site, setSite, save, toast } = useAdmin();
  const [busy, setBusy] = useState(false);
  const own = site.media[id];
  const video = id === 'video';
  const most = video ? 24 : 12;
  const put = (url: string | null) =>
    setSite(now => {
      const media = { ...now.media };
      if (url) media[id] = url;
      else delete media[id];
      return { ...now, media };
    });
  async function upload(file: File) {
    if (file.size > most * 1024 * 1024)
      return toast(`Not saved. That file is too large. Keep it under ${most} MB.`);
    const form = new FormData();
    form.set('file', file);
    setBusy(true);
    await save(async () => put((await api<{ url: string }>('POST', `media/${id}`, form)).url));
    setBusy(false);
  }
  return (
    <article>
      <h2>{name}</h2>
      <div className="box">
        {video ? (
          own ? (
            <video src={own} controls preload="metadata" />
          ) : (
            <span>No video yet. The section stays hidden.</span>
          )
        ) : (
          <img src={own || original} alt="" />
        )}
      </div>
      <label>
        {busy
          ? 'Uploading'
          : video
            ? `Upload a video (MP4 or WebM, up to ${most} MB)`
            : `Replace with (JPG, PNG or WebP, up to ${most} MB)`}
        <input
          type="file"
          disabled={busy}
          accept={video ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp'}
          onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) upload(file);
          }}
        />
      </label>
      {!video && <Words id={`pic.${id}`} />}
      {own && (
        <button
          type="button"
          className="plain"
          disabled={busy}
          onClick={() =>
            save(async () => {
              await api('DELETE', `media/${id}`);
              put(null);
            })
          }
        >
          {video ? 'Remove the video' : 'Use the original again'}
        </button>
      )}
    </article>
  );
}

export const Pictures = () => (
  <>
    <Head title="Pictures and video">
      Upload a file to replace a picture everywhere it is used. The description is read to people who cannot
      see it.
    </Head>
    <div className="pics">
      {PICTURES.map(p => (
        <Slot key={p.id} id={p.id} name={p.name} original={p.src} />
      ))}
      <Slot id="video" name="Intro video, home" />
    </div>
  </>
);
