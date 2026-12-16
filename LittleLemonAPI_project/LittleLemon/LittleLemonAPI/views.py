from django.shortcuts import render
from rest_framework import generics,status,serializers
from rest_framework.response import Response
from django.contrib.auth.models import User, Group
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny

from decimal import Decimal
from django.db import IntegrityError, transaction
from django.db.models import Count
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from .models import (
    Cart,
    Category,
    CustomerProfile,
    MenuItem,
    ORDER_DELIVERY_FEE,
    Order,
    OrderItem,
)
from .serializers import (
    CategorySerializer,
    CustomerProfileSerializer,
    ManagerUserListSerializer,
    MenuItemSerializer,
    UserSerializer,
    CartSerializer,
    OrderSerializer,
    OrderDeliveryInputSerializer,
    DeliveryCrewOrderSerializer,
)
from .permissions import IsManagerOrAdmin, IsManager, IsDeliveryCrew, IsManagerOrDeliveryCrew
from django.db import IntegrityError
from django.db import transaction

# Create your views here.
class MenuItemsView(generics.ListCreateAPIView):  #ListAPIView retrieves multiple objects
    queryset = MenuItem.objects.select_related('category').order_by('id')  #ListCreateAPIView allows both GET and POST requests
    serializer_class = MenuItemSerializer

    filterset_fields = ['category']
    search_fields = ['title']
    ordering_fields = ['price']

    def get_permissions(self):
        if self.request.method == 'POST':
            permission_classes = [IsManagerOrAdmin]
        else:
            #permission_classes = [IsAuthenticated]
            permission_classes = [AllowAny]

        return [permission() for permission in permission_classes]

