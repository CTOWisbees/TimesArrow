from django.db import migrations

from site_core.catalogue import fill


def forwards(apps, schema_editor):
    fill(apps.get_model('site_core', 'Plan'), apps.get_model('site_core', 'Service'))


class Migration(migrations.Migration):
    dependencies = [('site_core', '0001_tables')]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
