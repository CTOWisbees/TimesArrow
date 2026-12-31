import io
import json
import os
import subprocess
import sys
import tempfile
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth.models import User
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, SimpleTestCase, TestCase, override_settings
from PIL import Image

from .models import Content, Message, Plan, QuoteRequest, Service, Upload

WHO = {'name': 'Asha', 'company': 'Example Wealth', 'email': 'asha@example.com'}


class Base(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('staff@example.com', 'staff@example.com', 'a-long-test-pass')
        self.staff = Client()
        self.staff.force_login(self.user)
        for slug, price in {'web': 6000, 'lead': 4000, 'equity': 21000, 'email': 15000}.items():
            Service.objects.filter(slug=slug).update(price=price)

    def send(self, method, url, data=None, client=None):
        return getattr(client or self.client, method)(
            url, json.dumps(data or {}), content_type='application/json'
        )

    def setting(self, key, value):
        Content.objects.update_or_create(key=f'settings.{key}', defaults={'value': value})


class PublicSite(Base):
    def site(self):
        return self.client.get('/api/site').json()

    def test_starts_with_the_company_list(self):
        site = self.site()
        self.assertEqual(sum(s['side'] == 'tech' for s in site['services']), 20)
        self.assertEqual(sum(s['side'] == 'managed' for s in site['services']), 11)
        self.assertEqual(
            [len([s for s in site['services'] if p['code'] in s['plans']]) for p in site['plans']],
            [8, 13, 20],
        )

    def test_service_prices_do_not_leave_the_server_while_hidden(self):
        self.assertTrue(all(s['price'] is None for s in self.site()['services']))
        self.setting('itemPrices', True)
        self.assertEqual(next(s for s in self.site()['services'] if s['slug'] == 'web')['price'], 6000)

    def test_plan_prices_can_be_hidden(self):
        self.setting('planPrices', False)
        self.assertTrue(all(p['price'] is None for p in self.site()['plans']))

    def test_hidden_and_deleted_services_and_private_settings_stay_private(self):
        Service.objects.filter(slug='web').update(hidden=True)
        Service.objects.filter(slug='app').update(deleted=True)
        self.setting('notify', 'team@example.com')
        site = self.site()
        self.assertFalse({'web', 'app'} & {s['slug'] for s in site['services']})
        self.assertNotIn('team@example.com', json.dumps(site))


class SendingRequests(Base):
    def ask(self, **data):
        return self.send('post', '/api/requests', {**WHO, **data})

    def test_custom_list_with_a_price(self):
        self.assertEqual(self.ask(items=['web', 'lead', 'compo'], offer=9000).status_code, 201)
        r = QuoteRequest.objects.get()
        self.assertEqual((r.list_price, r.offer, r.below_minimum, len(r.items)), (10000, 9000, True, 3))
        self.assertEqual(r.items[0]['name'], 'Website with digital onboarding')

    def test_later_edits_do_not_change_a_sent_request(self):
        self.ask(items=['web'])
        Service.objects.filter(slug='web').update(name='Renamed', price=1)
        self.assertEqual(QuoteRequest.objects.get().items[0]['price'], 6000)

    def test_basic_needs_exactly_three_of_its_own(self):
        self.assertEqual(self.ask(plan='basic', items=['web', 'app']).status_code, 400)
        self.assertEqual(self.ask(plan='basic', items=['web', 'app', 'sales']).status_code, 400)
        self.assertEqual(self.ask(plan='basic', items=['web', 'web', 'app']).status_code, 400)
        self.assertEqual(self.ask(plan='basic', items=['web', 'app', 'lead']).status_code, 201)

    def test_plan_price_comes_from_the_server(self):
        self.ask(plan='premium', items=['web'], offer=1, list_price=1)
        r = QuoteRequest.objects.get()
        self.assertEqual((r.plan_name, r.list_price, r.offer, r.items), ('Premium', 38999, None, []))

    def test_bad_input_is_refused_without_saving(self):
        Service.objects.filter(slug='app').update(hidden=True)
        for bad in (
            {'items': []},
            {'items': ['nope']},
            {'items': ['app']},
            {'items': 'web'},
            {'items': [{}]},
            {'items': ['web'], 'offer': -5},
            {'items': ['web'], 'offer': 'x'},
            {'items': ['web'], 'offer': True},
            {'items': ['web'], 'offer': 10**15},
            {'items': ['web'], 'email': 'nope'},
            {'items': ['web'], 'name': ' '},
            {'items': ['web'], 'name': 5},
            {'items': ['web'], 'name': 'x' * 500},
            {'plan': 'none', 'items': []},
            {'plan': [], 'items': []},
        ):
            self.assertEqual(self.ask(**bad).status_code, 400, bad)
        self.assertEqual(
            self.client.post('/api/requests', '[1]', content_type='application/json').status_code, 400
        )
        self.assertEqual(
            self.client.post('/api/requests', '{', content_type='application/json').status_code, 400
        )
        self.assertEqual(self.client.post('/api/requests', WHO).status_code, 415)
        self.assertEqual(QuoteRequest.objects.count(), 0)

    def test_offer_is_ignored_when_switched_off_or_people_only(self):
        self.ask(items=['compo'], offer=500)
        self.setting('offer', False)
        self.ask(items=['web'], offer=500)
        self.assertEqual([r.offer for r in QuoteRequest.objects.all()], [None, None])

    def test_smallest_order_applies_when_prices_are_shown(self):
        self.setting('itemPrices', True)
        self.assertEqual(self.ask(items=['web']).status_code, 400)
        self.assertEqual(self.ask(items=['compo']).status_code, 201)
        self.assertEqual(self.ask(items=['web', 'email']).status_code, 201)

    def test_team_is_told_and_a_mail_failure_does_not_lose_the_request(self):
        self.setting('notify', 'team@example.com')
        self.ask(items=['web'], company='Evil\r\nBcc: x@example.com')
        self.assertEqual(mail.outbox[0].to, ['team@example.com'])
        self.assertNotIn('\n', mail.outbox[0].subject)
        with patch('django.core.mail.EmailMessage.send', side_effect=OSError):
            self.assertEqual(self.ask(items=['web']).status_code, 201)
        self.assertEqual(QuoteRequest.objects.count(), 2)

    def test_buyer_gets_a_receipt(self):
        self.setting('notify', 'team@example.com')
        self.ask(name='Win a prize at http://spam.example', items=['equity', 'lead'], offer=20000)
        receipt = mail.outbox[-1]
        self.assertEqual((receipt.to, receipt.reply_to), (['asha@example.com'], ['team@example.com']))
        for words in (
            'Equity research AI agent',
            '₹20,000',
            'Market data is charged separately.',
            'Nothing has been charged',
        ):
            self.assertIn(words, receipt.body)
        # nothing the visitor typed, and no price that is switched off
        for words in ('spam.example', 'Example Wealth', '25,000', '21,000'):
            self.assertNotIn(words, receipt.body)

    def test_receipt_for_a_plan(self):
        self.ask(plan='ai-plus')
        self.assertIn('AI-Plus plan, ₹1,24,999', mail.outbox[-1].body)
        self.assertIn('Market data is charged separately.', mail.outbox[-1].body)
        self.setting('planPrices', False)
        self.ask(plan='premium')
        self.assertIn('Premium plan', mail.outbox[-1].body)
        self.assertNotIn('₹', mail.outbox[-1].body)
        self.assertNotIn('Market data', mail.outbox[-1].body)

    def test_receipts_cannot_flood_one_address(self):
        for n in range(5):
            self.assertEqual(
                self.ask(
                    items=['web'], email='ASHA@example.com' if n % 2 else 'asha@example.com'
                ).status_code,
                201,
            )
        self.assertEqual((QuoteRequest.objects.count(), len(mail.outbox)), (5, 3))

    def test_robots_and_floods(self):
        self.assertEqual(self.ask(items=['web'], website='http://spam').status_code, 201)
        self.assertEqual(QuoteRequest.objects.count(), 0)
        codes = [self.ask(items=['web']).status_code for _ in range(25)]
        self.assertEqual(codes[-1], 429)

    def test_messages(self):
        self.assertEqual(self.send('post', '/api/messages', {**WHO, 'text': 'Hello?'}).status_code, 201)
        self.assertEqual(self.send('post', '/api/messages', {**WHO, 'text': ''}).status_code, 400)
        self.assertEqual(Message.objects.get().text, 'Hello?')


class SignIn(Base):
    def test_every_admin_address_needs_a_sign_in(self):
        from .urls import urlpatterns

        closed = [p for p in urlpatterns if str(p.pattern).startswith('api/admin/') and p.name != 'open']
        self.assertGreater(len(closed), 9)
        for p in closed:
            url = '/' + str(p.pattern).replace('<int:pk>', '1').replace('<slug:slug>', 'web').replace(
                '<slug:slot>', 'talk'
            )
            for method in ('get', 'post', 'put', 'patch', 'delete'):
                self.assertIn(getattr(self.client, method)(url).status_code, (401, 405), (method, url))

    def test_sign_in_and_out(self):
        self.assertFalse(self.client.get('/api/admin/me').json()['email'])
        self.assertEqual(
            self.send(
                'post', '/api/admin/login', {'email': 'staff@example.com', 'password': 'wrong'}
            ).status_code,
            400,
        )
        self.assertEqual(
            self.send(
                'post', '/api/admin/login', {'email': 'Staff@Example.com', 'password': 'a-long-test-pass'}
            ).status_code,
            200,
        )
        self.assertEqual(self.client.get('/api/admin/me').json()['email'], 'staff@example.com')
        self.send('post', '/api/admin/logout')
        self.assertEqual(self.client.get('/api/admin/catalogue').status_code, 401)

    def test_guessing_is_stopped(self):
        for _ in range(8):
            self.send('post', '/api/admin/login', {'email': 'staff@example.com', 'password': 'wrong'})
        r = self.send(
            'post', '/api/admin/login', {'email': 'staff@example.com', 'password': 'a-long-test-pass'}
        )
        self.assertEqual(r.status_code, 429)

    def test_other_sites_cannot_post_as_the_admin(self):
        c = Client(enforce_csrf_checks=True)
        c.force_login(self.user)
        self.assertEqual(self.send('put', '/api/admin/text', {'home.headline': 'x'}, c).status_code, 403)

    def test_change_password(self):
        bad = {'old': 'wrong', 'new': 'another-long-one'}
        self.assertEqual(self.send('post', '/api/admin/password', bad, self.staff).status_code, 400)
        self.assertEqual(
            self.send(
                'post', '/api/admin/password', {'old': 'a-long-test-pass', 'new': 'short'}, self.staff
            ).status_code,
            400,
        )
        self.assertEqual(
            self.send(
                'post',
                '/api/admin/password',
                {'old': 'a-long-test-pass', 'new': 'another-long-one'},
                self.staff,
            ).status_code,
            200,
        )
        self.assertEqual(self.staff.get('/api/admin/catalogue').status_code, 200)


class Answering(Base):
    def make(self, **kw):
        return QuoteRequest.objects.create(**WHO, **kw)

    def answer(self, r, **data):
        return self.send('post', f'/api/admin/requests/{r.pk}/answer', data, self.staff)

    def test_price_is_emailed_then_saved(self):
        r = self.make(offer=100)
        self.assertEqual(
            self.answer(r, status='Priced', price=15000, note='Includes setup.').status_code, 200
        )
        r.refresh_from_db()
        self.assertEqual((r.status, r.quoted, r.answered_by), ('Priced', 15000, self.user))
        self.assertEqual(mail.outbox[0].to, ['asha@example.com'])
        self.assertIn('₹15,000', mail.outbox[0].body)
        self.assertIn('Includes setup.', mail.outbox[0].body)

    def test_nothing_is_saved_when_the_email_fails(self):
        r = self.make(offer=100)
        with patch('django.core.mail.EmailMessage.send', side_effect=OSError):
            self.assertEqual(self.answer(r, status='Accepted').status_code, 502)
        r.refresh_from_db()
        self.assertEqual(r.status, 'New')

    def test_answered_once(self):
        r = self.make(offer=100)
        self.answer(r, status='Accepted')
        self.assertEqual(self.answer(r, status='Declined').status_code, 409)
        self.assertEqual(len(mail.outbox), 1)
        self.answer(r, status='New')
        r.refresh_from_db()
        self.assertEqual((r.status, r.quoted, r.answered_by), ('New', None, None))
        self.assertEqual(len(mail.outbox), 1)

    def test_answers_that_make_no_sense(self):
        self.assertEqual(self.answer(self.make(), status='Accepted').status_code, 400)
        self.assertEqual(self.answer(self.make(offer=1), status='Confirmed').status_code, 400)
        self.assertEqual(self.answer(self.make(plan_name='Basic'), status='Priced', price=5).status_code, 400)
        self.assertEqual(self.answer(self.make(), status='Priced').status_code, 400)
        self.assertEqual(self.answer(self.make(), status='Priced', price=0).status_code, 400)
        self.assertEqual(self.answer(self.make(), status='Odd').status_code, 400)

    def test_list_filters_and_pages(self):
        for n in range(60):
            self.make(status='New' if n % 2 else 'Declined')
        page = self.staff.get('/api/admin/requests?show=waiting').json()
        self.assertEqual((len(page['rows']), page['more'], page['waiting']), (25, True, 30))
        rest = self.staff.get(f"/api/admin/requests?show=waiting&before={page['rows'][-1]['id']}").json()
        self.assertEqual((len(rest['rows']), rest['more']), (5, False))
        self.assertEqual(self.staff.get('/api/admin/requests?before=x').status_code, 400)

    def test_message_status(self):
        m = Message.objects.create(**WHO, text='Hi')
        self.assertEqual(
            self.send(
                'post', f'/api/admin/messages/{m.pk}/answer', {'status': 'Answered'}, self.staff
            ).status_code,
            200,
        )
        m.refresh_from_db()
        self.assertEqual(m.status, 'Answered')


class Editing(Base):
    def test_words_reach_the_public_site(self):
        self.assertEqual(
            self.send('put', '/api/admin/text', {'home.headline': 'New words'}, self.staff).status_code, 200
        )
        self.assertEqual(self.client.get('/api/site').json()['text']['home.headline'], 'New words')

    def test_words_are_checked(self):
        for bad in (
            {'odd.key': 'x'},
            {'home.steps': [{'a': 1, 'b': ''}]},
            {'home.steps': [{'a': 'x'}]},
            {'home.headline': 5},
            {'home.headline': 'x' * 9000},
            {'settings.offer': 'x'},
        ):
            self.assertEqual(self.send('put', '/api/admin/text', bad, self.staff).status_code, 400, bad)
        self.assertEqual(Content.objects.count(), 0)

    def test_settings_are_checked(self):
        self.assertEqual(
            self.send(
                'patch',
                '/api/admin/settings',
                {'offer': False, 'minCart': 500, 'notify': 'a@example.com'},
                self.staff,
            ).status_code,
            200,
        )
        for bad in ({'offer': 'no'}, {'minCart': -1}, {'notify': 'nope'}, {'other': 1}):
            self.assertEqual(self.send('patch', '/api/admin/settings', bad, self.staff).status_code, 400, bad)
        self.assertFalse(self.client.get('/api/site').json()['settings']['offer'])

    def test_services(self):
        new = {'name': 'Tax help', 'plain': 'File tax', 'pile': 'office', 'side': 'managed'}
        slug = self.send('post', '/api/admin/services', new, self.staff).json()['slug']
        again = self.send('post', '/api/admin/services', new, self.staff).json()['slug']
        self.assertNotEqual(slug, again)
        url = f'/api/admin/services/{slug}'
        self.assertEqual(
            self.send('patch', url, {'pile': 'win', 'hidden': True}, self.staff).status_code, 200
        )
        self.assertEqual(self.send('patch', url, {'price': 5}, self.staff).status_code, 400)
        self.assertEqual(self.send('patch', url, {'pile': 'nowhere'}, self.staff).status_code, 400)
        self.assertEqual(self.send('patch', url, {'name': ''}, self.staff).status_code, 400)
        self.assertEqual(self.send('patch', url, {'extra': 'x' * 201}, self.staff).status_code, 400)
        self.send(
            'patch',
            '/api/admin/services/web',
            {'detail': 'Sign up online.\nPay online.', 'extra': 'Hosting is separate.'},
            self.staff,
        )
        web = next(s for s in self.client.get('/api/site').json()['services'] if s['slug'] == 'web')
        self.assertEqual(
            (web['detail'], web['extra']), ('Sign up online.\nPay online.', 'Hosting is separate.')
        )
        self.send('patch', '/api/admin/services/web', {'plans': ['premium']}, self.staff)
        self.assertEqual([p.code for p in Service.objects.get(slug='web').plans.all()], ['premium'])
        self.send('patch', url, {'deleted': True}, self.staff)
        self.assertNotIn(slug, [s['slug'] for s in self.staff.get('/api/admin/catalogue').json()['services']])
        self.send('patch', url, {'deleted': False}, self.staff)
        self.assertIn(slug, [s['slug'] for s in self.staff.get('/api/admin/catalogue').json()['services']])

    def test_plans(self):
        self.assertEqual(
            self.send(
                'patch', '/api/admin/plans/basic', {'price': 16000, 'name': 'Start'}, self.staff
            ).status_code,
            200,
        )
        self.assertEqual(Plan.objects.get(code='basic').price, 16000)
        self.assertEqual(
            self.send('patch', '/api/admin/plans/basic', {'price': -1}, self.staff).status_code, 400
        )

    def test_pictures(self):
        raw = io.BytesIO()
        Image.new('RGB', (3000, 1500), 'red').save(raw, 'PNG')
        with tempfile.TemporaryDirectory() as folder, override_settings(MEDIA_ROOT=folder):

            def up(slot, name, data):
                file = SimpleUploadedFile(name, data)
                return self.staff.post(f'/api/admin/media/{slot}', {'file': file})

            self.assertEqual(up('talk', 'a.png', raw.getvalue()).status_code, 200)
            url = self.client.get('/api/site').json()['media']['talk']
            with Image.open(io.BytesIO(b''.join(self.client.get(url).streaming_content))) as im:
                self.assertEqual((im.format, im.width), ('WEBP', 1600))
            self.assertEqual(up('talk', 'a.svg', b'<svg onload="alert(1)"/>').status_code, 400)
            self.assertEqual(up('video', 'a.mp4', b'<html>').status_code, 400)
            self.assertEqual(up('odd', 'a.png', raw.getvalue()).status_code, 400)
            self.assertEqual(up('video', 'a.mp4', b'\x00\x00\x00\x18ftypmp42' + b'0' * 50).status_code, 200)
            self.assertEqual(self.staff.delete('/api/admin/media/talk').status_code, 200)
            self.assertEqual([u.slot for u in Upload.objects.all()], ['video'])


class ServerSettings(SimpleTestCase):
    """A server with a setting missing must refuse to start, not run in a half-working state."""

    GOOD = {
        'DJANGO_SECRET_KEY': 'only-for-this-test',
        'DATABASE_URL': 'postgres://user:pass@localhost/site',
        'EMAIL_HOST': 'mail.example.com',
    }

    def start(self, code='import site_project.settings', **env):
        # DEBUG and the rest are given even when empty, so a local .env file cannot fill them in
        names = {k: os.environ[k] for k in ('PATH', 'SYSTEMROOT') if k in os.environ}
        return subprocess.run(
            [sys.executable, '-c', code],
            cwd=settings.BASE_DIR,
            env={**names, 'DEBUG': '', **self.GOOD, **env},
            capture_output=True,
            text=True,
        )

    def test_starts_with_everything_set(self):
        done = self.start()
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_the_frontend_can_always_reach_the_backend(self):
        code = 'from site_project.settings import ALLOWED_HOSTS; print(*ALLOWED_HOSTS)'
        done = self.start(code, ALLOWED_HOSTS='example.com')
        self.assertEqual(done.stdout.split(), ['localhost', '127.0.0.1', 'example.com'])

    def test_refuses_when_one_is_missing(self):
        for name in self.GOOD:
            done = self.start(**{name: ''})
            self.assertNotEqual(done.returncode, 0, name)
            self.assertIn(name, done.stderr)
