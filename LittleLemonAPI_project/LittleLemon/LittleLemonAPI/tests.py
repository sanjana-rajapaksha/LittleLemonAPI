from decimal import Decimal
import io
import shutil
import tempfile
from django.contrib.auth.models import Group, User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db.models.deletion import ProtectedError
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from .models import Cart, Category, CustomerProfile, MenuItem, Order, OrderItem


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


class ManagerMenuAPITests(APITestCase):
    def setUp(self):
        self.temp_media = tempfile.mkdtemp()
        self.media_override = override_settings(MEDIA_ROOT=self.temp_media)
        self.media_override.enable()

        self.cat_mains = Category.objects.create(slug='mains', title='Main Courses')
        self.cat_desserts = Category.objects.create(slug='desserts', title='Desserts')

        self.manager_group, _ = Group.objects.get_or_create(name='Manager')
        self.manager_user = User.objects.create_user(
            username='mgr_test',
            email='mgr_test@example.com',
            password='StrongPassword!2026',
        )
        self.manager_user.groups.add(self.manager_group)

        self.customer_user = User.objects.create_user(
            username='cust_test',
            email='cust_test@example.com',
            password='StrongPassword!2026',
        )

    def tearDown(self):
        self.media_override.disable()
        shutil.rmtree(self.temp_media, ignore_errors=True)

    def _login(self, username, password='StrongPassword!2026'):
        resp = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': password},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        return resp.data['auth_token']

    def _make_test_image(self, filename='dish.png', color=(244, 206, 20)):
        buffer = io.BytesIO()
        img = Image.new('RGB', (40, 40), color=color)
        img.save(buffer, format='PNG')
        buffer.seek(0)
        return SimpleUploadedFile(filename, buffer.read(), content_type='image/png')

    def test_manager_create_edit_delete_menu_item_with_image_and_auto_slug(self):
        manager_token = self._login('mgr_test')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {manager_token}')

        # 1. Create menu item with image and NO slug provided
        create_resp = self.client.post(
            '/api/menu-items',
            {
                'title': 'Grilled Branzino Special',
                'category_id': self.cat_mains.id,
                'price': '26.50',
                'prep_time': 20,
                'dietary_tag': 'Gluten-Free',
                'short_description': 'Wood-grilled sea bass with capers and lemon.',
                'description': 'Wild-caught Mediterranean sea bass wood-grilled with capers.',
                'featured': 'true',
                'available': 'true',
                'image_alt': 'Grilled Branzino Special',
                'image': self._make_test_image('branzino.png'),
            },
            format='multipart',
        )
        self.assertEqual(create_resp.status_code, 201)
        created = create_resp.data
        self.assertEqual(created['slug'], 'grilled-branzino-special')
        self.assertEqual(created['category']['id'], self.cat_mains.id)
        self.assertTrue(bool(created['image']))

        # 2. Creating a second item with the same title generates a unique slug
        dup_resp = self.client.post(
            '/api/menu-items',
            {
                'title': 'Grilled Branzino Special',
                'category_id': self.cat_mains.id,
                'price': '28.00',
                'description': 'Chef reserve edition.',
                'featured': 'false',
                'available': 'true',
            },
            format='multipart',
        )
        self.assertEqual(dup_resp.status_code, 201)
        self.assertEqual(dup_resp.data['slug'], 'grilled-branzino-special-2')

        # 3. Verify newly created item appears on public customer menu
        self.client.credentials()
        public_list = self.client.get('/api/menu-items')
        self.assertEqual(public_list.status_code, 200)
        public_ids = [item['id'] for item in public_list.data['results']]
        self.assertIn(created['id'], public_ids)

        # 4. Edit menu item details and replace image
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {manager_token}')
        patch_resp = self.client.patch(
            f"/api/menu-items/{created['id']}",
            {
                'title': 'Roasted Branzino Fillet',
                'category_id': self.cat_desserts.id,
                'price': '29.00',
                'available': 'false',
                'image': self._make_test_image('branzino_v2.png', color=(73, 94, 87)),
            },
            format='multipart',
        )
        self.assertEqual(patch_resp.status_code, 200)
        self.assertEqual(patch_resp.data['title'], 'Roasted Branzino Fillet')
        self.assertEqual(patch_resp.data['category']['id'], self.cat_desserts.id)
        self.assertEqual(patch_resp.data['price'], '29.00')
        self.assertFalse(patch_resp.data['available'])
        self.assertIn('branzino_v2', patch_resp.data['image'])

        # 5. Customer detail endpoint reflects the updated item
        self.client.credentials()
        public_detail = self.client.get(f"/api/menu-items/{created['id']}")
        self.assertEqual(public_detail.status_code, 200)
        self.assertEqual(public_detail.data['title'], 'Roasted Branzino Fillet')

        # 6. Delete menu item and verify removal from customer menu
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {manager_token}')
        del_resp = self.client.delete(f"/api/menu-items/{created['id']}")
        self.assertEqual(del_resp.status_code, 204)

        self.client.credentials()
        after_del = self.client.get(f"/api/menu-items/{created['id']}")
        self.assertEqual(after_del.status_code, 404)

    def test_non_managers_cannot_modify_menu_items(self):
        existing = MenuItem.objects.create(
            title='Greek Salad',
            slug='greek-salad',
            price=Decimal('12.99'),
            category=self.cat_mains,
        )

        # Unauthenticated blocked (401)
        self.assertEqual(
            self.client.post('/api/menu-items', {'title': 'X', 'price': '5.00', 'category_id': self.cat_mains.id}).status_code,
            401,
        )
        self.assertEqual(self.client.patch(f'/api/menu-items/{existing.id}', {'price': '1.00'}).status_code, 401)
        self.assertEqual(self.client.delete(f'/api/menu-items/{existing.id}').status_code, 401)

        # Regular customer blocked (403)
        customer_token = self._login('cust_test')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {customer_token}')
        self.assertEqual(
            self.client.post('/api/menu-items', {'title': 'X', 'price': '5.00', 'category_id': self.cat_mains.id}).status_code,
            403,
        )
        self.assertEqual(self.client.patch(f'/api/menu-items/{existing.id}', {'price': '1.00'}).status_code, 403)
        self.assertEqual(self.client.delete(f'/api/menu-items/{existing.id}').status_code, 403)

    def test_menu_items_pagination_returns_all_items_deterministically(self):
        for i in range(12):
            MenuItem.objects.create(
                title=f'Dish {i + 1}',
                slug=f'dish-{i + 1}',
                price=Decimal('10.00'),
                category=self.cat_mains,
            )

        page1 = self.client.get('/api/menu-items')
        self.assertEqual(page1.status_code, 200)
        self.assertEqual(page1.data['count'], 12)
        self.assertEqual(len(page1.data['results']), 10)
        self.assertIsNotNone(page1.data['next'])

        page2 = self.client.get('/api/menu-items?page=2')
        self.assertEqual(page2.status_code, 200)
        self.assertEqual(len(page2.data['results']), 2)
        self.assertIsNone(page2.data['next'])

        all_ids = [item['id'] for item in page1.data['results']] + [
            item['id'] for item in page2.data['results']
        ]
        self.assertEqual(len(set(all_ids)), 12)


