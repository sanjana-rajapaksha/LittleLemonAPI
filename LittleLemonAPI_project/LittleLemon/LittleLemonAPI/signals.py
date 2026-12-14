from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import CustomerProfile


@receiver(post_save, sender=User)
def create_customer_profile(sender, instance, created, **kwargs):
    if kwargs.get('raw'):
        return
    if created:
        CustomerProfile.objects.get_or_create(user=instance)
