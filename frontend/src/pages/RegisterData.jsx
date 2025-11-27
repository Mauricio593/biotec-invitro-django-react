import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { useNavigate } from "react-router-dom";

const VARIABLES = [
  { id: 1, name: "Numero de brote" },
  { id: 2, name: "Altura de planta (cm)" },
  { id: 3, name: "Número de hojas por brote" },
  { id: 4, name: "Largo de raíz (cm)" },
  { id: 5, name: "Callosidad (%)" },
  { id: 6, name: "Contaminación fúngica (%)" },
  { id: 7, name: "Contaminación bacteriana (%)" },
  { id: 8, name: "Oxidación polifenólica (%)" },
  { id: 9, name: "Mortalidad (%)" },
];

export default function RegisterData() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(true);

  return (
    <div className="app-layout">
      {/* SIDEBAR */}
      <Sidebar />

      {/* CONTENIDO PRINCIPAL */}
      <div className="home-content">
        <Navbar />

        {/* TÍTULO */}
        <h1 className="text-3xl font-bold text-cyan-300 neon-glow mb-6">
          Registrar Variables — BioTech Laboratory
        </h1>

        {/* BOTÓN PARA MOSTRAR/OCULTAR */}
        <button
          className="mb-6 p-3 bg-cyan-500 hover:bg-cyan-600 text-white font-semibold rounded-lg transition-all"
          onClick={() => setVisible(!visible)}
        >
          {visible ? "Ocultar Variables" : "Mostrar Variables"}
        </button>

        {/* TARJETAS DE VARIABLES */}
        {visible && (
          <div className="stats-grid">
            {VARIABLES.map((v) => (
              <div
                key={v.id}
                onClick={() => navigate(`/variable/${v.id}`)}
                className="card cursor-pointer hover:shadow-xl transition transform hover:-translate-y-1"
              >
                <h2 className="text-lg font-semibold text-white">{v.name}</h2>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