class ManagerOrdersAPITests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(slug='mains', title='Main Courses')
        self.dish1 = MenuItem.objects.create(
            title='Grilled Branzino',
            slug='grilled-branzino',
            price=Decimal('26.00'),
            category=self.category,
        )
        self.dish2 = MenuItem.objects.create(
            title='Greek Salad',
            slug='greek-salad',
            price=Decimal('12.50'),
            category=self.category,
        )

        self.manager_group, _ = Group.objects.get_or_create(name='Manager')
        self.manager = User.objects.create_user(
            username='mgr_orders',
            email='mgr_orders@example.com',
            password='StrongPassword!2026',
            first_name='Marco',
            last_name='Rossi',
        )
        self.manager.groups.add(self.manager_group)

        self.cust_a = User.objects.create_user(
            username='cust_orders_a',
            email='cust_a_private@example.com',
            password='StrongPassword!2026',
            first_name='Elena',
            last_name='Papadopoulos',
        )
        self.cust_b = User.objects.create_user(
            username='cust_orders_b',
            email='cust_b_private@example.com',
            password='StrongPassword!2026',
            first_name='Nikos',
            last_name='Vance',
        )

    def _login(self, username):
        resp = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        return resp.data['auth_token']

    def _create_order_for(self, token, dish, qty, address_line_1):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
        self.assertEqual(
            self.client.post(
                '/api/cart/menu-items',
                {'menuitem': dish.id, 'quantity': qty},
                format='json',
            ).status_code,
            201,
        )
        resp = self.client.post(
            '/api/orders',
            {
                'delivery_full_name': 'Recipient Name',
                'delivery_phone': '(312) 555-0194',
                'delivery_address_line_1': address_line_1,
                'delivery_city': 'Chicago',
                'delivery_postal_code': '60607',
            },
            format='json',
        )
        self.assertEqual(resp.status_code, 201)
        return resp.data

    def test_manager_lists_all_orders_with_customer_info_and_updates_status(self):
        token_a = self._login('cust_orders_a')
        token_b = self._login('cust_orders_b')
        token_mgr = self._login('mgr_orders')

        order_a = self._create_order_for(token_a, self.dish1, 2, '101 West Loop Ave')
        order_b = self._create_order_for(token_b, self.dish2, 1, '202 Fulton Market')

        # Manager retrieves all orders across customers
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token_mgr}')
        list_resp = self.client.get('/api/orders')
        self.assertEqual(list_resp.status_code, 200)
        self.assertEqual(list_resp.data['count'], 2)

        by_id = {o['id']: o for o in list_resp.data['results']}
        self.assertIn(order_a['id'], by_id)
        self.assertIn(order_b['id'], by_id)

        a_data = by_id[order_a['id']]
        self.assertEqual(a_data['customer_username'], 'cust_orders_a')
        self.assertEqual(a_data['customer_name'], 'Elena Papadopoulos')
        self.assertEqual(a_data['delivery_address_line_1'], '101 West Loop Ave')
        self.assertEqual(a_data['items'][0]['menuitem_details']['title'], 'Grilled Branzino')
        self.assertEqual(a_data['items'][0]['quantity'], 2)
        self.assertEqual(a_data['items'][0]['price'], '52.00')
        self.assertNotIn('email', a_data)
        self.assertNotIn('password', a_data)

        # Manager updates order status via PATCH /api/orders/<id>
        patch_resp = self.client.patch(
            f"/api/orders/{order_a['id']}",
            {'status': True},
            format='json',
        )
        self.assertEqual(patch_resp.status_code, 200)
        self.assertTrue(patch_resp.data['status'])

        # Verify persisted status on GET /api/orders
        refreshed = self.client.get(f"/api/orders/{order_a['id']}")
        self.assertEqual(refreshed.status_code, 200)
        self.assertTrue(refreshed.data['status'])

    def test_customer_order_isolation_and_manager_only_updates(self):
        token_a = self._login('cust_orders_a')
        token_b = self._login('cust_orders_b')

        order_a = self._create_order_for(token_a, self.dish1, 1, '101 West Loop Ave')
        order_b = self._create_order_for(token_b, self.dish2, 1, '202 Fulton Market')

        # Unauthenticated blocked
        self.client.credentials()
        self.assertEqual(self.client.get('/api/orders').status_code, 401)
        self.assertEqual(
            self.client.patch(f"/api/orders/{order_a['id']}", {'status': True}, format='json').status_code,
            401,
        )

        # Customer A sees only their own order and cannot update status or view Customer B's order
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token_a}')
        cust_a_list = self.client.get('/api/orders')
        self.assertEqual(cust_a_list.status_code, 200)
        self.assertEqual(cust_a_list.data['count'], 1)
        self.assertEqual(cust_a_list.data['results'][0]['id'], order_a['id'])

        self.assertEqual(self.client.get(f"/api/orders/{order_b['id']}").status_code, 404)
        self.assertEqual(
            self.client.patch(f"/api/orders/{order_a['id']}", {'status': True}, format='json').status_code,
            403,
        )


