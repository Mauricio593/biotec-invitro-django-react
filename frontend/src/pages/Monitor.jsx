import React from "react";

const Monitor = () => {
  return (
    <div className="flex-1 p-10 bg-gradient-to-br from-green-100 via-blue-100 to-red-100 min-h-screen overflow-y-auto">
      <h1 className="text-4xl font-bold text-green-700 mb-6 text-center">
        Monitoreo de Variables
      </h1>
      <p className="text-blue-700 text-center mb-10">
        Aquí se visualizarán las variables experimentales en tiempo real o mediante gráficos.
      </p>

      <div className="max-w-5xl mx-auto bg-white/80 shadow-lg rounded-2xl p-6">
        <h2 className="text-2xl font-semibold text-green-800 mb-4">
          📈 Panel de monitoreo
        </h2>
        <p className="text-gray-600">
          Esta sección mostrará las gráficas de evolución de las variables.
        </p>
      </div>
    </div>
  );
};

export default Monitor;
