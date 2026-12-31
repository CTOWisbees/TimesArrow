import { FIELD, type Row } from './content';

export type Service = {
  slug: string;
  name: string;
  plain: string;
  detail: string;
  extra: string;
  side: 'tech' | 'managed';
  pile: PileId;
  price: number | null;
  hidden: boolean;
  plans: string[];
};
export type Plan = { code: string; name: string; price: number | null; pick: number | null };
export type Settings = {
  planPrices: boolean;
  itemPrices: boolean;
  offer: boolean;
  minCart: number;
  notify?: string;
};
export type Site = {
  services: Service[];
  plans: Plan[];
  text: Record<string, string | Row[]>;
  settings: Settings;
  media: Record<string, string>;
};

export const PILES = [
  { id: 'win', colour: 'canary', tilt: -2 },
  { id: 'invest', colour: 'mint', tilt: 1.5 },
  { id: 'care', colour: 'pink', tilt: -1 },
  { id: 'office', colour: 'blue', tilt: 2 },
] as const;
export type PileId = (typeof PILES)[number]['id'];
export const isPile = (id: string): id is PileId => PILES.some(p => p.id === id);
export const colourOf = (pile: string) => `var(--${PILES.find(p => p.id === pile)?.colour ?? 'mint'})`;

export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');
export const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const reads = (s: { plain: string; name: string }) => s.plain || s.name;

/** The saved wording, or the default when nothing is saved. */
export function words(site: Site, key: string): string {
  const field = FIELD[key];
  const saved = site.text[key];
  const value =
    typeof saved === 'string' && (saved || field.kind === 'blank') ? saved : (field.def as string);
  const shown = site.services.filter(s => !s.hidden);
  const software = shown.filter(s => s.side === 'tech').length;
  const counts: Record<string, number> = { software, people: shown.length - software, count: shown.length };
  return value.replace(/\{(\w+)\}/g, (all, name) => String(counts[name] ?? all));
}

/** The two core sections. Their names are edited once, on the About page, and used everywhere. */
export const SECTIONS = [
  { side: 'tech', name: 'about.softHead', about: 'about.soft' },
  { side: 'managed', name: 'about.peopleHead', about: 'about.people' },
] as const;
export const sectionOf = (side: string) => SECTIONS.find(s => s.side === side) ?? SECTIONS[0];

export function rows(site: Site, key: string): Row[] {
  const saved = site.text[key];
  return (Array.isArray(saved) ? saved : (FIELD[key].def as Row[])).filter(r => r.a.trim() || r.b.trim());
}

export const inPlan = (site: Site, plan: Plan) =>
  site.services.filter(s => !s.hidden && s.plans.includes(plan.code));