class ManagerDeliveryCrewAssignmentAPITests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(slug='mains', title='Main Courses')
        self.dish = MenuItem.objects.create(
            title='Lamb Souvlaki',
            slug='lamb-souvlaki',
            price=Decimal('22.50'),
            category=self.category,
        )

        self.manager_group, _ = Group.objects.get_or_create(name='Manager')
        self.crew_group, _ = Group.objects.get_or_create(name='Delivery Crew')

        self.manager = User.objects.create_user(
            username='mgr_dispatch',
            email='mgr_dispatch@example.com',
            password='StrongPassword!2026',
            first_name='Marco',
            last_name='Rossi',
        )
        self.manager.groups.add(self.manager_group)

        self.crew1 = User.objects.create_user(
            username='crew_nadia',
            email='nadia@littlelemon.com',
            password='StrongPassword!2026',
            first_name='Nadia',
            last_name='Haddad',
        )
        self.crew1.groups.add(self.crew_group)

        self.crew2 = User.objects.create_user(
            username='crew_mateo',
            email='mateo@littlelemon.com',
            password='StrongPassword!2026',
            first_name='Mateo',
            last_name='Silva',
        )
        self.crew2.groups.add(self.crew_group)

        self.customer = User.objects.create_user(
            username='cust_dispatch',
            email='cust_dispatch@example.com',
            password='StrongPassword!2026',
            first_name='Elena',
            last_name='Papadopoulos',
        )

    def _login(self, username):
        resp = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        return resp.data['auth_token']

    def _place_customer_order(self, cust_token):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')
        self.assertEqual(
            self.client.post(
                '/api/cart/menu-items',
                {'menuitem': self.dish.id, 'quantity': 2},
                format='json',
            ).status_code,
            201,
        )
        resp = self.client.post(
            '/api/orders',
            {
                'delivery_full_name': 'Elena Papadopoulos',
                'delivery_phone': '(312) 555-0194',
                'delivery_address_line_1': '842 W Randolph St',
                'delivery_city': 'Chicago',
                'delivery_postal_code': '60607',
            },
            format='json',
        )
        self.assertEqual(resp.status_code, 201)
        return resp.data

    def test_manager_assigns_and_reassigns_delivery_crew(self):
        cust_token = self._login('cust_dispatch')
        mgr_token = self._login('mgr_dispatch')
        crew1_token = self._login('crew_nadia')
        crew2_token = self._login('crew_mateo')

        order = self._place_customer_order(cust_token)

        # Manager fetches Delivery Crew group roster
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')
        crew_resp = self.client.get('/api/groups/delivery-crew/users')
        self.assertEqual(crew_resp.status_code, 200)
        crew_usernames = [u['username'] for u in crew_resp.data]
        self.assertIn('crew_nadia', crew_usernames)
        self.assertIn('crew_mateo', crew_usernames)
        nadia_entry = next(u for u in crew_resp.data if u['username'] == 'crew_nadia')
        self.assertEqual(nadia_entry['first_name'], 'Nadia')

        # Assign crew1
        assign_resp = self.client.patch(
            f"/api/orders/{order['id']}",
            {'delivery_crew': self.crew1.id},
            format='json',
        )
        self.assertEqual(assign_resp.status_code, 200)
        self.assertEqual(assign_resp.data['delivery_crew'], self.crew1.id)
        self.assertEqual(assign_resp.data['delivery_crew_name'], 'Nadia Haddad')

        # crew1 sees the order; crew2 does not
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {crew1_token}')
        self.assertEqual(self.client.get('/api/orders').data['count'], 1)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {crew2_token}')
        self.assertEqual(self.client.get('/api/orders').data['count'], 0)

        # Reassign to crew2
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')
        reassign_resp = self.client.patch(
            f"/api/orders/{order['id']}",
            {'delivery_crew': self.crew2.id},
            format='json',
        )
        self.assertEqual(reassign_resp.status_code, 200)
        self.assertEqual(reassign_resp.data['delivery_crew'], self.crew2.id)
        self.assertEqual(reassign_resp.data['delivery_crew_name'], 'Mateo Silva')

        # crew2 now sees the order; crew1 no longer does
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {crew2_token}')
        self.assertEqual(self.client.get('/api/orders').data['count'], 1)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {crew1_token}')
        self.assertEqual(self.client.get('/api/orders').data['count'], 0)

    def test_rejects_non_delivery_crew_user_assignment(self):
        cust_token = self._login('cust_dispatch')
        mgr_token = self._login('mgr_dispatch')
        order = self._place_customer_order(cust_token)

        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')

        # Assigning a regular customer must fail with 400
        bad_cust = self.client.patch(
            f"/api/orders/{order['id']}",
            {'delivery_crew': self.customer.id},
            format='json',
        )
        self.assertEqual(bad_cust.status_code, 400)
        self.assertIn('delivery_crew', bad_cust.data)

        # Assigning a manager who is not in Delivery Crew must fail with 400
        bad_mgr = self.client.patch(
            f"/api/orders/{order['id']}",
            {'delivery_crew': self.manager.id},
            format='json',
        )
        self.assertEqual(bad_mgr.status_code, 400)
        self.assertIn('delivery_crew', bad_mgr.data)

    def test_blocks_unauthorized_crew_assignment_attempts(self):
        cust_token = self._login('cust_dispatch')
        mgr_token = self._login('mgr_dispatch')
        crew1_token = self._login('crew_nadia')
        order = self._place_customer_order(cust_token)

        # Unauthenticated blocked (401)
        self.client.credentials()
        self.assertEqual(self.client.get('/api/groups/delivery-crew/users').status_code, 401)
        self.assertEqual(
            self.client.patch(
                f"/api/orders/{order['id']}",
                {'delivery_crew': self.crew1.id},
                format='json',
            ).status_code,
            401,
        )

        # Customer blocked from listing delivery crew and assigning orders (403)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')
        self.assertEqual(self.client.get('/api/groups/delivery-crew/users').status_code, 403)
        self.assertEqual(
            self.client.patch(
                f"/api/orders/{order['id']}",
                {'delivery_crew': self.crew1.id},
                format='json',
            ).status_code,
            403,
        )

        # Delivery crew cannot list crew group (403) or self-assign an unassigned order (404)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {crew1_token}')
        self.assertEqual(self.client.get('/api/groups/delivery-crew/users').status_code, 403)
        self.assertEqual(
            self.client.patch(
                f"/api/orders/{order['id']}",
                {'delivery_crew': self.crew1.id},
                format='json',
            ).status_code,
            404,
        )

        # Once assigned to crew1, crew1 still cannot reassign the order to crew2
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')
        self.assertEqual(
            self.client.patch(
                f"/api/orders/{order['id']}",
                {'delivery_crew': self.crew1.id},
                format='json',
            ).status_code,
            200,
        )

        self.client.credentials(HTTP_AUTHORIZATION=f'Token {crew1_token}')
        self.client.patch(
            f"/api/orders/{order['id']}",
            {'delivery_crew': self.crew2.id},
            format='json',
        )
        self.assertEqual(Order.objects.get(id=order['id']).delivery_crew_id, self.crew1.id)

        # Customer still sees their own order with assigned crew
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')
        cust_order = self.client.get(f"/api/orders/{order['id']}")
        self.assertEqual(cust_order.status_code, 200)
        self.assertEqual(cust_order.data['delivery_crew_name'], 'Nadia Haddad')


