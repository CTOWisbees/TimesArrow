from django.conf import settings
from django.db import models


class Service(models.Model):
    SIDES = [('tech', 'Tech Services'), ('managed', 'Managed Services')]
    PILES = [
        ('win', 'Winning clients'),
        ('invest', 'Investing their money'),
        ('care', 'Looking after clients'),
        ('office', 'Running the office'),
    ]

    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=120)
    plain = models.CharField(max_length=120, blank=True, help_text='What visitors read, in plain words')
    detail = models.TextField(blank=True, help_text='What the buyer gets')
    extra = models.CharField(max_length=200, blank=True, help_text='A cost on top of the price, always shown')
    side = models.CharField(max_length=10, choices=SIDES)
    pile = models.CharField(max_length=10, choices=PILES)
    price = models.PositiveIntegerField(null=True, blank=True)
    plans = models.ManyToManyField('Plan', blank=True, related_name='services')
    hidden = models.BooleanField(default=False)
    deleted = models.BooleanField(default=False, help_text='Kept so a delete can be undone')
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']


class Plan(models.Model):
    code = models.SlugField(unique=True)
    name = models.CharField(max_length=60)
    price = models.PositiveIntegerField()
    pick = models.PositiveSmallIntegerField(
        null=True, blank=True, help_text='Buyer picks this many; empty means all are included'
    )
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']


class Content(models.Model):
    """Saved wording and settings. The site falls back to its own default for any key not here."""

    key = models.CharField(max_length=80, unique=True)
    value = models.JSONField()
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name='+'
    )


class Upload(models.Model):
    """A picture or video that replaces the built-in one in its slot."""

    slot = models.SlugField(unique=True)
    file = models.FileField(upload_to='site')


class Person(models.Model):
    """What a visitor tells us about themselves."""

    created_at = models.DateTimeField(auto_now_add=True)
    name = models.CharField(max_length=120)
    company = models.CharField(max_length=160, blank=True)
    email = models.EmailField()
    answered_at = models.DateTimeField(null=True, blank=True)
    answered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name='+'
    )

    class Meta:
        abstract = True
        ordering = ['-id']


class QuoteRequest(Person):
    STATUSES = [(s, s) for s in ('New', 'Accepted', 'Declined', 'Confirmed', 'Priced')]

    plan_name = models.CharField(max_length=60, blank=True)
    items = models.JSONField(default=list, help_text='The services as they were when the request was sent')
    extras = models.JSONField(default=list, help_text='Costs on top, as they were when the request was sent')
    list_price = models.PositiveBigIntegerField(default=0)
    offer = models.PositiveBigIntegerField(null=True, blank=True)
    quoted = models.PositiveBigIntegerField(null=True, blank=True)
    below_minimum = models.BooleanField(default=False)
    status = models.CharField(max_length=12, choices=STATUSES, default='New', db_index=True)


class Message(Person):
    text = models.TextField()
    status = models.CharField(
        max_length=12, choices=[('New', 'New'), ('Answered', 'Answered')], default='New', db_index=True
    )


class Attempt(models.Model):
    """Counts sign-ins and form posts, so one visitor cannot flood them."""

    key = models.CharField(max_length=255)
    at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=['key', 'at'])]
