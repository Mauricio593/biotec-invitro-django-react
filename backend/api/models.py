from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, MaxValueValidator
import numpy as np
from scipy import stats
import pandas as pd
from statsmodels.stats.multicomp import pairwise_tukeyhsd


# -------------------------
#  USUARIO PERSONALIZADO
# -------------------------
class User(AbstractUser):
    ROLE_CHOICES = (
        ('admin', 'Administrador'),
        ('student', 'Estudiante'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='student')

    def __str__(self):
        return f"{self.username} ({self.role})"


# -------------------------
#  PLANTA
# -------------------------
class Planta(models.Model):
    nombre = models.CharField(max_length=150)

    def __str__(self):
        return self.nombre


# -------------------------
#  VARIABLES
# -------------------------
class Variable(models.Model):
    nombre = models.CharField(max_length=200)

    def __str__(self):
        return self.nombre


# -------------------------
#  TRATAMIENTOS
# -------------------------
class Tratamiento(models.Model):
    nombre = models.CharField(max_length=50)   # T1, T2, T3…
    planta = models.ForeignKey(Planta, on_delete=models.CASCADE)
    variable = models.ForeignKey(Variable, on_delete=models.CASCADE)

    def __str__(self):
        return f"{self.variable.nombre} - {self.nombre}"


# -------------------------
#  VALORES (R1, R2, R3…)
# -------------------------
class Valor(models.Model):
    tratamiento = models.ForeignKey(Tratamiento, on_delete=models.CASCADE)
    planta = models.ForeignKey(Planta, on_delete=models.CASCADE)
    repeticion = models.IntegerField()
    valor = models.FloatField()
    fecha = models.DateField(auto_now_add=True)  
    def __str__(self):
        return f"{self.tratamiento.nombre} - {self.planta} - R{self.repeticion}"


# -------------------------
#  RESULTADOS ESTADÍSTICOS
# -------------------------

class AnalisisEstadistico(models.Model):
    tratamiento = models.ForeignKey(Tratamiento, on_delete=models.CASCADE)
    promedio = models.FloatField(null=True, blank=True)
    anova_pvalue = models.FloatField(null=True, blank=True)
    tukey_resultado = models.TextField(null=True, blank=True)

    def calcular_estadisticas(self):
        valores = Valor.objects.filter(tratamiento=self.tratamiento).values_list("valor", flat=True)

        if len(valores) == 0:
            return

        # Promedio
        self.promedio = np.mean(valores)

        # ANOVA
        todos_tratamientos = Tratamiento.objects.filter(variable=self.tratamiento.variable)
        grupos = []

        for t in todos_tratamientos:
            datos = Valor.objects.filter(tratamiento=t).values_list("valor", flat=True)
            if len(datos) > 0:
                grupos.append(list(datos))

        if len(grupos) > 1:
            anova = stats.f_oneway(*grupos)
            self.anova_pvalue = float(anova.pvalue)

            # Tukey
            data = []
            labels = []

            for t in todos_tratamientos:
                datos = Valor.objects.filter(tratamiento=t).values_list("valor", flat=True)
                for v in datos:
                    data.append(v)
                    labels.append(t.nombre)

            df = pd.DataFrame({"valor": data, "grupo": labels})
            tukey = pairwise_tukeyhsd(df["valor"], df["grupo"], alpha=0.05)
            self.tukey_resultado = str(tukey.summary())

        self.save()

    def __str__(self):
        return f"Análisis {self.tratamiento.nombre}"
