"""The starting list, from the company's "Tech & Managed Services" sheet. After the first
migration the admin portal owns this data; editing this file does not change a running site.

The plain wording and the four groups are design wording, not from the sheet.

Prices of single services are hidden from visitors, so they are not in this file. They come from
prices.json, {"web": 1000, ...}, which is kept out of Git; without it they start empty.
"""

import json
from pathlib import Path

# code, name, price, pick
PLANS = [
    ('basic', 'Basic', 14999, 3),
    ('premium', 'Premium', 38999, None),
    ('ai-plus', 'AI-Plus', 124999, None),
]
B, P, A = 'basic', 'premium', 'ai-plus'

# slug, pile, plain words, name, plans
SOFTWARE = [
    ('web', 'win', 'Open accounts on your website', 'Website with digital onboarding', (B, P, A)),
    ('lead', 'win', 'Keep track of every lead', 'Lead management tool', (B, P, A)),
    ('dma', 'win', 'Send newsletters and social posts', 'Digital marketing automation', (P, A)),
    ('dmai', 'win', 'Run campaigns and score leads', 'AI-powered marketing', (P, A)),
    ('sales', 'win', 'Make sales calls with AI', 'Outbound sales voice agent', (A,)),
    ('equity', 'invest', 'Research shares with AI', 'Equity research AI agent', (A,)),
    ('mfr', 'invest', 'Research mutual funds with AI', 'Mutual fund research AI agent', (A,)),
    ('pms', 'invest', 'Manage and analyse portfolios', 'Portfolio management and analytics', (A,)),
    ('mfo', 'invest', 'Place mutual fund orders', 'Mutual fund order management integration', (P, A)),
    ('app', 'care', 'Give clients a mobile app', 'Mobile app for logged-in clients', (B, P, A)),
    ('crm', 'care', 'See every client in one place', 'CRM and client dashboard', (B, P, A)),
    ('support', 'care', 'Answer questions by chat', 'Support portal with AI chatbot', (P, A)),
    ('email', 'care', 'Answer emails with AI', 'AI email agent', (A,)),
    ('voice', 'care', 'Answer calls with AI', 'AI voice agent for service', (A,)),
    ('forum', 'care', 'Let clients talk to each other', 'Investor community forum', (B, P, A)),
    ('will', 'care', 'Let clients write a will', 'White-label will-writing app', (B, P, A)),
    ('ops', 'office', 'Automate three routine jobs', 'Operations management software', (B, P, A)),
    ('bud', 'office', 'See how the business is doing', 'Business update dashboard', (P, A)),
    ('hrms', 'office', 'Write HR letters', 'HRMS and HR automation', (B, P, A)),
    ('comp', 'office', 'Check documents against the rules', 'Compliance review AI agent', (A,)),
]
# slug, pile, plain words, name
PEOPLE = [
    ('oplife', 'win', 'Sign clients up and process transactions', 'Operation lifecycle management'),
    ('research', 'invest', 'Get help with research', 'Research consulting'),
    ('licence', 'invest', '', 'Investment advisory licence'),
    ('liq', 'invest', 'Keep enough cash ready', 'Liquidity management'),
    ('fund', 'invest', 'Keep the fund accounts', 'Fund accounting and NAV services'),
    ('cso', 'care', 'Look after your clients for you', 'Client service outsourcing'),
    ('compo', 'office', 'Handle your compliance work', 'Compliance outsourcing'),
    ('proc', 'office', 'Automate repeated work', 'Process automation services'),
    ('impl', 'office', 'Set up your systems', 'System implementation assistance'),
    ('gift', 'office', 'Get advice on GIFT City', 'GIFT City consulting'),
    ('train', 'office', 'Train your team', 'Training'),
]

# slug: what the buyer gets. Only what the sheet spells out; the rest stay empty until the company fills them in.
DETAILS = {
    'dma': 'Bulk email, posts made from templates, publishing to several social networks, a link to your website, and traffic figures from Google Analytics.',
    'dmai': 'Marketing automated from end to end, with campaign management and lead scoring done for you.',
    'ops': 'Any three automations you choose, such as research reports or portfolio rebalancing.',
    'hrms': 'Offer letters, joining letters, relieving letters and employee notifications.',
    'mfo': 'Connects to BSE StAR MF, NSE MFSS, MFU, CAMS and KFintech.',
    'email': 'Answers incoming email questions, sends outgoing email, and includes a chatbot.',
    'voice': 'Handles both incoming and outgoing calls.',
    'equity': 'Customised for your firm. It works from your knowledge base and does not connect to other outside systems.',
    'pms': 'Built for institutions.',
    'research': 'Mutual funds, equity and bonds.',
    'impl': 'Help with systems such as Wealth Spectrum and Bloomberg.',
    'oplife': 'Client onboarding, anti-money-laundering checks, transaction processing, reconciliations and client statements.',
    'train': 'Research, operations productivity, tech literacy and sales productivity.',
}
EXTRAS = {'equity': 'Market data is charged separately.'}


def prices():
    file = Path(__file__).resolve().parent.parent / 'prices.json'
    return json.loads(file.read_text()) if file.exists() else {}


def fill(Plan, Service):
    known = prices()
    plans = {
        code: Plan.objects.create(code=code, name=name, price=price, pick=pick, order=n)
        for n, (code, name, price, pick) in enumerate(PLANS)
    }
    for n, (slug, pile, plain, name, codes) in enumerate(SOFTWARE):
        service = Service.objects.create(
            slug=slug, pile=pile, plain=plain, name=name, price=known.get(slug), side='tech', order=n
        )
        service.plans.set([plans[c] for c in codes])
    for n, (slug, pile, plain, name) in enumerate(PEOPLE, start=len(SOFTWARE)):
        Service.objects.create(slug=slug, pile=pile, plain=plain, name=name, side='managed', order=n)


def fill_details(Service):
    """Never writes over words the company has already changed."""
    for field, values in (('detail', DETAILS), ('extra', EXTRAS)):
        for slug, words in values.items():
            Service.objects.filter(slug=slug, **{field: ''}).update(**{field: words})
