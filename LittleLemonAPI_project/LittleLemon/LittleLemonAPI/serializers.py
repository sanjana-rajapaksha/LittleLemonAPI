import re
from django.utils.text import slugify
from rest_framework import serializers
from djoser.serializers import (
    UserCreateSerializer as BaseUserCreateSerializer,
    UserSerializer as BaseUserSerializer,
)
from .models import Cart, Category, CustomerProfile, MenuItem, Order, OrderItem
from django.contrib.auth.models import User


PHONE_PATTERN = re.compile(r'^[+\d\s().-]+$')
POSTAL_CODE_PATTERN = re.compile(r'^[A-Za-z0-9\s-]{3,20}$')


def validate_phone_number_value(value):
    cleaned = (value or '').strip()
    if not cleaned:
        return ''
    if not PHONE_PATTERN.match(cleaned):
        raise serializers.ValidationError(
            'Phone number may only contain digits, spaces, +, -, parentheses, and periods.'
        )
    digits = re.sub(r'\D', '', cleaned)
    if len(digits) < 7 or len(digits) > 15:
        raise serializers.ValidationError(
            'Phone number must contain between 7 and 15 digits.'
        )
    return cleaned


def validate_postal_code_value(value):
    cleaned = (value or '').strip()
    if not cleaned:
        return ''
    if not POSTAL_CODE_PATTERN.match(cleaned):
        raise serializers.ValidationError(
            'Postal code must be 3 to 20 letters, digits, spaces, or hyphens.'
        )
    return cleaned

