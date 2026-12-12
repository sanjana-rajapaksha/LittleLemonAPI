from decimal import Decimal
from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from .models import Category, CustomerProfile, MenuItem, Order


class CustomerProfileAndOrderDeliveryTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(slug='starters', title='Starters')
        self.menu_item = MenuItem.objects.create(
            title='Bruschetta',
            slug='bruschetta',
            price=Decimal('8.50'),
            featured=True,
            available=True,
            category=self.category,
        )

    def _register_and_login(self, username, email, password='StrongPassword!2026', first_name='Elena', last_name='Test'):
        reg = self.client.post(
            '/api/users/',
            {
                'username': username,
                'email': email,
                'password': password,
                'first_name': first_name,
                'last_name': last_name,
            },
            format='json',
        )
        self.assertEqual(reg.status_code, 201)

        login = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': password},
            format='json',
        )
        self.assertEqual(login.status_code, 200)
        return login.data['auth_token']

    def test_profile_created_automatically_on_registration_and_existing_user_fallback(self):
        token = self._register_and_login('profile_cust1', 'profile_cust1@example.com')
        user = User.objects.get(username='profile_cust1')
        self.assertTrue(CustomerProfile.objects.filter(user=user).exists())

        # Simulate pre-existing user whose profile row did not exist before migration
        CustomerProfile.objects.filter(user=user).delete()
        self.assertFalse(CustomerProfile.objects.filter(user=user).exists())

        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
        resp = self.client.get('/api/customer/profile/')
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.data['username'], 'profile_cust1')
        self.assertTrue(CustomerProfile.objects.filter(user=user).exists())

    def test_profile_unauthenticated_blocked(self):
        self.assertEqual(self.client.get('/api/customer/profile/').status_code, 401)
        self.assertEqual(
            self.client.patch('/api/customer/profile/', {'phone_number': '3125550199'}, format='json').status_code,
            401,
        )

    def test_profile_update_validation_persistence_and_isolation(self):
        token_a = self._register_and_login('cust_a', 'cust_a@example.com')
        token_b = self._register_and_login('cust_b', 'cust_b@example.com')
        user_a = User.objects.get(username='cust_a')
        user_b = User.objects.get(username='cust_b')

        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token_a}')

        # Invalid phone rejected
        bad_phone = self.client.patch(
            '/api/customer/profile/',
            {'phone_number': '123'},
            format='json',
        )
        self.assertEqual(bad_phone.status_code, 400)
        self.assertIn('phone_number', bad_phone.data)

        # Update phone and address, attempting to spoof user_b ID (must be ignored)
        updated = self.client.patch(
            '/api/customer/profile/',
            {
                'user': user_b.id,
                'phone_number': '(312) 555-0194',
                'address_line_1': '842 W Randolph St',
                'address_line_2': 'Apt 4B',
                'city': 'Chicago',
                'postal_code': '60607',
            },
            format='json',
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data['user'], user_a.id)
        self.assertEqual(updated.data['phone_number'], '(312) 555-0194')
        self.assertEqual(updated.data['address_line_1'], '842 W Randolph St')

        # Verify /api/users/me/ updates personal info safely without allowing is_superuser escalation
        me_patch = self.client.patch(
            '/api/users/me/',
            {
                'first_name': 'Maria',
                'last_name': 'Kouros',
                'email': 'maria_a@example.com',
                'is_superuser': True,
            },
            format='json',
        )
        self.assertEqual(me_patch.status_code, 200)
        self.assertEqual(me_patch.data['first_name'], 'Maria')
        self.assertFalse(me_patch.data['is_superuser'])

        # Customer B only sees their own empty profile
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token_b}')
        b_profile = self.client.get('/api/customer/profile/')
        self.assertEqual(b_profile.status_code, 200)
        self.assertEqual(b_profile.data['user'], user_b.id)
        self.assertEqual(b_profile.data['phone_number'], '')
        self.assertEqual(b_profile.data['address_line_1'], '')

    def test_order_one_time_address_and_snapshot_immutability(self):
        token = self._register_and_login('order_snap_cust', 'order_snap@example.com')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')

        # Save default profile address
        self.assertEqual(
            self.client.patch(
                '/api/customer/profile/',
                {
                    'phone_number': '(312) 555-0100',
                    'address_line_1': '100 Default Home Ave',
                    'city': 'Chicago',
                    'postal_code': '60601',
                },
                format='json',
            ).status_code,
            200,
        )

        # Add item to cart and place order with a DIFFERENT one-time delivery address
        self.assertEqual(
            self.client.post(
                '/api/cart/menu-items',
                {'menuitem': self.menu_item.id, 'quantity': 2},
                format='json',
            ).status_code,
            201,
        )

        order_resp = self.client.post(
            '/api/orders',
            {
                'delivery_full_name': 'Elena Office',
                'delivery_phone': '(312) 555-9999',
                'delivery_address_line_1': '500 One-Time Office Blvd',
                'delivery_address_line_2': 'Suite 900',
                'delivery_city': 'Evanston',
                'delivery_postal_code': '60201',
                'delivery_instructions': 'Leave at reception',
            },
            format='json',
        )
        self.assertEqual(order_resp.status_code, 201)
        order_id = order_resp.data['id']
        self.assertEqual(order_resp.data['delivery_address_line_1'], '500 One-Time Office Blvd')
        self.assertEqual(order_resp.data['delivery_phone'], '(312) 555-9999')

        # Saved default profile MUST NOT be overwritten by the one-time address
        prof_after_order = self.client.get('/api/customer/profile/')
        self.assertEqual(prof_after_order.data['address_line_1'], '100 Default Home Ave')
        self.assertEqual(prof_after_order.data['phone_number'], '(312) 555-0100')

        # Now update customer's default profile address
        self.assertEqual(
            self.client.patch(
                '/api/customer/profile/',
                {
                    'address_line_1': '999 Brand New Home Rd',
                    'city': 'Oak Park',
                    'postal_code': '60302',
                },
                format='json',
            ).status_code,
            200,
        )

        # Previously placed order MUST still retain its original delivery snapshot
        fetched_order = self.client.get(f'/api/orders/{order_id}')
        self.assertEqual(fetched_order.status_code, 200)
        self.assertEqual(fetched_order.data['delivery_address_line_1'], '500 One-Time Office Blvd')
        self.assertEqual(fetched_order.data['delivery_city'], 'Evanston')
        self.assertEqual(fetched_order.data['delivery_postal_code'], '60201')
        self.assertEqual(Order.objects.get(id=order_id).delivery_address_line_1, '500 One-Time Office Blvd')
