import type { MetadataRoute } from 'next';
import { ADDRESS } from '@/lib/address';
import { SECTIONS } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', ...SECTIONS.map(s => `/custom?show=${s.side}`), '/custom', '/privacy', '/terms'].map(path => ({
    url: new URL(path, ADDRESS).href,
  }));
}
