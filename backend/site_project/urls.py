from django.conf import settings
from django.urls import include
from django.urls import path as route
from django.views.static import serve


def media(request, path):
    return serve(request, path, document_root=settings.MEDIA_ROOT)


urlpatterns = [
    route('', include('site_core.urls')),
    # On the server Nginx should answer /media/ itself: it is faster, and Safari needs it to play video.
    route('media/<path:path>', media),
]
