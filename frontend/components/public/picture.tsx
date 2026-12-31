import { PICTURES } from '@/lib/content';
import { words, type Site } from '@/lib/site';

export function Picture({
  site,
  id,
  className,
  silent,
  lazy,
}: {
  site: Site;
  id: string;
  className?: string;
  silent?: boolean;
  lazy?: boolean;
}) {
  const p = PICTURES.find(x => x.id === id)!;
  const own = site.media[id];
  return (
    <img
      className={own ? `${className} own` : className}
      src={own || p.src}
      width={p.width}
      height={p.height}
      alt={silent ? '' : words(site, `pic.${id}`)}
      loading={lazy ? 'lazy' : undefined}
    />
  );
}
