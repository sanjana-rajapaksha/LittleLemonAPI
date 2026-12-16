from decimal import Decimal
from django.db import models
from django.contrib.auth.models import User

ORDER_DELIVERY_FEE = Decimal('250.00')


# Create your models here.
class Category(models.Model):
    slug = models.SlugField()
    title = models.CharField(max_length=255,db_index=True)

    def __str__(self):
        return self.title



class MenuItem(models.Model):
    title = models.CharField(max_length=255, db_index=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, db_index=True)
    featured = models.BooleanField(default=False, db_index=True)
    category = models.ForeignKey(Category, on_delete=models.PROTECT)

    short_description = models.CharField(max_length=255, blank=True)
    description = models.TextField(blank=True)
    dietary_tag = models.CharField(max_length=50, blank=True)
    available = models.BooleanField(default=True, db_index=True)
    prep_time = models.PositiveIntegerField(null=True, blank=True)
    image = models.ImageField(upload_to='menu/', blank=True)

    slug = models.SlugField(max_length=255, unique=True)
    image_alt = models.CharField(max_length=255, blank=True)
    portion = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.title



class Cart(models.Model):
    user = models.ForeignKey(User,on_delete=models.CASCADE)
    menuitem = models.ForeignKey(MenuItem,on_delete=models.CASCADE)
    quantity = models.SmallIntegerField()
    unit_price = models.DecimalField(max_digits=10,decimal_places=2)
    price = models.DecimalField(max_digits=10,decimal_places=2)   

    class Meta:
        unique_together = ('menuitem','user') 

    def __str__(self):
        return f"{self.user.username} - {self.menuitem.title}"


class Order(models.Model):
    user = models.ForeignKey(User,on_delete=models.CASCADE)
    delivery_crew = models.ForeignKey(User,on_delete=models.SET_NULL,null=True,related_name="delivery_crew")
    status = models.BooleanField(db_index=True,default=0)
    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    total = models.DecimalField(max_digits=10,decimal_places=2)
    date = models.DateField(db_index=True)
    delivery_full_name = models.CharField(max_length=255, blank=True, default='')
    delivery_phone = models.CharField(max_length=20, blank=True, default='')
    delivery_address_line_1 = models.CharField(max_length=255, blank=True, default='')
    delivery_address_line_2 = models.CharField(max_length=255, blank=True, default='')
    delivery_city = models.CharField(max_length=100, blank=True, default='')
    delivery_postal_code = models.CharField(max_length=20, blank=True, default='')
    delivery_instructions = models.CharField(max_length=255, blank=True, default='')

    def __str__(self):
        return f"Order {self.id} - {self.user.username}"


class CustomerProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='customer_profile',
    )
    phone_number = models.CharField(max_length=20, blank=True, default='')
    address_line_1 = models.CharField(max_length=255, blank=True, default='')
    address_line_2 = models.CharField(max_length=255, blank=True, default='')
    city = models.CharField(max_length=100, blank=True, default='')
    postal_code = models.CharField(max_length=20, blank=True, default='')
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Profile - {self.user.username}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order,on_delete=models.CASCADE,related_name='items')
    menuitem = models.ForeignKey(MenuItem,on_delete=models.PROTECT)
    quantity = models.SmallIntegerField()
    unit_price = models.DecimalField(max_digits=10,decimal_places=2)
    price = models.DecimalField(max_digits=10,decimal_places=2)

    class Meta:
        unique_together = ('order','menuitem')

    def __str__(self):
        return f"{self.menuitem.title} - Order {self.order.id}"