class ManagerUserGroupManagementAPITests(APITestCase):
    def setUp(self):
        self.manager_group, _ = Group.objects.get_or_create(name='Manager')
        self.crew_group, _ = Group.objects.get_or_create(name='Delivery Crew')

        self.superuser = User.objects.create_superuser(
            username='super_admin',
            email='admin@littlelemon.com',
            password='StrongPassword!2026',
            first_name='Super',
            last_name='Admin',
        )

        self.manager1 = User.objects.create_user(
            username='mgr_one',
            email='mgr1@littlelemon.com',
            password='StrongPassword!2026',
            first_name='Marco',
            last_name='Rossi',
        )
        self.manager1.groups.add(self.manager_group)

        self.crew1 = User.objects.create_user(
            username='crew_one',
            email='crew1@littlelemon.com',
            password='StrongPassword!2026',
            first_name='Mateo',
            last_name='Silva',
        )
        self.crew1.groups.add(self.crew_group)

        self.customer1 = User.objects.create_user(
            username='cust_eligible',
            email='cust_eligible@example.com',
            password='StrongPassword!2026',
            first_name='Sofia',
            last_name='Alvarez',
        )

    def _login(self, username):
        resp = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        return resp.data['auth_token']

    def test_manager_and_superuser_can_list_users_without_sensitive_fields(self):
        for username in ('mgr_one', 'super_admin'):
            token = self._login(username)
            self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')

            resp = self.client.get('/api/manager/users/')
            self.assertEqual(resp.status_code, 200)
            usernames = [u['username'] for u in resp.data['results']]
            self.assertIn('mgr_one', usernames)
            self.assertIn('crew_one', usernames)
            self.assertIn('cust_eligible', usernames)

            sample = resp.data['results'][0]
            self.assertNotIn('password', sample)
            self.assertNotIn('last_login', sample)
            self.assertNotIn('user_permissions', sample)
            self.assertNotIn('is_superuser', sample)

            mgr_group_resp = self.client.get('/api/groups/manager/users')
            self.assertEqual(mgr_group_resp.status_code, 200)
            self.assertEqual([u['username'] for u in mgr_group_resp.data], ['mgr_one'])

            crew_group_resp = self.client.get('/api/groups/delivery-crew/users')
            self.assertEqual(crew_group_resp.status_code, 200)
            self.assertEqual([u['username'] for u in crew_group_resp.data], ['crew_one'])

    def test_add_remove_group_members_and_last_manager_protections(self):
        mgr_token = self._login('mgr_one')
        admin_token = self._login('super_admin')

        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')

        # 1. Cannot remove the last remaining manager
        last_mgr_del = self.client.delete(
            '/api/groups/manager/users',
            {'username': 'mgr_one'},
            format='json',
        )
        self.assertEqual(last_mgr_del.status_code, 400)
        self.assertIn('last remaining manager', last_mgr_del.data['message'].lower())

        # 2. Add eligible customer to Delivery Crew, reject duplicate, then remove
        add_crew = self.client.post(
            '/api/groups/delivery-crew/users',
            {'username': 'cust_eligible'},
            format='json',
        )
        self.assertEqual(add_crew.status_code, 201)
        self.assertTrue(
            self.customer1.groups.filter(name='Delivery Crew').exists()
        )

        dup_crew = self.client.post(
            '/api/groups/delivery-crew/users',
            {'username': 'cust_eligible'},
            format='json',
        )
        self.assertEqual(dup_crew.status_code, 400)

        rem_crew = self.client.delete(
            '/api/groups/delivery-crew/users',
            {'username': 'cust_eligible'},
            format='json',
        )
        self.assertEqual(rem_crew.status_code, 200)
        self.assertFalse(
            self.customer1.groups.filter(name='Delivery Crew').exists()
        )

        # 3. Add eligible customer as second Manager
        add_mgr = self.client.post(
            '/api/groups/manager/users',
            {'username': 'cust_eligible'},
            format='json',
        )
        self.assertEqual(add_mgr.status_code, 201)

        # 4. Non-superuser manager cannot remove their own Manager access even with 2 managers
        self_del = self.client.delete(
            '/api/groups/manager/users',
            {'username': 'mgr_one'},
            format='json',
        )
        self.assertEqual(self_del.status_code, 400)
        self.assertIn('own manager access', self_del.data['message'].lower())

        # 5. Superuser can remove second manager, leaving 1 manager, then cannot remove the last one
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {admin_token}')
        rem_mgr2 = self.client.delete(
            '/api/groups/manager/users',
            {'username': 'cust_eligible'},
            format='json',
        )
        self.assertEqual(rem_mgr2.status_code, 200)
        self.assertFalse(self.customer1.groups.filter(name='Manager').exists())

        admin_del_last = self.client.delete(
            '/api/groups/manager/users',
            {'username': 'mgr_one'},
            format='json',
        )
        self.assertEqual(admin_del_last.status_code, 400)

    def test_unauthorized_users_blocked_from_group_management(self):
        # Unauthenticated -> 401
        self.client.credentials()
        self.assertEqual(self.client.get('/api/manager/users/').status_code, 401)
        self.assertEqual(self.client.get('/api/groups/manager/users').status_code, 401)
        self.assertEqual(
            self.client.post('/api/groups/manager/users', {'username': 'cust_eligible'}, format='json').status_code,
            401,
        )
        self.assertEqual(
            self.client.delete('/api/groups/delivery-crew/users', {'username': 'crew_one'}, format='json').status_code,
            401,
        )

        # Customer and Delivery Crew -> 403
        for username in ('cust_eligible', 'crew_one'):
            token = self._login(username)
            self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
            self.assertEqual(self.client.get('/api/manager/users/').status_code, 403)
            self.assertEqual(self.client.get('/api/groups/manager/users').status_code, 403)
            self.assertEqual(
                self.client.post('/api/groups/manager/users', {'username': 'cust_eligible'}, format='json').status_code,
                403,
            )
            self.assertEqual(
                self.client.delete('/api/groups/manager/users', {'username': 'mgr_one'}, format='json').status_code,
                403,
            )
            self.assertEqual(self.client.get('/api/groups/delivery-crew/users').status_code, 403)
            self.assertEqual(
                self.client.post('/api/groups/delivery-crew/users', {'username': 'cust_eligible'}, format='json').status_code,
                403,
            )


class ManagerCategoryAPITests(APITestCase):
    def setUp(self):
        self.manager_group, _ = Group.objects.get_or_create(name='Manager')
        self.crew_group, _ = Group.objects.get_or_create(name='Delivery Crew')

        self.superuser = User.objects.create_superuser(
            username='cat_admin',
            email='cat_admin@littlelemon.com',
            password='StrongPassword!2026',
        )
        self.manager = User.objects.create_user(
            username='cat_manager',
            email='cat_manager@littlelemon.com',
            password='StrongPassword!2026',
        )
        self.manager.groups.add(self.manager_group)

        self.crew = User.objects.create_user(
            username='cat_crew',
            email='cat_crew@littlelemon.com',
            password='StrongPassword!2026',
        )
        self.crew.groups.add(self.crew_group)

        self.customer = User.objects.create_user(
            username='cat_customer',
            email='cat_customer@example.com',
            password='StrongPassword!2026',
        )

        self.existing_category = Category.objects.create(
            slug='starters',
            title='Starters',
        )
        self.existing_dish = MenuItem.objects.create(
            title='Bruschetta',
            slug='bruschetta',
            price=Decimal('9.50'),
            category=self.existing_category,
        )

    def _login(self, username):
        resp = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        return resp.data['auth_token']

    def test_manager_create_edit_delete_unused_category_and_validation(self):
        mgr_token = self._login('cat_manager')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')

        # 1. Create a new category (slug auto-generated)
        create_resp = self.client.post(
            '/api/categories',
            {'title': 'Seafood Specials'},
            format='json',
        )
        self.assertEqual(create_resp.status_code, 201)
        created = create_resp.data
        self.assertEqual(created['title'], 'Seafood Specials')
        self.assertEqual(created['slug'], 'seafood-specials')
        self.assertEqual(created['menu_item_count'], 0)

        # 2. Reject duplicate category name (case-insensitive)
        dup_resp = self.client.post(
            '/api/categories',
            {'title': 'seafood specials'},
            format='json',
        )
        self.assertEqual(dup_resp.status_code, 400)
        self.assertIn('title', dup_resp.data)

        # 3. Reject invalid/too-short name
        short_resp = self.client.post(
            '/api/categories',
            {'title': 'A'},
            format='json',
        )
        self.assertEqual(short_resp.status_code, 400)
        self.assertIn('title', short_resp.data)

        # 4. Edit category name
        edit_resp = self.client.patch(
            f"/api/categories/{created['id']}",
            {'title': 'Aegean Seafood'},
            format='json',
        )
        self.assertEqual(edit_resp.status_code, 200)
        self.assertEqual(edit_resp.data['title'], 'Aegean Seafood')

        # 5. Reject renaming to an existing category name
        dup_edit = self.client.patch(
            f"/api/categories/{created['id']}",
            {'title': 'STARTERS'},
            format='json',
        )
        self.assertEqual(dup_edit.status_code, 400)
        self.assertIn('title', dup_edit.data)

        # 6. Delete unused category
        del_resp = self.client.delete(f"/api/categories/{created['id']}")
        self.assertEqual(del_resp.status_code, 204)
        self.assertFalse(Category.objects.filter(id=created['id']).exists())

    def test_cannot_delete_category_with_assigned_menu_items(self):
        mgr_token = self._login('cat_manager')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')

        del_resp = self.client.delete(f'/api/categories/{self.existing_category.id}')
        self.assertEqual(del_resp.status_code, 400)
        self.assertIn('menu items', del_resp.data['message'].lower())

        # Category and its menu item must remain intact
        self.assertTrue(Category.objects.filter(id=self.existing_category.id).exists())
        self.assertTrue(MenuItem.objects.filter(id=self.existing_dish.id).exists())

    def test_permissions_and_public_customer_category_reading(self):
        # Public unauthenticated read allowed; mutations blocked (401)
        self.client.credentials()
        pub_list = self.client.get('/api/categories')
        self.assertEqual(pub_list.status_code, 200)
        self.assertEqual(pub_list.data['count'], 1)
        self.assertEqual(pub_list.data['results'][0]['menu_item_count'], 1)

        pub_detail = self.client.get(f'/api/categories/{self.existing_category.id}')
        self.assertEqual(pub_detail.status_code, 200)

        self.assertEqual(
            self.client.post('/api/categories', {'title': 'Drinks'}, format='json').status_code,
            401,
        )
        self.assertEqual(
            self.client.patch(
                f'/api/categories/{self.existing_category.id}',
                {'title': 'Appetizers'},
                format='json',
            ).status_code,
            401,
        )
        self.assertEqual(
            self.client.delete(f'/api/categories/{self.existing_category.id}').status_code,
            401,
        )

        # Customer and Delivery Crew can read (200) but cannot modify (403)
        for username in ('cat_customer', 'cat_crew'):
            token = self._login(username)
            self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
            self.assertEqual(self.client.get('/api/categories').status_code, 200)
            self.assertEqual(
                self.client.post('/api/categories', {'title': 'Drinks'}, format='json').status_code,
                403,
            )
            self.assertEqual(
                self.client.patch(
                    f'/api/categories/{self.existing_category.id}',
                    {'title': 'Appetizers'},
                    format='json',
                ).status_code,
                403,
            )
            self.assertEqual(
                self.client.delete(f'/api/categories/{self.existing_category.id}').status_code,
                403,
            )

        # Superuser can create and delete unused category
        admin_token = self._login('cat_admin')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {admin_token}')
        admin_create = self.client.post(
            '/api/categories',
            {'title': 'Seasonal Drinks'},
            format='json',
        )
        self.assertEqual(admin_create.status_code, 201)
        self.assertEqual(
            self.client.delete(f"/api/categories/{admin_create.data['id']}").status_code,
            204,
        )


class DeliveryCrewOrderAPITests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(slug='mains', title='Main Courses')
        self.dish = MenuItem.objects.create(
            title='Grilled Branzino',
            slug='grilled-branzino',
            price=Decimal('26.00'),
            category=self.category,
        )

        self.manager_group, _ = Group.objects.get_or_create(name='Manager')
        self.crew_group, _ = Group.objects.get_or_create(name='Delivery Crew')

        self.superuser = User.objects.create_superuser(
            username='del_admin',
            email='del_admin@littlelemon.com',
            password='StrongPassword!2026',
        )
        self.manager = User.objects.create_user(
            username='del_manager',
            email='del_manager@littlelemon.com',
            password='StrongPassword!2026',
            first_name='Marco',
            last_name='Rossi',
        )
        self.manager.groups.add(self.manager_group)

        self.crew1 = User.objects.create_user(
            username='del_crew1',
            email='del_crew1@littlelemon.com',
            password='StrongPassword!2026',
            first_name='Mateo',
            last_name='Silva',
        )
        self.crew1.groups.add(self.crew_group)

        self.crew2 = User.objects.create_user(
            username='del_crew2',
            email='del_crew2@littlelemon.com',
            password='StrongPassword!2026',
            first_name='Nadia',
            last_name='Haddad',
        )
        self.crew2.groups.add(self.crew_group)

        self.customer = User.objects.create_user(
            username='del_customer',
            email='del_customer@example.com',
            password='StrongPassword!2026',
            first_name='Elena',
            last_name='Papadopoulos',
        )

    def _login(self, username):
        resp = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        return resp.data['auth_token']

    def _create_and_assign_order(self, cust_token, mgr_token, crew_user, address_line_1):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')
        self.assertEqual(
            self.client.post(
                '/api/cart/menu-items',
                {'menuitem': self.dish.id, 'quantity': 2},
                format='json',
            ).status_code,
            201,
        )
        order_resp = self.client.post(
            '/api/orders',
            {
                'delivery_full_name': 'Elena Papadopoulos',
                'delivery_phone': '(312) 555-0194',
                'delivery_address_line_1': address_line_1,
                'delivery_address_line_2': 'Apt 4B',
                'delivery_city': 'Chicago',
                'delivery_postal_code': '60607',
                'delivery_instructions': 'Ring buzzer #402',
            },
            format='json',
        )
        self.assertEqual(order_resp.status_code, 201)
        order_id = order_resp.data['id']

        if crew_user is not None:
            self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')
            assign_resp = self.client.patch(
                f'/api/orders/{order_id}',
                {'delivery_crew': crew_user.id},
                format='json',
            )
            self.assertEqual(assign_resp.status_code, 200)

        return order_id

    def test_delivery_crew_retrieves_assigned_list_full_detail_and_marks_delivered(self):
        cust_token = self._login('del_customer')
        mgr_token = self._login('del_manager')
        crew1_token = self._login('del_crew1')

        order1_id = self._create_and_assign_order(
            cust_token, mgr_token, self.crew1, '842 W Randolph St'
        )
        order2_id = self._create_and_assign_order(
            cust_token, mgr_token, self.crew2, '1142 W Fulton Market'
        )
        unassigned_id = self._create_and_assign_order(
            cust_token, mgr_token, None, '500 N Michigan Ave'
        )

        # 1. Delivery crew retrieves only their own assigned order list
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {crew1_token}')
        list_resp = self.client.get('/api/orders')
        self.assertEqual(list_resp.status_code, 200)
        self.assertEqual(list_resp.data['count'], 1)
        self.assertEqual(list_resp.data['results'][0]['id'], order1_id)

        # 2. Delivery crew GET /api/orders/<id> returns complete OrderSerializer payload
        detail_resp = self.client.get(f'/api/orders/{order1_id}')
        self.assertEqual(detail_resp.status_code, 200)
        detail = detail_resp.data
        self.assertEqual(detail['id'], order1_id)
        self.assertEqual(detail['customer_name'], 'Elena Papadopoulos')
        self.assertEqual(detail['delivery_full_name'], 'Elena Papadopoulos')
        self.assertEqual(detail['delivery_phone'], '(312) 555-0194')
        self.assertEqual(detail['delivery_address_line_1'], '842 W Randolph St')
        self.assertEqual(detail['delivery_address_line_2'], 'Apt 4B')
        self.assertEqual(detail['delivery_city'], 'Chicago')
        self.assertEqual(detail['delivery_postal_code'], '60607')
        self.assertEqual(detail['delivery_instructions'], 'Ring buzzer #402')
        self.assertEqual(detail['delivery_fee'], '250.00')
        self.assertEqual(detail['total'], '302.00')
        self.assertFalse(detail['status'])
        self.assertEqual(len(detail['items']), 1)
        self.assertEqual(detail['items'][0]['menuitem_details']['title'], 'Grilled Branzino')
        self.assertEqual(detail['items'][0]['quantity'], 2)
        self.assertEqual(detail['items'][0]['price'], '52.00')

        # 3. Delivery crew marks assigned order delivered using PATCH
        patch_resp = self.client.patch(
            f'/api/orders/{order1_id}',
            {'status': True},
            format='json',
        )
        self.assertEqual(patch_resp.status_code, 200)
        self.assertTrue(patch_resp.data['status'])

        # Verify persisted status via GET
        after_patch = self.client.get(f'/api/orders/{order1_id}')
        self.assertEqual(after_patch.status_code, 200)
        self.assertTrue(after_patch.data['status'])

        # 4 & 5. Crew1 cannot retrieve or update Crew2's order or unassigned order (404)
        self.assertEqual(self.client.get(f'/api/orders/{order2_id}').status_code, 404)
        self.assertEqual(
            self.client.patch(f'/api/orders/{order2_id}', {'status': True}, format='json').status_code,
            404,
        )
        self.assertEqual(self.client.get(f'/api/orders/{unassigned_id}').status_code, 404)
        self.assertEqual(
            self.client.patch(f'/api/orders/{unassigned_id}', {'status': True}, format='json').status_code,
            404,
        )

    def test_delivery_crew_cannot_modify_protected_fields_or_delete_orders(self):
        cust_token = self._login('del_customer')
        mgr_token = self._login('del_manager')
        crew1_token = self._login('del_crew1')

        order_id = self._create_and_assign_order(
            cust_token, mgr_token, self.crew1, '842 W Randolph St'
        )
        original_order = Order.objects.get(id=order_id)

        # 6. Attempt to tamper with protected fields via PATCH
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {crew1_token}')
        tamper_resp = self.client.patch(
            f'/api/orders/{order_id}',
            {
                'status': True,
                'delivery_crew': self.crew2.id,
                'total': '0.01',
                'user': self.crew1.id,
                'delivery_address_line_1': '999 Hacked St',
                'delivery_full_name': 'Fake Name',
                'delivery_phone': '0000000000',
            },
            format='json',
        )
        self.assertEqual(tamper_resp.status_code, 200)

        reloaded = Order.objects.get(id=order_id)
        self.assertTrue(reloaded.status)
        self.assertEqual(reloaded.delivery_crew_id, self.crew1.id)
        self.assertEqual(reloaded.total, original_order.total)
        self.assertEqual(reloaded.user_id, self.customer.id)
        self.assertEqual(reloaded.delivery_address_line_1, '842 W Randolph St')
        self.assertEqual(reloaded.delivery_full_name, 'Elena Papadopoulos')
        self.assertEqual(reloaded.delivery_phone, '(312) 555-0194')

        # 7. Delivery crew cannot delete orders (403)
        self.assertEqual(self.client.delete(f'/api/orders/{order_id}').status_code, 403)
        self.assertTrue(Order.objects.filter(id=order_id).exists())

    def test_customer_unauthenticated_blocked_and_manager_superuser_unchanged(self):
        cust_token = self._login('del_customer')
        mgr_token = self._login('del_manager')
        admin_token = self._login('del_admin')

        order_id = self._create_and_assign_order(
            cust_token, mgr_token, self.crew1, '842 W Randolph St'
        )

        # 8. Customer cannot update delivery status (403)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')
        self.assertEqual(
            self.client.patch(f'/api/orders/{order_id}', {'status': True}, format='json').status_code,
            403,
        )

        # 9. Unauthenticated users blocked on all order endpoints (401)
        self.client.credentials()
        self.assertEqual(self.client.get('/api/orders').status_code, 401)
        self.assertEqual(self.client.get(f'/api/orders/{order_id}').status_code, 401)
        self.assertEqual(
            self.client.patch(f'/api/orders/{order_id}', {'status': True}, format='json').status_code,
            401,
        )
        self.assertEqual(self.client.delete(f'/api/orders/{order_id}').status_code, 401)

        # 10. Manager and Superuser retain full access (view, reassign, update status, delete)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')
        mgr_patch = self.client.patch(
            f'/api/orders/{order_id}',
            {'delivery_crew': self.crew2.id, 'status': True},
            format='json',
        )
        self.assertEqual(mgr_patch.status_code, 200)
        self.assertEqual(mgr_patch.data['delivery_crew'], self.crew2.id)
        self.assertTrue(mgr_patch.data['status'])

        self.client.credentials(HTTP_AUTHORIZATION=f'Token {admin_token}')
        self.assertEqual(self.client.get(f'/api/orders/{order_id}').status_code, 200)
        self.assertEqual(self.client.delete(f'/api/orders/{order_id}').status_code, 204)
        self.assertFalse(Order.objects.filter(id=order_id).exists())


class MenuItemHistoricalOrderIntegrityTests(APITestCase):
    """Regression tests for BUG-001: prevent MenuItem deletion from cascading into historical OrderItems."""

    def setUp(self):
        self.manager_group, _ = Group.objects.get_or_create(name='Manager')
        self.manager = User.objects.create_user(
            username='bug001_manager',
            email='bug001_manager@example.com',
            password='StrongPassword!2026',
        )
        self.manager.groups.add(self.manager_group)

        self.customer = User.objects.create_user(
            username='bug001_customer',
            email='bug001_customer@example.com',
            password='StrongPassword!2026',
        )

        self.category = Category.objects.create(slug='mains-integrity', title='Mains Integrity')
        self.ordered_dish = MenuItem.objects.create(
            title='Grilled Sea Bass',
            slug='grilled-sea-bass',
            price=Decimal('24.00'),
            featured=True,
            available=True,
            category=self.category,
        )
        self.unused_dish = MenuItem.objects.create(
            title='Seasonal Soup',
            slug='seasonal-soup',
            price=Decimal('9.50'),
            featured=False,
            available=True,
            category=self.category,
        )

    def _login(self, username):
        resp = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        return resp.data['auth_token']

    def test_deleting_unused_menu_item_succeeds(self):
        mgr_token = self._login('bug001_manager')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')

        detail_resp = self.client.get(f'/api/menu-items/{self.unused_dish.id}')
        self.assertEqual(detail_resp.status_code, 200)
        self.assertNotIn('calories', detail_resp.data)

        resp = self.client.delete(f'/api/menu-items/{self.unused_dish.id}')
        self.assertEqual(resp.status_code, 204)
        self.assertFalse(MenuItem.objects.filter(id=self.unused_dish.id).exists())

    def test_deleting_referenced_menu_item_blocked_and_preserves_order_history(self):
        cust_token = self._login('bug001_customer')
        mgr_token = self._login('bug001_manager')

        # Customer places an order containing ordered_dish
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')
        cart_resp = self.client.post(
            '/api/cart/menu-items',
            {'menuitem': self.ordered_dish.id, 'quantity': 2},
            format='json',
        )
        self.assertEqual(cart_resp.status_code, 201)

        order_resp = self.client.post('/api/orders', {}, format='json')
        self.assertEqual(order_resp.status_code, 201)
        order_id = order_resp.data['id']
        self.assertEqual(Decimal(order_resp.data['delivery_fee']), Decimal('250.00'))
        self.assertEqual(Decimal(order_resp.data['total']), Decimal('298.00'))

        # Manager attempts to delete referenced MenuItem -> blocked with 400
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')
        del_resp = self.client.delete(f'/api/menu-items/{self.ordered_dish.id}')
        self.assertEqual(del_resp.status_code, 400)
        self.assertIn('message', del_resp.data)
        self.assertIn('unavailable', del_resp.data['message'].lower())

        # ORM-level deletion is also protected via models.PROTECT
        with self.assertRaises(ProtectedError):
            self.ordered_dish.delete()

        # Verify MenuItem, OrderItem, and Order remain completely intact
        self.assertTrue(MenuItem.objects.filter(id=self.ordered_dish.id).exists())
        order_items = list(OrderItem.objects.filter(order_id=order_id))
        self.assertEqual(len(order_items), 1)
        self.assertEqual(order_items[0].menuitem_id, self.ordered_dish.id)
        self.assertEqual(order_items[0].quantity, 2)
        self.assertEqual(order_items[0].unit_price, Decimal('24.00'))
        self.assertEqual(order_items[0].price, Decimal('48.00'))

        order = Order.objects.get(id=order_id)
        self.assertEqual(order.delivery_fee, Decimal('250.00'))
        self.assertEqual(order.total, Decimal('298.00'))

        # Order details API still returns the original item details and total
        detail_resp = self.client.get(f'/api/orders/{order_id}')
        self.assertEqual(detail_resp.status_code, 200)
        self.assertEqual(Decimal(detail_resp.data['total']), Decimal('298.00'))
        self.assertEqual(len(detail_resp.data['items']), 1)
        self.assertEqual(detail_resp.data['items'][0]['menuitem_details']['title'], 'Grilled Sea Bass')
        self.assertEqual(detail_resp.data['items'][0]['quantity'], 2)

        # Marking the item unavailable instead of deleting succeeds cleanly
        unavail_resp = self.client.patch(
            f'/api/menu-items/{self.ordered_dish.id}',
            {'available': False},
            format='json',
        )
        self.assertEqual(unavail_resp.status_code, 200)
        self.assertFalse(unavail_resp.data['available'])