class CategorySerializer(serializers.ModelSerializer):
    slug = serializers.SlugField(
        max_length=50,
        required=False,
        allow_blank=True,
    )
    menu_item_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'slug', 'title', 'menu_item_count']
        read_only_fields = ['id', 'menu_item_count']

    def get_menu_item_count(self, obj):
        annotated = getattr(obj, 'menu_item_count_val', None)
        if annotated is not None:
            return annotated
        return obj.menuitem_set.count()

    def _generate_unique_slug(self, title, exclude_pk=None):
        base_slug = slugify(title or '')[:42] or 'category'
        candidate = base_slug
        counter = 2
        qs = Category.objects.all()
        if exclude_pk is not None:
            qs = qs.exclude(pk=exclude_pk)
        while qs.filter(slug__iexact=candidate).exists():
            suffix = f'-{counter}'
            candidate = f'{base_slug[:50 - len(suffix)]}{suffix}'
            counter += 1
        return candidate

    def validate_title(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError('Category name is required.')
        if len(cleaned) < 2:
            raise serializers.ValidationError('Category name must be at least 2 characters.')
        qs = Category.objects.filter(title__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('A category with this name already exists.')
        return cleaned

    def validate_slug(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            return ''
        qs = Category.objects.filter(slug__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('A category with this slug already exists.')
        return cleaned

    def create(self, validated_data):
        slug = (validated_data.get('slug') or '').strip()
        if not slug:
            validated_data['slug'] = self._generate_unique_slug(
                validated_data.get('title', '')
            )
        else:
            validated_data['slug'] = slug
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if 'slug' in validated_data:
            slug = (validated_data.get('slug') or '').strip()
            if not slug:
                validated_data.pop('slug')
            else:
                validated_data['slug'] = slug
        return super().update(instance, validated_data)

class MenuItemSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source='category',
        write_only=True
    )
    slug = serializers.SlugField(
        max_length=255,
        required=False,
        allow_blank=True,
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
        ]

    def _generate_unique_slug(self, title, exclude_pk=None):
        base_slug = slugify(title or '')[:240] or 'menu-item'
        candidate = base_slug
        counter = 2
        qs = MenuItem.objects.all()
        if exclude_pk is not None:
            qs = qs.exclude(pk=exclude_pk)
        while qs.filter(slug=candidate).exists():
            suffix = f'-{counter}'
            candidate = f'{base_slug[:255 - len(suffix)]}{suffix}'
            counter += 1
        return candidate

    def validate_slug(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            return ''
        qs = MenuItem.objects.filter(slug=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('A menu item with this slug already exists.')
        return cleaned

    def create(self, validated_data):
        slug = (validated_data.get('slug') or '').strip()
        if not slug:
            validated_data['slug'] = self._generate_unique_slug(
                validated_data.get('title', '')
            )
        else:
            validated_data['slug'] = slug
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if 'slug' in validated_data:
            slug = (validated_data.get('slug') or '').strip()
            if not slug:
                validated_data.pop('slug')
            else:
                validated_data['slug'] = slug
        return super().update(instance, validated_data)

class CartSerializer(serializers.ModelSerializer):
    menuitem_details = MenuItemSerializer(source='menuitem', read_only=True)

    class Meta:
        model = Cart
        fields = ['id', 'menuitem', 'menuitem_details', 'quantity', 'unit_price', 'price']
        read_only_fields = ['id', 'unit_price', 'price']

    def validate_menuitem(self, value):
        if value is not None and not value.available:
            raise serializers.ValidationError(
                f'"{value.title}" is currently unavailable and cannot be added to your cart.'
            )
        return value

    def validate_quantity(self, value):
        if value is None or value < 1:
            raise serializers.ValidationError('Quantity must be at least 1.')
        return value

    def validate(self, attrs):
        menuitem = attrs.get('menuitem') or (
            self.instance.menuitem if self.instance is not None else None
        )
        if menuitem is not None and not menuitem.available:
            raise serializers.ValidationError(
                {
                    'menuitem': [
                        f'"{menuitem.title}" is currently unavailable and cannot be ordered.'
                    ]
                }
            )
        return attrs

class OrderItemSerializer(serializers.ModelSerializer):
    menuitem_details = MenuItemSerializer(source='menuitem', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'menuitem', 'menuitem_details', 'quantity', 'unit_price', 'price']
        read_only_fields = ['id', 'unit_price', 'price']

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_username = serializers.CharField(
        source='user.username',
        read_only=True,
    )
    customer_name = serializers.SerializerMethodField()
    delivery_crew_username = serializers.CharField(
        source='delivery_crew.username',
        read_only=True,
        default=None,
    )
    delivery_crew_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Order
        fields = [
            'id',
            'user',
            'customer_username',
            'customer_name',
            'delivery_crew',
            'delivery_crew_username',
            'delivery_crew_name',
            'status',
            'delivery_fee',
            'total',
            'date',
            'delivery_full_name',
            'delivery_phone',
            'delivery_address_line_1',
            'delivery_address_line_2',
            'delivery_city',
            'delivery_postal_code',
            'delivery_instructions',
            'items',
        ]
        read_only_fields = [
            'id',
            'user',
            'customer_username',
            'customer_name',
            'delivery_crew_username',
            'delivery_crew_name',
            'delivery_fee',
            'total',
            'date',
            'delivery_full_name',
            'delivery_phone',
            'delivery_address_line_1',
            'delivery_address_line_2',
            'delivery_city',
            'delivery_postal_code',
            'delivery_instructions',
        ]

    def get_customer_name(self, obj):
        if not obj.user:
            return ''
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full_name or obj.user.username

    def get_delivery_crew_name(self, obj):
        if not obj.delivery_crew:
            return None
        full_name = f"{obj.delivery_crew.first_name} {obj.delivery_crew.last_name}".strip()
        return full_name or obj.delivery_crew.username

    def validate_delivery_crew(self, value):
        if value is None:
            return None
        if not value.groups.filter(name='Delivery Crew').exists():
            raise serializers.ValidationError(
                'Selected user must belong to the Delivery Crew group.'
            )
        return value


class OrderDeliveryInputSerializer(serializers.Serializer):
    delivery_full_name = serializers.CharField(max_length=255, required=False, allow_blank=True)
    delivery_phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    delivery_address_line_1 = serializers.CharField(max_length=255, required=False, allow_blank=True)
    delivery_address_line_2 = serializers.CharField(max_length=255, required=False, allow_blank=True)
    delivery_city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    delivery_postal_code = serializers.CharField(max_length=20, required=False, allow_blank=True)
    delivery_instructions = serializers.CharField(max_length=255, required=False, allow_blank=True)

    def validate_delivery_phone(self, value):
        return validate_phone_number_value(value)

    def validate_delivery_postal_code(self, value):
        return validate_postal_code_value(value)

    def validate(self, attrs):
        for field in (
            'delivery_full_name',
            'delivery_address_line_1',
            'delivery_address_line_2',
            'delivery_city',
            'delivery_instructions',
        ):
            if field in attrs and isinstance(attrs[field], str):
                attrs[field] = attrs[field].strip()
        return attrs


class CustomerProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)

    class Meta:
        model = CustomerProfile
        fields = [
            'id',
            'user',
            'username',
            'email',
            'first_name',
            'last_name',
            'phone_number',
            'address_line_1',
            'address_line_2',
            'city',
            'postal_code',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'user',
            'username',
            'email',
            'first_name',
            'last_name',
            'updated_at',
        ]

    def validate_phone_number(self, value):
        return validate_phone_number_value(value)

    def validate_postal_code(self, value):
        return validate_postal_code_value(value)

    def validate(self, attrs):
        for field in ('address_line_1', 'address_line_2', 'city'):
            if field in attrs and isinstance(attrs[field], str):
                attrs[field] = attrs[field].strip()

        line1 = attrs.get(
            'address_line_1',
            self.instance.address_line_1 if self.instance else '',
        )
        line2 = attrs.get(
            'address_line_2',
            self.instance.address_line_2 if self.instance else '',
        )

        if line1 and len(line1) < 3:
            raise serializers.ValidationError({
                'address_line_1': 'Address line 1 must be at least 3 characters.'
            })

        if line2 and not line1:
            raise serializers.ValidationError({
                'address_line_1': 'Address line 1 is required when providing address line 2.'
            })

        return attrs

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']


class ManagerUserListSerializer(serializers.ModelSerializer):
    groups = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field='name',
    )

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'is_active',
            'groups',
        ]
        read_only_fields = fields


class CurrentUserSerializer(BaseUserSerializer):
    groups = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field='name',
    )

    class Meta(BaseUserSerializer.Meta):
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'is_superuser',
            'groups',
        ]
        read_only_fields = ['id', 'username', 'is_superuser', 'groups']

    def validate_email(self, value):
        normalized = (value or '').strip()
        if not normalized:
            raise serializers.ValidationError('Email address is required.')
        qs = User.objects.filter(email__iexact=normalized)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return normalized

    def validate_first_name(self, value):
        return (value or '').strip()

    def validate_last_name(self, value):
        return (value or '').strip()


class CustomUserCreateSerializer(BaseUserCreateSerializer):
    class Meta(BaseUserCreateSerializer.Meta):
        model = User
        fields = [
            'id',
            'username',
            'email',
            'password',
            'first_name',
            'last_name',
        ]
        extra_kwargs = {
            'email': {'required': True},
            'first_name': {'required': False},
            'last_name': {'required': False},
        }

    def validate_email(self, value):
        normalized = (value or '').strip()
        if not normalized:
            raise serializers.ValidationError('Email address is required.')
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return normalized

class DeliveryCrewOrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status']
