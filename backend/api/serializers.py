from rest_framework import serializers
from .models import User, Planta, Variable, Tratamiento, Valor, AnalisisEstadistico


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = "__all__"


class PlantaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Planta
        fields = "__all__"


class VariableSerializer(serializers.ModelSerializer):
    class Meta:
        model = Variable
        fields = "__all__"


class ValorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Valor
        fields = ["id","tratamiento","planta","repeticion","valor","fecha"]


class TratamientoSerializer(serializers.ModelSerializer):
    valores = ValorSerializer(many=True, read_only=True, source="valor_set")

    class Meta:
        model = Tratamiento
        fields = ["id", "nombre", "planta", "variable", "valores"]


class AnalisisSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnalisisEstadistico
        fields = "__all__"
