from rest_framework.permissions import BasePermission


class IsManager(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.groups.filter(name='Manager').exists()
        )


class IsDeliveryCrew(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user #The user making the request
            and request.user.is_authenticated  #Checks whether the user is logged in
            and request.user.groups.filter(name='Delivery Crew').exists() #Checks whether the user belongs to the specified group
        )

class IsManagerOrAdmin(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and (
                request.user.is_superuser
                or request.user.groups.filter(name='Manager').exists()
            )
        )

class IsManagerOrDeliveryCrew(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and (
                request.user.is_superuser
                or request.user.groups.filter(
                    name__in=['Manager', 'Delivery Crew']
                ).exists()
            )
        )