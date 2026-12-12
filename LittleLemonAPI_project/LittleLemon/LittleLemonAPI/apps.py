from django.apps import AppConfig


class LittlelemonapiConfig(AppConfig):
    name = 'LittleLemonAPI'

    def ready(self):
        from . import signals  # noqa: F401
