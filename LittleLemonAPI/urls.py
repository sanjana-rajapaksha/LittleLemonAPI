from django.urls import path, include

urlpatterns = [
    path('', include('djoser.urls')),
    path('', include('djoser.urls.authtoken')),
]

#Djoser automatically provides commonly used user authentication endpoints

# /api/users/	        POST	Register a user
# /api/users/me/	    GET	    Get the authenticated user's details
# /api/token/login/  	POST	Obtain an authentication token
# /api/token/logout/ 	POST	Invalidate the current token