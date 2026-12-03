import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

function AdminMensajes() {
  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensajeSeleccionado, setMensajeSeleccionado] = useState(null);

  useEffect(() => {
    const cargarMensajes = async () => {
      const { data, error } = await supabase
        .from("mensajes_contacto")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (!error && data) setMensajes(data);
      setCargando(false);
    };
    cargarMensajes();
  }, []);

  const handleMarcarLeido = async (id, leido) => {
    await supabase.from("mensajes_contacto").update({ leido }).eq("id", id);
    setMensajes(mensajes.map(m => m.id === id ? { ...m, leido } : m));
  };

  return (
    <main style={{ maxWidth: "1000px", margin: "2rem auto", padding: "0 1rem" }}>
      <div className="catalog-header">
        <span className="badge-collection">ADMINISTRACIÓN</span>
        <h1>Bandeja de Entrada</h1>
        <p>Revisa los mensajes enviados desde el formulario de contacto.</p>
      </div>

      {cargando ? <p>Cargando mensajes...</p> : mensajes.length === 0 ? (
        <div className="empty-state">
          <h3 className="empty-title">No hay mensajes nuevos</h3>
          <p className="empty-text">Los mensajes que envíen los clientes aparecerán aquí.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "1.5rem", background: "white", borderRadius: "16px", border: "1px solid #e5e7eb", overflow: "hidden", height: "600px" }}>
          
          {/* Lista de mensajes */}
          <div style={{ borderRight: "1px solid #e5e7eb", overflowY: "auto" }}>
            {mensajes.map((msg) => (
              <div 
                key={msg.id} 
                onClick={() => { setMensajeSeleccionado(msg); if (!msg.leido) handleMarcarLeido(msg.id, true); }}
                style={{ padding: "1rem", borderBottom: "1px solid #f3f4f6", cursor: "pointer", background: mensajeSeleccionado?.id === msg.id ? "#f5f3ff" : msg.leido ? "white" : "#e0e7ff" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                  <strong style={{ fontSize: "0.9rem", color: "#111827" }}>{msg.nombre}</strong>
                  {!msg.leido && <span style={{ width: "8px", height: "8px", background: "#4f46e5", borderRadius: "50%", marginTop: "4px" }}></span>}
                </div>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#6b7280", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{msg.asunto}</p>
              </div>
            ))}
          </div>

          {/* Contenido del mensaje */}
          <div style={{ padding: "2rem", overflowY: "auto" }}>
            {mensajeSeleccionado ? (
              <>
                <div style={{ borderBottom: "1px solid #e5e7eb", paddingBottom: "1rem", marginBottom: "1.5rem" }}>
                  <h2 style={{ fontSize: "1.5rem", margin: "0 0 0.5rem 0", color: "#111827" }}>{mensajeSeleccionado.asunto}</h2>
                  <p style={{ margin: 0, color: "#6b7280", fontSize: "0.9rem" }}>
                    De: <strong>{mensajeSeleccionado.nombre}</strong> ({mensajeSeleccionado.email})
                  </p>
                  <p style={{ margin: "0.2rem 0 0 0", color: "#9ca3af", fontSize: "0.8rem" }}>
                    {new Date(mensajeSeleccionado.created_at).toLocaleString()}
                  </p>
                </div>
                <p style={{ lineHeight: "1.6", color: "#374151", whiteSpace: "pre-wrap" }}>{mensajeSeleccionado.mensaje}</p>
                <a href={`mailto:${mensajeSeleccionado.email}`} style={{ display: "inline-block", marginTop: "2rem", padding: "0.6rem 1.5rem", background: "#4f46e5", color: "white", borderRadius: "8px", textDecoration: "none", fontWeight: "bold" }}>
                  Responder por Correo
                </a>
              </>
            ) : (
              <div style={{ textAlign: "center", color: "#9ca3af", marginTop: "4rem" }}>
                <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>✉️</div>
                <p>Selecciona un mensaje para leerlo.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminMensajes;