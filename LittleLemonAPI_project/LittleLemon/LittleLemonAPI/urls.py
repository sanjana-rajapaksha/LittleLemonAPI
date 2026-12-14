from django.urls import path, include
from . import views

urlpatterns = [
    path('', include('djoser.urls')),
    path('', include('djoser.urls.authtoken')),
    path('menu-items',views.MenuItemsView.as_view(), name = 'menu-items'),
    path('menu-items/<int:pk>', views.SingleMenuItemView.as_view()),
    path('groups/manager/users', views.ManagerGroupView.as_view()),
    path('groups/delivery-crew/users',views.DeliveryCrewGroupView.as_view()),
    path('manager/users/', views.ManagerUsersListView.as_view(), name='manager-users'),
    path('cart/menu-items', views.CartView.as_view()),
    path('cart/menu-items/<int:pk>', views.SingleCartItemView.as_view()),
    path('orders', views.OrdersView.as_view()),
    path('orders/<int:pk>', views.SingleOrderView.as_view()),
    path('categories', views.CategoriesView.as_view()),
    path('categories/<int:pk>', views.SingleCategoryView.as_view()),
    path('customer/profile/', views.CustomerProfileView.as_view(), name='customer-profile'),
]

#Djoser automatically provides commonly used user authentication endpoints

# /api/users/	        POST	Register a user
# /api/users/me/	    GET	    Get the authenticated user's details
# /api/token/login/  	POST	Obtain an authentication token
# /api/token/logout/ 	POST	Invalidate the current token