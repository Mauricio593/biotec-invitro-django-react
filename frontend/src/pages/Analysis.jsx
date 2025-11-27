import React, { useEffect, useState } from "react";
import api from "../api/axiosConfig";

export default function Analysis() {
  const [results, setResults] = useState(null);

  useEffect(() => {
    api.get("/analysis/").then((res) => setResults(res.data));
  }, []);

  if (!results) return <p>Cargando análisis...</p>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Resultados estadísticos</h1>

      <div className="bg-white p-4 shadow rounded mb-4">
        <h2 className="font-semibold mb-2">📊 ANOVA</h2>
        <pre className="bg-gray-100 p-3 rounded">
          {JSON.stringify(results.anova, null, 2)}
        </pre>
      </div>

      <div className="bg-white p-4 shadow rounded">
        <h2 className="font-semibold mb-2">🧪 Tukey</h2>
        <pre className="bg-gray-100 p-3 rounded">
          {JSON.stringify(results.tukey, null, 2)}
        </pre>
      </div>
    </div>
  );
}
