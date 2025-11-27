import { LogOut, FileSpreadsheet, FlaskConical, Database } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Sidebar() {
  const navigate = useNavigate();
  const role = localStorage.getItem("role");

  return (
    <aside className="sidebar-futuristic p-6">
      <h2 className="sidebar-title">⚡ BioTech Lab</h2>

      <nav className="space-y-4 mt-8">
        <button onClick={() => navigate("/home")} className="nav-btn">
          <Database className="icon" /> inicio
        </button>

        <button onClick={() => navigate("/register-data")} className="nav-btn">
          <FlaskConical className="icon" /> Registrar Datos
        </button>

        <button onClick={() => navigate("/variablefrom")} className="nav-btn">
          <FileSpreadsheet className="icon" /> Variables
        </button>

        <button onClick={() => navigate("/reports")} className="nav-btn">
          📊 Reportes
        </button>
      </nav>

      <button
        className="logout-btn mt-10"
        onClick={() => {
          localStorage.clear();
          navigate("/");
        }}
      >
        <LogOut className="icon" /> Cerrar Sesión
      </button>
    </aside>
  );
}