class SingleMenuItemView(generics.RetrieveUpdateDestroyAPIView):  #RetrieveAPIView retrieves one object
    queryset = MenuItem.objects.all()                             #RetrieveUpdateDestroyAPIView allows GET, PUT, PATCH, and DELETE requests
    serializer_class = MenuItemSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            #permission_classes = [IsAuthenticated]
            permission_classes = [AllowAny]
        else:
            permission_classes = [IsManagerOrAdmin]

        return [permission() for permission in permission_classes]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if OrderItem.objects.filter(menuitem=instance).exists():
            return Response(
                {
                    'message': (
                        'Cannot delete this menu item because it is referenced by existing orders. '
                        'Mark the item as unavailable instead.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    'message': (
                        'Cannot delete this menu item because it is referenced by existing orders. '
                        'Mark the item as unavailable instead.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


class ManagerGroupView(APIView):

    permission_classes = [IsManagerOrAdmin]

    def get(self, request):
        managers = User.objects.filter(groups__name='Manager').order_by('id')
        serializer = UserSerializer(managers, many=True)
        return Response(serializer.data)

    def post(self, request):
        username = (request.data.get('username') or '').strip()

        if not username:
            return Response(
                {'message': 'Username is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response(
                {'message': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        manager_group, _ = Group.objects.get_or_create(name='Manager')

        if manager_group.user_set.filter(id=user.id).exists():
            return Response(
                {'message': f'{username} is already a member of Manager group'},
                status=status.HTTP_400_BAD_REQUEST
            )

        manager_group.user_set.add(user)

        return Response(
            {'message': f'{username} added to Manager group'},
            status=status.HTTP_201_CREATED
        )

    def delete(self, request):
        username = (request.data.get('username') or '').strip()

        if not username:
            return Response(
                {'message': 'Username is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response(
                {'message': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        manager_group, _ = Group.objects.get_or_create(name='Manager')

        if not manager_group.user_set.filter(id=user.id).exists():
            return Response(
                {'message': 'User is not a member of Manager group'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if manager_group.user_set.count() <= 1:
            return Response(
                {'message': 'Cannot remove the last remaining manager.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if user.id == request.user.id and not request.user.is_superuser:
            return Response(
                {'message': 'You cannot remove your own Manager access.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        manager_group.user_set.remove(user)

        return Response(
            {'message': f'{username} removed from Manager group'},
            status=status.HTTP_200_OK
        )
    

class DeliveryCrewGroupView(APIView):

    permission_classes = [IsManagerOrAdmin]

    def get(self, request):
        delivery_crew = User.objects.filter(
            groups__name='Delivery Crew'
        ).order_by('id')

        serializer = UserSerializer(delivery_crew, many=True)

        return Response(serializer.data)

    def post(self, request):
        username = (request.data.get('username') or '').strip()

        if not username:
            return Response(
                {'message': 'Username is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response(
                {'message': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        delivery_group, _ = Group.objects.get_or_create(name='Delivery Crew')

        if delivery_group.user_set.filter(id=user.id).exists():
            return Response(
                {'message': f'{username} is already a member of Delivery Crew group'},
                status=status.HTTP_400_BAD_REQUEST
            )

        delivery_group.user_set.add(user)

        return Response(
            {'message': f'{username} added to Delivery Crew group'},
            status=status.HTTP_201_CREATED
        )

    def delete(self, request):
        username = (request.data.get('username') or '').strip()

        if not username:
            return Response(
                {'message': 'Username is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response(
                {'message': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        delivery_group, _ = Group.objects.get_or_create(name='Delivery Crew')

        if not delivery_group.user_set.filter(id=user.id).exists():
            return Response(
                {'message': 'User is not a member of Delivery Crew group'},
                status=status.HTTP_400_BAD_REQUEST
            )

        delivery_group.user_set.remove(user)

        return Response(
            {'message': f'{username} removed from Delivery Crew group'},
            status=status.HTTP_200_OK
        )


class ManagerUsersListView(generics.ListAPIView):
    queryset = User.objects.prefetch_related('groups').order_by('id')
    serializer_class = ManagerUserListSerializer
    permission_classes = [IsManagerOrAdmin]
    search_fields = ['username', 'first_name', 'last_name', 'email']


class CartView(generics.ListCreateAPIView):

    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Cart.objects.filter(user=self.request.user)
            .select_related('menuitem__category')
            .order_by('id')
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        menuitem = serializer.validated_data['menuitem']
        quantity = serializer.validated_data['quantity']

        existing_item = Cart.objects.filter(
            user=request.user,
            menuitem=menuitem,
        ).first()

        if existing_item:
            existing_item.quantity += quantity
            existing_item.unit_price = menuitem.price
            existing_item.price = existing_item.unit_price * existing_item.quantity
            existing_item.save()
            output = self.get_serializer(existing_item)
            return Response(output.data, status=status.HTTP_200_OK)

        unit_price = menuitem.price
        total_price = unit_price * quantity
        created_item = serializer.save(
            user=request.user,
            unit_price=unit_price,
            price=total_price,
        )
        output = self.get_serializer(created_item)
        return Response(output.data, status=status.HTTP_201_CREATED)

    def delete(self, request):
        Cart.objects.filter(user=request.user).delete()

        return Response(
            {'message': 'Cart cleared successfully'},
            status=status.HTTP_200_OK
        )


class SingleCartItemView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Cart.objects.filter(user=self.request.user).select_related(
            'menuitem__category'
        )

    def perform_update(self, serializer):
        menuitem = serializer.validated_data.get('menuitem', serializer.instance.menuitem)
        quantity = serializer.validated_data.get('quantity', serializer.instance.quantity)
        unit_price = menuitem.price
        total_price = unit_price * quantity
        serializer.save(
            menuitem=menuitem,
            quantity=quantity,
            unit_price=unit_price,
            price=total_price,
        )


class OrdersView(generics.ListCreateAPIView):

    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    # GET: Retrieve orders based on user role
    def get_queryset(self):
        user = self.request.user
        base_qs = (
            Order.objects.select_related('user', 'delivery_crew')
            .prefetch_related('items__menuitem__category')
            .order_by('-id')
        )

        if user.is_superuser or user.groups.filter(name='Manager').exists():
            return base_qs

        elif user.groups.filter(name='Delivery Crew').exists():
            return base_qs.filter(delivery_crew=user)

        else:
            return base_qs.filter(user=user)

    # POST: Create a new order
    def post(self, request):
        # Validate optional per-order delivery snapshot fields
        delivery_serializer = OrderDeliveryInputSerializer(data=request.data)
        delivery_serializer.is_valid(raise_exception=True)
        delivery_data = delivery_serializer.validated_data

        profile = CustomerProfile.objects.filter(user=request.user).first()
        default_full_name = (
            f"{request.user.first_name} {request.user.last_name}".strip()
            or request.user.username
        )

        has_custom_delivery = any(
            field in request.data
            for field in (
                'delivery_full_name',
                'delivery_phone',
                'delivery_address_line_1',
                'delivery_address_line_2',
                'delivery_city',
                'delivery_postal_code',
                'delivery_instructions',
            )
        )

        if has_custom_delivery:
            delivery_full_name = delivery_data.get('delivery_full_name', default_full_name)
            delivery_phone = delivery_data.get('delivery_phone', '')
            delivery_address_line_1 = delivery_data.get('delivery_address_line_1', '')
            delivery_address_line_2 = delivery_data.get('delivery_address_line_2', '')
            delivery_city = delivery_data.get('delivery_city', '')
            delivery_postal_code = delivery_data.get('delivery_postal_code', '')
            delivery_instructions = delivery_data.get('delivery_instructions', '')
        else:
            delivery_full_name = default_full_name
            delivery_phone = profile.phone_number if profile else ''
            delivery_address_line_1 = profile.address_line_1 if profile else ''
            delivery_address_line_2 = profile.address_line_2 if profile else ''
            delivery_city = profile.city if profile else ''
            delivery_postal_code = profile.postal_code if profile else ''
            delivery_instructions = ''

        # Validate live database cart & menu availability atomically with order creation
        with transaction.atomic():
            cart_qs = (
                Cart.objects.filter(user=request.user)
                .select_related('menuitem')
                .order_by('id')
            )
            cart_items = list(cart_qs)

            # Check whether the cart is empty
            if not cart_items:
                return Response(
                    {'message': 'Your cart is empty.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Reject checkout if any menu item in the cart is currently unavailable
            unavailable_items = [
                {
                    'cart_item_id': item.id,
                    'menuitem_id': item.menuitem_id,
                    'title': item.menuitem.title,
                }
                for item in cart_items
                if not item.menuitem.available
            ]
            if unavailable_items:
                item_titles = ', '.join(entry['title'] for entry in unavailable_items)
                return Response(
                    {
                        'message': (
                            'Unable to place order because the following item(s) are currently unavailable: '
                            f'{item_titles}. Please remove them from your cart before checking out.'
                        ),
                        'unavailable_items': unavailable_items,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Calculate authoritative subtotal, delivery fee, and final total (no tax)
            subtotal = sum(
                (item.menuitem.price * item.quantity for item in cart_items),
                Decimal('0.00'),
            )
            delivery_fee = ORDER_DELIVERY_FEE
            total = subtotal + delivery_fee

            # Create the order with an immutable delivery snapshot
            order = Order.objects.create(
                user=request.user,
                delivery_fee=delivery_fee,
                total=total,
                date=timezone.now().date(),
                delivery_full_name=delivery_full_name,
                delivery_phone=delivery_phone,
                delivery_address_line_1=delivery_address_line_1,
                delivery_address_line_2=delivery_address_line_2,
                delivery_city=delivery_city,
                delivery_postal_code=delivery_postal_code,
                delivery_instructions=delivery_instructions,
            )

            # Create order items from cart items using authoritative menu prices
            for item in cart_items:
                unit_price = item.menuitem.price
                OrderItem.objects.create(
                    order=order,
                    menuitem=item.menuitem,
                    quantity=item.quantity,
                    unit_price=unit_price,
                    price=unit_price * item.quantity,
                )

            # Clear the customer's cart
            cart_qs.delete()

        # Return the created order
        serializer = OrderSerializer(order, context={'request': request})

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class SingleOrderView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer

    # controls which order a user can access
    def get_queryset(self):
        user = self.request.user
        base_qs = Order.objects.select_related('user', 'delivery_crew').prefetch_related(
            'items__menuitem__category'
        )

        if user.is_superuser or user.groups.filter(name='Manager').exists():
            return base_qs

        elif user.groups.filter(name='Delivery Crew').exists():
            return base_qs.filter(delivery_crew=user)

        else:
            return base_qs.filter(user=user)

    # controls which operations they can perform
    def get_permissions(self):
        if self.request.method == 'GET':
            permission_classes = [IsAuthenticated]

        elif self.request.method in ['PUT', 'PATCH']:
            permission_classes = [IsManagerOrDeliveryCrew]

        elif self.request.method == 'DELETE':
            permission_classes = [IsManagerOrAdmin]

        else:
            permission_classes = [IsAuthenticated]

        return [permission() for permission in permission_classes]

     # controls which serializer is used based on user role
    def get_serializer_class(self):
        user = self.request.user

        if (
            self.request.method in ['PUT', 'PATCH']
            and not user.is_superuser
            and not user.groups.filter(name='Manager').exists()
            and user.groups.filter(name='Delivery Crew').exists()
        ):
            return DeliveryCrewOrderSerializer

        return OrderSerializer


class CategoriesView(generics.ListCreateAPIView):
    queryset = Category.objects.annotate(
        menu_item_count_val=Count('menuitem')
    ).order_by('id')
    serializer_class = CategorySerializer

    def get_permissions(self):

        if self.request.method == 'POST':
            permission_classes = [IsManagerOrAdmin]
        else:
            #permission_classes = [IsAuthenticated]
            permission_classes = [AllowAny]

        return [permission() for permission in permission_classes]


class SingleCategoryView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Category.objects.annotate(
        menu_item_count_val=Count('menuitem')
    ).order_by('id')
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            permission_classes = [AllowAny]
        else:
            permission_classes = [IsManagerOrAdmin]

        return [permission() for permission in permission_classes]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.menuitem_set.exists():
            return Response(
                {
                    'message': 'Cannot delete this category while menu items are assigned to it.'
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    'message': 'Cannot delete this category while menu items are assigned to it.'
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


class CustomerProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = CustomerProfileSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'patch', 'head', 'options']

    def get_object(self):
        profile, _ = CustomerProfile.objects.select_related('user').get_or_create(
            user=self.request.user
        )
        return profile