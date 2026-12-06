import { createContext, useContext, useState, useCallback } from "react";

const NotificacionesContext = createContext();

export function NotificacionesProvider({ children }) {
  const [notificaciones, setNotificaciones] = useState([]);

  // Función para lanzar una notificación
  const mostrarNotificacion = useCallback((mensaje, tipo = "info") => {
    const id = Date.now();
    setNotificaciones((prev) => [...prev, { id, mensaje, tipo }]);

    // Desaparece automáticamente después de 4 segundos
    setTimeout(() => {
      setNotificaciones((prev) => prev.filter((n) => n.id !== id));
    }, 4000);
  }, []);

  const eliminarNotificacion = (id) => {
    setNotificaciones((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <NotificacionesContext.Provider value={{ mostrarNotificacion }}>
      {children}
      {/* CONTENEDOR DE NOTIFICACIONES */}
      <div style={{
        position: "fixed", top: "20px", right: "20px", zIndex: 9999,
        display: "flex", flexDirection: "column", gap: "10px", pointerEvents: "none"
      }}>
        {notificaciones.map((n) => {
          // Colores según el tipo de notificación
          let bg = "#f3f4f6", border = "#d1d5db", color = "#374151", icon = "ℹ️";
          if (n.tipo === "exito") { bg = "#dcfce7"; border = "#86efac"; color = "#166534"; icon = "✅"; }
          if (n.tipo === "error") { bg = "#fef2f2"; border = "#fecaca"; color = "#991b1b"; icon = "⚠️"; }
          if (n.tipo === "advertencia") { bg = "#fffbeb"; border = "#fde68a"; color = "#92400e"; icon = "⚠️"; }

          return (
            <div 
              key={n.id}
              onClick={() => eliminarNotificacion(n.id)}
              style={{
                pointerEvents: "auto", cursor: "pointer",
                minWidth: "280px", maxWidth: "400px", padding: "1rem", 
                background: bg, border: `1px solid ${border}`, color: color,
                borderRadius: "10px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.2)",
                display: "flex", alignItems: "flex-start", gap: "10px",
                animation: "slideIn 0.3s ease-out",
                fontSize: "0.9rem", fontWeight: "500"
              }}
            >
              <span style={{ fontSize: "1.2rem" }}>{icon}</span>
              <p style={{ margin: 0, flex: 1 }}>{n.mensaje}</p>
            </div>
          );
        })}
      </div>

      {/* Animación CSS inyectada */}
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </NotificacionesContext.Provider>
  );
}

export const useNotificaciones = () => useContext(NotificacionesContext);