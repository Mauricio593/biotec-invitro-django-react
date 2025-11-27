from django.urls import path, include 
from rest_framework.routers import DefaultRouter
from .views import (
    PlantaViewSet,
    VariableViewSet,
    TratamientoViewSet,
    ValorViewSet, AnalisisViewSet
)
from .views import StatsView
router = DefaultRouter()
router.register(r'plantas', PlantaViewSet)
router.register(r'variables', VariableViewSet)
router.register(r'tratamientos', TratamientoViewSet)
router.register(r'valores', ValorViewSet)
router.register(r'analisis', AnalisisViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
