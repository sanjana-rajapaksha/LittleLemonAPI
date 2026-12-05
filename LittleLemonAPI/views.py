from django.shortcuts import render
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from .models import MenuItem
from .serializers import MenuItemSerializer
from .permissions import IsManagerOrAdmin

# Create your views here.
class MenuItemsView(generics.ListCreateAPIView):  #ListAPIView retrieves multiple objects
    queryset = MenuItem.objects.all()             #ListCreateAPIView allows both GET and POST requests
    serializer_class = MenuItemSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            permission_classes = [IsManagerOrAdmin]
        else:
            permission_classes = [IsAuthenticated]

        return [permission() for permission in permission_classes]

class SingleMenuItemView(generics.RetrieveUpdateDestroyAPIView):  #RetrieveAPIView retrieves one object
    queryset = MenuItem.objects.all()                             #RetrieveUpdateDestroyAPIView allows GET, PUT, PATCH, and DELETE requests
    serializer_class = MenuItemSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            permission_classes = [IsAuthenticated]
        else:
            permission_classes = [IsManagerOrAdmin]

        return [permission() for permission in permission_classes]