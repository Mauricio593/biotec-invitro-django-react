import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "../assets/styles/dashboard.css";

export default function Navbar() {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();

  return (
    <div className="navbar-futuristic flex justify-between items-center px-6 py-3">
      <h2 className="navbar-title"                   >⚡ BioTechLab — Cultivo In Vitro</h2>

      <button
        className="btn-logout-futuristic"
        onClick={() => {
          logout();
          navigate("/");
        }}
      >
        .....
      </button>
    </div>
  );
}
