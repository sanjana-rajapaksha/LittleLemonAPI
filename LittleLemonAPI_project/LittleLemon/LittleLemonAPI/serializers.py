from rest_framework import serializers
from .models import Cart, Category, MenuItem ,Order, OrderItem
from django.contrib.auth.models import User

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'slug', 'title']

class MenuItemSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source='category',
        write_only=True
    )

    class Meta:
        model = MenuItem
        fields = [
            'id',
            'slug',
            'title',
            'price',
            'featured',
            'category',
            'category_id',
            'short_description',
            'description',
            'dietary_tag',
            'available',
            'prep_time',
            'image',
            'image_alt',
            'portion',
            'calories',
        ]

class CartSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cart
        fields = ['id', 'menuitem', 'quantity', 'unit_price', 'price']
        read_only_fields = ['id', 'unit_price', 'price']

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'menuitem', 'quantity', 'unit_price', 'price']
        read_only_fields = ['id', 'unit_price', 'price']

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = Order
        fields = ['id','user','delivery_crew','status','total','date', 'items']
        read_only_fields = ['id', 'user', 'total', 'date']

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email']

class DeliveryCrewOrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status']
