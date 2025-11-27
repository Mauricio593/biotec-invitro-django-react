import React from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import "../assets/styles/dashboard.css"; // Importamos tu CSS

export default function AppLayout({ children }) {
  return (
    <div className="app-layout">
      {/* Sidebar */}
      <Sidebar />

      {/* Contenido principal */}
      <div className="main-content">
        <Navbar />

        <div className="page-container">
          {children}
        </div>
      </div>
    </div>
  );
}
