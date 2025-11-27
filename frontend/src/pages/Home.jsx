import React, { useEffect, useState } from "react";
import api from "../api/axiosConfig";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function Home() {
  const [stats, setStats] = useState({
    experimentos: 0,
    variables: 0,
    tratamientos: 0,
    grafico: [],
  });

  const [anova, setAnova] = useState(null); // ⭐ Nuevo estado

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [plantaRes, variableRes, tratamientoRes, graficoRes] =
        await Promise.all([
          api.get("/plantas/"), // Experimentos
          api.get("/variables/"), // Fix aquí: era /viables/
          api.get("/tratamientos/"),
          api.get("/analisis/"), // Datos grafico
        ]);

      setStats({
        experimentos: plantaRes.data.length,
        variables: variableRes.data.length,
        tratamientos: tratamientoRes.data.length,
        grafico: graficoRes.data,
      });
    } catch (error) {
      console.error("Error cargando estadísticas:", error);
    }
  };

  // --------------------------------------------------------------------
  // ⭐ Ejecutar ANOVA para una variable por ID (ejemplo: variable 1)
  // --------------------------------------------------------------------
  const ejecutarAnova = async () => {
    try {
      const response = await api.get(`/statistics/anova/1/`);
      setAnova(response.data);
    } catch (error) {
      console.error("Error ejecutando ANOVA:", error);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar />

      <div className="home-content">
        <Navbar />

        {/* TÍTULO */}
        <h1 className="text-3xl font-bold text-cyan-300 neon-glow mb-6">
          Panel de Control — BioTech Laboratory
        </h1>

        {/* CARDS */}
        <div className="stats-grid">
          <div className="card">
            <h3 className="text-lg font-bold text-cyan-700">Número de plantas</h3>
            <p className="text-4xl font-black mt-2">{stats.experimentos}</p>
          </div>

          <div className="card">
            <h3 className="text-lg font-bold text-cyan-700">Categorías</h3>
            <p className="text-4xl font-black mt-2">{stats.variables}</p>
          </div>

          <div className="card">
            <h3 className="text-lg font-bold text-cyan-700">Tratamientos</h3>
            <p className="text-4xl font-black mt-2">{stats.tratamientos}</p>
          </div>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* GRÁFICO PROMEDIOS */}
        {/* ---------------------------------------------------------------- */}

        <div className="glass-panel mt-10">
          <h2 className="text-xl font-bold mb-4 text-cyan-300 neon-glow">
            Promedios Generales por Variable
          </h2>

          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={stats.grafico}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="nombre" stroke="#00eaff" />
              <YAxis stroke="#a8f826f5" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(0,20,40,0.9)",
                  border: "1px solid #00eaff",
                  color: "#fff",
                }}
              />
              <Bar dataKey="promedio" fill="#00eaff" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* BOTÓN PARA ANOVA */}
        {/* ---------------------------------------------------------------- */}

        <button
          onClick={ejecutarAnova}
          className="mt-10 px-6 py-3 bg-cyan-500 text-black font-bold rounded-xl neon-glow hover:bg-cyan-300 transition"
        >
          Ejecutar ANOVA
        </button>

        {/* ---------------------------------------------------------------- */}
        {/* RESULTADO DEL ANOVA */}
        {/* ---------------------------------------------------------------- */}

        {anova && (
          <div className="glass-panel mt-8 p-6">
            <h2 className="text-xl font-bold text-cyan-300 neon-glow mb-3">
              Resultado ANOVA
            </h2>

            <pre className="bg-black/40 p-4 rounded-lg text-cyan-200 overflow-auto">
              {JSON.stringify(anova.tabla, null, 2)}
            </pre>

            <p className="mt-4 text-lg font-semibold text-cyan-300">
              <strong>Conclusión:</strong> {anova.conclusion}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
