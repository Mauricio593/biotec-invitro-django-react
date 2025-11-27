import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import "../assets/styles/login.css";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(username, password);
      navigate("/home");
    } catch (error) {
      alert("Credenciales incorrectas 🚫");
    }
  };

  return (
    <div className="future-bg">
      {/* Partículas del fondo */}
      <div className="particles"></div>

      <form className="login-box neon-border" onSubmit={handleSubmit}>
        <h2 className="title">Acceso al Sistema ⚡</h2>

        <div className="input-group">
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <label>Usuario</label>
        </div>

        <div className="input-group">
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <label>Contraseña</label>
        </div>

        <button className="btn-neon">Ingresar →</button>
      </form>
    </div>
  );
}
