import React, { useEffect, useState } from "react";
import axios from "../api/axiosConfig";
import * as XLSX from "xlsx";

export default function Reports() {
  const [experiments, setExperiments] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("access");
        const response = await axios.get("/experiments/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setExperiments(response.data);
      } catch (error) {
        console.error("Error al cargar los datos:", error);
      }
    };
    fetchData();
  }, []);

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(experiments);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Experimentos");
    XLSX.writeFile(wb, "experimentos.xlsx");
  };

  return (
    <div className="reports-container">
      <h1>📊 Reportes de Experimentos</h1>
      <button onClick={exportToExcel}>Exportar a Excel</button>

      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Descripción</th>
            <th>Fecha</th>
          </tr>
        </thead>
        <tbody>
          {experiments.map((exp) => (
            <tr key={exp.id}>
              <td>{exp.nombre}</td>
              <td>{exp.descripcion}</td>
              <td>{exp.fecha}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
