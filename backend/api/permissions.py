from rest_framework.permissions import BasePermission


class IsAdminOrReadCreateOnly(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        
        if not user.is_authenticated:
            return False

        # Admin: TODO PERMITIDO
        if user.role == "admin":
            return True

        # Estudiante: puede crear y editar, pero NO eliminar
        if request.method in ("GET", "POST", "PUT", "PATCH"):
            return True

        # DELETE prohibido
        return False
