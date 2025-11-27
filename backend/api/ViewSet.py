from rest_framework.views import APIView
from rest_framework.response import Response
from .models import AnalisisEstadistico
from .serializers import AnalisisSerializer

class StatsView(APIView):
    def get(self, request):
        analisis = AnalisisEstadistico.objects.all()
        serializer = AnalisisSerializer(analisis, many=True)
        return Response(serializer.data)
