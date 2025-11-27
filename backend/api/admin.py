from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Planta, Variable, Tratamiento, Valor, AnalisisEstadistico

# ---------------------------
#  USER PERSONALIZADO
# ---------------------------
@admin.register(User)
class UserAdmin(BaseUserAdmin):
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Rol del usuario", {"fields": ("role",)}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ("Rol del usuario", {"fields": ("role",)}),
    )
    list_display = ("username", "email", "role", "is_staff")
    search_fields = ("username", "email")


# ---------------------------
#  PLANTA
# ---------------------------
@admin.register(Planta)
class PlantaAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre")
    search_fields = ("nombre",)


# ---------------------------
#  VARIABLE
# ---------------------------
@admin.register(Variable)
class VariableAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre")
    search_fields = ("nombre",)


# ---------------------------
#  TRATAMIENTO
# ---------------------------
@admin.register(Tratamiento)
class TratamientoAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "planta", "variable")
    list_filter = ("planta", "variable")
    search_fields = ("nombre",)


# ---------------------------
#  VALORES
# ---------------------------
@admin.register(Valor)
class ValorAdmin(admin.ModelAdmin):
    list_display = ("id", "tratamiento", "planta", "repeticion", "valor", "fecha")
    list_filter = ("tratamiento","fecha")
    search_fields = ("tratamiento__nombre", "planta", "fecha")


# ---------------------------
#  ANÁLISIS ESTADÍSTICO
# ---------------------------
@admin.register(AnalisisEstadistico)
class AnalisisEstadisticoAdmin(admin.ModelAdmin):
    list_display = ("id", "tratamiento", "promedio", "anova_pvalue")
    list_filter = ("tratamiento",)
    search_fields = ("tratamiento__nombre",)
