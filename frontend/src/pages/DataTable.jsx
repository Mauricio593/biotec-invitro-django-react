import React, { useEffect, useState } from "react";
import api from "../api/axiosConfig";
import * as XLSX from "xlsx";

export default function DataTable() {
  const [table, setTable] = useState([]);

  useEffect(() => {
    api.get("/data-table/").then((res) => setTable(res.data));
  }, []);

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(table);
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    XLSX.writeFile(wb, "tabla_completa.xlsx");
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Tabla completa</h1>

      <button
        onClick={exportExcel}
        className="bg-green-600 text-white px-4 py-2 rounded mt-4"
      >
        Exportar Excel
      </button>

      <table className="w-full table-auto mt-4 bg-white shadow rounded">
        <thead>
          <tr className="bg-gray-200">
            {table.length > 0 &&
              Object.keys(table[0]).map((col) => (
                <th key={col} className="p-2 border">{col}</th>
              ))}
          </tr>
        </thead>
        <tbody>
          {table.map((row, i) => (
            <tr key={i} className="text-center">
              {Object.values(row).map((v, j) => (
                <td key={j} className="p-2 border">{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
