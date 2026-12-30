from django.urls import path

from . import portal, public

urlpatterns = [
    path('api/site', public.site),
    path('api/requests', public.send_request),
    path('api/messages', public.send_message),

    # the three addresses that must work before anyone is signed in
    path('api/admin/me', portal.me, name='open'),
    path('api/admin/login', portal.sign_in, name='open'),
    path('api/admin/logout', portal.sign_out, name='open'),

    path('api/admin/password', portal.change_password),
    path('api/admin/waiting', portal.waiting),
    path('api/admin/requests', portal.requests),
    path('api/admin/requests/<int:pk>/preview', portal.preview_answer),
    path('api/admin/requests/<int:pk>/answer', portal.answer_request),
    path('api/admin/messages', portal.messages),
    path('api/admin/messages/<int:pk>/answer', portal.answer_message),
    path('api/admin/catalogue', portal.catalogue),
    path('api/admin/services', portal.add_service),
    path('api/admin/services/<slug:slug>', portal.edit_service),
    path('api/admin/plans/<slug:slug>', portal.edit_plan),
    path('api/admin/text', portal.edit_text),
    path('api/admin/settings', portal.edit_settings),
    path('api/admin/media/<slug:slot>', portal.media),
]
