import 'server-only';
import { cache } from 'react';
import type { Site } from './site';

const backend = process.env.BACKEND_URL || 'http://127.0.0.1:8002';

/** Read fresh on every visit, so an edit in the admin portal shows at once. One read per page. */
export const getSite = cache(async (): Promise<Site> => {
  const answer = await fetch(`${backend}/api/site`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!answer.ok) throw new Error(`The backend answered ${answer.status}`);
  return answer.json();
});