class UnavailableMenuItemOrderingTests(APITestCase):
    """Regression tests for BUG-002: prevent adding or checking out unavailable MenuItems."""

    def setUp(self):
        self.manager_group, _ = Group.objects.get_or_create(name='Manager')
        self.manager = User.objects.create_user(
            username='bug002_manager',
            email='bug002_manager@example.com',
            password='StrongPassword!2026',
        )
        self.manager.groups.add(self.manager_group)

        self.customer = User.objects.create_user(
            username='bug002_customer',
            email='bug002_customer@example.com',
            password='StrongPassword!2026',
        )

        self.category = Category.objects.create(slug='starters-avail', title='Starters Avail')
        self.available_dish = MenuItem.objects.create(
            title='Lemon Chicken',
            slug='lemon-chicken',
            price=Decimal('16.00'),
            available=True,
            category=self.category,
        )
        self.second_available_dish = MenuItem.objects.create(
            title='Greek Salad',
            slug='greek-salad-avail',
            price=Decimal('11.00'),
            available=True,
            category=self.category,
        )
        self.unavailable_dish = MenuItem.objects.create(
            title='Sold Out Lamb',
            slug='sold-out-lamb',
            price=Decimal('26.00'),
            available=False,
            category=self.category,
        )

    def _login(self, username):
        resp = self.client.post(
            '/api/token/login/',
            {'username': username, 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        return resp.data['auth_token']

    def test_cart_accepts_available_and_rejects_unavailable_menu_item(self):
        cust_token = self._login('bug002_customer')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')

        # Adding an available dish succeeds
        ok_resp = self.client.post(
            '/api/cart/menu-items',
            {'menuitem': self.available_dish.id, 'quantity': 1},
            format='json',
        )
        self.assertEqual(ok_resp.status_code, 201)

        # Adding an unavailable dish is rejected with 400
        bad_resp = self.client.post(
            '/api/cart/menu-items',
            {'menuitem': self.unavailable_dish.id, 'quantity': 1},
            format='json',
        )
        self.assertEqual(bad_resp.status_code, 400)
        self.assertIn('menuitem', bad_resp.data)
        self.assertFalse(
            Cart.objects.filter(user=self.customer, menuitem=self.unavailable_dish).exists()
        )

    def test_checkout_rejects_item_made_unavailable_after_cart_add_and_creates_no_partial_order(self):
        cust_token = self._login('bug002_customer')
        mgr_token = self._login('bug002_manager')

        # Customer adds two available items to cart
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')
        cart1 = self.client.post(
            '/api/cart/menu-items',
            {'menuitem': self.available_dish.id, 'quantity': 1},
            format='json',
        )
        cart2 = self.client.post(
            '/api/cart/menu-items',
            {'menuitem': self.second_available_dish.id, 'quantity': 2},
            format='json',
        )
        self.assertEqual(cart1.status_code, 201)
        self.assertEqual(cart2.status_code, 201)

        # Manager marks the first dish unavailable after it was added to cart
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {mgr_token}')
        patch_dish = self.client.patch(
            f'/api/menu-items/{self.available_dish.id}',
            {'available': False},
            format='json',
        )
        self.assertEqual(patch_dish.status_code, 200)

        # Updating quantity on the now-unavailable cart item is also rejected
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {cust_token}')
        qty_patch = self.client.patch(
            f'/api/cart/menu-items/{cart1.data["id"]}',
            {'quantity': 3},
            format='json',
        )
        self.assertEqual(qty_patch.status_code, 400)

        # Checkout must fail with 400 identifying the unavailable item, leaving NO Order/OrderItem
        # and NOT silently removing items from the cart
        orders_before = Order.objects.count()
        order_items_before = OrderItem.objects.count()

        checkout_resp = self.client.post('/api/orders', {}, format='json')
        self.assertEqual(checkout_resp.status_code, 400)
        self.assertIn('unavailable_items', checkout_resp.data)
        self.assertEqual(len(checkout_resp.data['unavailable_items']), 1)
        self.assertEqual(
            checkout_resp.data['unavailable_items'][0]['menuitem_id'],
            self.available_dish.id,
        )
        self.assertIn('Lemon Chicken', checkout_resp.data['message'])

        self.assertEqual(Order.objects.count(), orders_before)
        self.assertEqual(OrderItem.objects.count(), order_items_before)
        self.assertEqual(Cart.objects.filter(user=self.customer).count(), 2)

        # Customer removes the unavailable item -> valid available-item checkout succeeds
        remove_resp = self.client.delete(f'/api/cart/menu-items/{cart1.data["id"]}')
        self.assertEqual(remove_resp.status_code, 204)

        valid_checkout = self.client.post('/api/orders', {}, format='json')
        self.assertEqual(valid_checkout.status_code, 201)
        self.assertEqual(Decimal(valid_checkout.data['delivery_fee']), Decimal('250.00'))
        self.assertEqual(Decimal(valid_checkout.data['total']), Decimal('272.00'))
        self.assertEqual(len(valid_checkout.data['items']), 1)
        self.assertEqual(
            valid_checkout.data['items'][0]['menuitem'],
            self.second_available_dish.id,
        )
        self.assertEqual(Cart.objects.filter(user=self.customer).count(), 0)


class CheckoutTotalAndDeliveryFeeTests(APITestCase):
    """Verifies Final Total = Subtotal + Delivery Fee (Rs. 250) with zero tax and anti-spoofing."""

    def setUp(self):
        self.customer = User.objects.create_user(
            username='checkout_total_cust',
            email='checkout_total_cust@example.com',
            password='StrongPassword!2026',
        )
        self.category = Category.objects.create(slug='rice-test', title='Rice Test')
        self.item_650 = MenuItem.objects.create(
            title='Vegetable Rice & Curry',
            slug='veg-rice-test',
            price=Decimal('650.00'),
            available=True,
            category=self.category,
        )
        self.item_900 = MenuItem.objects.create(
            title='Fish Rice & Curry',
            slug='fish-rice-test',
            price=Decimal('900.00'),
            available=True,
            category=self.category,
        )

    def _login(self):
        resp = self.client.post(
            '/api/token/login/',
            {'username': 'checkout_total_cust', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {resp.data['auth_token']}")

    def test_case_a_subtotal_1300_plus_delivery_250_equals_1550_and_blocks_total_spoofing(self):
        self._login()
        self.assertEqual(
            self.client.post(
                '/api/cart/menu-items',
                {'menuitem': self.item_650.id, 'quantity': 2},
                format='json',
            ).status_code,
            201,
        )

        # Client attempts to spoof total/delivery_fee/tax; backend must ignore and compute authoritatively
        resp = self.client.post(
            '/api/orders',
            {
                'total': '1.00',
                'delivery_fee': '0.00',
                'tax': '999.00',
                'delivery_full_name': 'Test Customer',
                'delivery_phone': '+94 77 123 4567',
                'delivery_address_line_1': '12 Galle Road',
                'delivery_city': 'Colombo',
                'delivery_postal_code': '00300',
            },
            format='json',
        )
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(Decimal(resp.data['delivery_fee']), Decimal('250.00'))
        self.assertEqual(Decimal(resp.data['total']), Decimal('1550.00'))
        self.assertNotIn('tax', resp.data)
        self.assertNotIn('estimated_tax', resp.data)

        saved = Order.objects.get(id=resp.data['id'])
        self.assertEqual(saved.delivery_fee, Decimal('250.00'))
        self.assertEqual(saved.total, Decimal('1550.00'))

    def test_case_b_subtotal_900_plus_delivery_250_equals_1150(self):
        self._login()
        self.assertEqual(
            self.client.post(
                '/api/cart/menu-items',
                {'menuitem': self.item_900.id, 'quantity': 1},
                format='json',
            ).status_code,
            201,
        )

        resp = self.client.post('/api/orders', {}, format='json')
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(Decimal(resp.data['delivery_fee']), Decimal('250.00'))
        self.assertEqual(Decimal(resp.data['total']), Decimal('1150.00'))

    def test_case_c_empty_cart_rejected(self):
        self._login()
        orders_before = Order.objects.count()
        resp = self.client.post('/api/orders', {}, format='json')
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(Order.objects.count(), orders_before)
