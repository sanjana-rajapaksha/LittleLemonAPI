from django.shortcuts import render
from rest_framework import generics,status
from rest_framework.response import Response
from django.contrib.auth.models import User, Group
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from .models import MenuItem
from .serializers import MenuItemSerializer, UserSerializer
from .permissions import IsManagerOrAdmin, IsManager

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


class ManagerGroupView(APIView):

    permission_classes = [IsManager]

    def get(self, request):
        managers = User.objects.filter(groups__name='Manager')
        serializer = UserSerializer(managers, many=True)
        return Response(serializer.data)

    def post(self, request):
        username = request.data.get('username')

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

        manager_group = Group.objects.get(name='Manager')
        manager_group.user_set.add(user)

        return Response(
            {'message': f'{username} added to Manager group'},
            status=status.HTTP_201_CREATED
        )

    def delete(self, request):
        username = request.data.get('username')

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

        manager_group = Group.objects.get(name='Manager')

        if not manager_group.user_set.filter(id=user.id).exists():
            return Response(
                {'message': 'User is not a member of Manager group'},
                status=status.HTTP_400_BAD_REQUEST
            )

        manager_group.user_set.remove(user)

        return Response(
            {'message': f'{username} removed from Manager group'},
            status=status.HTTP_200_OK
        )
    

class DeliveryCrewGroupView(APIView):

    permission_classes = [IsManager]

    def get(self, request):
        delivery_crew = User.objects.filter(groups__name='Delivery Crew')

        serializer = UserSerializer(delivery_crew, many=True)

        return Response(serializer.data)

    def post(self, request):
        username = request.data.get('username')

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

        delivery_group = Group.objects.get(name='Delivery Crew')
        delivery_group.user_set.add(user)

        return Response(
            {'message': f'{username} added to Delivery Crew group'},
            status=status.HTTP_201_CREATED
        )

    def delete(self, request):
        username = request.data.get('username')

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

        delivery_group = Group.objects.get(name='Delivery Crew')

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