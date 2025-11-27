from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Planta, Variable, Tratamiento, Valor, AnalisisEstadistico
from .serializers import *
from .permissions import IsAdminOrReadCreateOnly
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import AnalisisEstadistico
from .serializers import AnalisisSerializer

class StatsView(APIView):
    def get(self, request):
        analisis = AnalisisEstadistico.objects.all()
        serializer = AnalisisSerializer(analisis, many=True)
        return Response(serializer.data)

class PlantaViewSet(viewsets.ModelViewSet):
    queryset = Planta.objects.all()
    serializer_class = PlantaSerializer
    permission_classes = [IsAdminOrReadCreateOnly]


class VariableViewSet(viewsets.ModelViewSet):
    queryset = Variable.objects.all()
    serializer_class = VariableSerializer
    permission_classes = [IsAdminOrReadCreateOnly]


class TratamientoViewSet(viewsets.ModelViewSet):
    queryset = Tratamiento.objects.all()
    serializer_class = TratamientoSerializer
    permission_classes = [IsAdminOrReadCreateOnly]


class ValorViewSet(viewsets.ModelViewSet):
    queryset = Valor.objects.all()
    serializer_class = ValorSerializer
    permission_classes = [IsAdminOrReadCreateOnly]


class AnalisisViewSet(viewsets.ModelViewSet):
    queryset = AnalisisEstadistico.objects.all()
    serializer_class = AnalisisSerializer
    permission_classes = [IsAdminOrReadCreateOnly]

    @action(detail=False, methods=["POST"])
    def calcular(self, request):
        tratamiento_id = request.data["tratamiento"]

        resultado, _ = AnalisisEstadistico.objects.get_or_create(
            tratamiento_id=tratamiento_id
        )
        resultado.calcular_estadisticas()

        return Response(AnalisisSerializer(resultado).data)
