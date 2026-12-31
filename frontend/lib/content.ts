// Every word on the public pages, with its default. The admin portal builds its editor from this list.
// {count}, {software} and {people} become the live number of services.
export type Row = { a: string; b: string };
/** long: a paragraph. blank: may be left empty. list: rows of a title and a text. */
export type Kind = 'line' | 'long' | 'blank' | 'list';
export type Field = { key: string; label: string; def: string | Row[]; kind: Kind };
export type Page = { id: string; name: string; path: string; fields: Field[] };

const f = (key: string, label: string, def: string | Row[], kind: Kind = 'line'): Field => ({
  key,
  label,
  def,
  kind,
});
const DRAFT = 'Draft. The company and its lawyer need to check this page before launch.';

export const PAGES: Page[] = [
  {
    id: 'home',
    name: 'Home',
    path: '/',
    fields: [
      f('home.headline', 'Headline', 'Get it off your desk.'),
      f(
        'home.intro',
        'Line under the headline',
        'TimesArrow takes over office work for investment and wealth firms. Open a pile and pick what you want gone.',
        'long',
      ),
      f('home.build', 'Main button', 'Build your own'),
      f('home.ready', 'Second link', 'See ready plans'),
      f('home.name_win', 'Yellow pile', 'Winning clients'),
      f('home.ask_win', 'Yellow pile, handwritten', 'Who do we call back?'),
      f('home.name_invest', 'Green pile', 'Investing their money'),
      f('home.ask_invest', 'Green pile, handwritten', 'Which fund, and why?'),
      f('home.name_care', 'Pink pile', 'Looking after clients'),
      f('home.ask_care', 'Pink pile, handwritten', 'Did anyone reply?'),
      f('home.name_office', 'Blue pile', 'Running the office'),
      f('home.ask_office', 'Blue pile, handwritten', 'Is the filing done?'),
      f('home.plans', 'Plans heading', 'Take a ready stack, or build your own.'),
      f('home.customName', 'Custom option, name', 'Custom'),
      f('home.customLine', 'Custom option, line', 'Your own mix of tech and managed services', 'long'),
      f('home.customButton', 'Custom option, button', 'Build your own'),
      f('home.how', 'How it works heading', 'Then it is our job.'),
      f(
        'home.steps',
        'How it works, steps',
        [
          { a: 'Pick', b: 'Tick single services, or take a ready plan.' },
          { a: 'Send', b: 'Suggest a price if you like. Nothing is paid on this site.' },
          { a: 'Hear back', b: 'We reply by email with a yes, a no, or our own price.' },
        ],
        'list',
      ),
      f(
        'home.promise',
        'Data statement (leave empty to remove)',
        'Your data stays on your own server when you use our software.',
        'blank',
      ),
    ],
  },
  {
    id: 'custom',
    name: 'Build your own',
    path: '/custom',
    fields: [
      f('custom.headline', 'Headline', 'Build your own.'),
      f(
        'custom.intro',
        'Line under the headline',
        'Tick the work you want gone. Suggest a price, and we will say yes, no, or send ours.',
        'long',
      ),
      f('custom.empty', 'Empty stack note', 'Nothing here yet. Tick something.'),
    ],
  },
  {
    id: 'about',
    name: 'About',
    path: '/#about',
    fields: [
      f('about.headline', 'Headline', 'We do the work behind the advice.'),
      f(
        'about.intro',
        'Line under the headline',
        'You look after your clients. We look after the office behind you.',
        'long',
      ),
      f('about.softHead', 'Tech Services, name (also in the menu)', 'Tech Services'),
      f(
        'about.soft',
        'Tech Services, text',
        'Software products for your team: websites, client apps, lead tracking, research tools and AI agents.',
        'long',
      ),
      f('about.peopleHead', 'Managed Services, name (also in the menu)', 'Managed Services'),
      f(
        'about.people',
        'Managed Services, text',
        'Our people advise you or do the work: research and GIFT City consulting, compliance, fund accounting, client service and training among them.',
        'long',
      ),
      f('about.teamHead', 'Team heading', 'Who you will talk to.'),
      f('about.team', 'Team (name, and what they do). Hidden while empty', [], 'list'),
    ],
  },
  {
    id: 'contact',
    name: 'Contact and questions',
    path: '/#contact',
    fields: [
      f('contact.headline', 'Headline', 'Talk to us.'),
      f(
        'contact.intro',
        'Line under the headline',
        'Ask about anything on the list, or about something that is not.',
        'long',
      ),
      f('contact.email', 'Email (hidden while empty)', '', 'blank'),
      f('contact.phone', 'Phone (hidden while empty)', '', 'blank'),
      f('contact.address', 'Address (hidden while empty)', '', 'blank'),
      f('contact.qHead', 'Questions heading', 'Questions people ask.'),
      f(
        'contact.questions',
        'Questions and answers',
        [
          {
            a: 'Can I pick only what I need?',
            b: 'Yes. Use Build your own and tick the services you want. The ready plans are there if you would rather not choose.',
          },
          {
            a: 'Who sets the price?',
            b: 'Ready plans have a set price. For your own list you can suggest one. We accept it, decline it, or reply with ours.',
          },
          {
            a: 'Do I pay on this website?',
            b: 'No. You send a request here and we reply by email. Nothing is charged on the site.',
          },
          {
            a: 'What is the difference between Tech Services and Managed Services?',
            b: 'Tech Services are software your team uses. With Managed Services, our people advise you or do the work for you. You can mix both in one request.',
          },
          {
            a: 'Where is my data kept?',
            b: 'When you use our software, your data stays on your own server.',
          },
        ],
        'list',
      ),
    ],
  },
  {
    id: 'privacy',
    name: 'Privacy',
    path: '/privacy',
    fields: [
      f('privacy.headline', 'Headline', 'Privacy.'),
      f('privacy.note', 'Notice at the top (leave empty to remove)', DRAFT, 'blank'),
      f(
        'privacy.body',
        'Sections',
        [
          {
            a: 'What we collect',
            b: 'Your name, company and work email, the services you pick, any price you suggest, and any message you write to us.',
          },
          { a: 'Why', b: 'To answer your request. That is the only thing this form is for.' },
          { a: 'Who sees it', b: 'The TimesArrow people who handle requests.' },
          {
            a: 'What stays in your browser',
            b: 'Your ticked services and your choice of light or dark mode, so they are still there when you come back.',
          },
          { a: 'How long we keep it', b: 'To be confirmed.' },
          { a: 'Seeing or deleting your details', b: 'Write to us with the contact form and we will do it.' },
        ],
        'list',
      ),
    ],
  },
  {
    id: 'terms',
    name: 'Terms',
    path: '/terms',
    fields: [
      f('terms.headline', 'Headline', 'Terms.'),
      f('terms.note', 'Notice at the top (leave empty to remove)', DRAFT, 'blank'),
      f(
        'terms.body',
        'Sections',
        [
          {
            a: 'Sending a request',
            b: 'A request is not a purchase. Nothing is agreed until we confirm it with you by email.',
          },
          {
            a: 'Prices',
            b: 'Prices on this site are in Indian rupees. Tax and billing period: to be confirmed.',
          },
          { a: 'Prices you suggest', b: 'We may accept, decline, or reply with our own price.' },
          { a: 'Work done by our people', b: 'We agree what is included with you before any work starts.' },
          { a: 'Law', b: 'To be confirmed.' },
        ],
        'list',
      ),
    ],
  },
];

export const PICTURES = [
  {
    id: 'worried',
    name: 'Home, before anything is ticked',
    src: '/art/desk-worried.webp',
    width: 1250,
    height: 1040,
    alt: 'Ink sketch of a worried man holding his head behind a desk',
  },
  {
    id: 'calm',
    name: 'Home, after something is ticked',
    src: '/art/desk-calm.webp',
    width: 1248,
    height: 1230,
    alt: 'Ink sketch of a relaxed man behind his desk',
  },
  {
    id: 'talk',
    name: 'About',
    src: '/art/desk-talk.webp',
    width: 960,
    height: 850,
    alt: 'Ink sketch of two men talking across a table over a glass of tea',
  },
] as const;

export const FIELD: Record<string, Field> = Object.fromEntries(
  [...PAGES.flatMap(p => p.fields), ...PICTURES.map(p => f(`pic.${p.id}`, 'Description', p.alt, 'long'))].map(
    x => [x.key, x],
  ),
);
