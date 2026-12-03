import { useState } from "react";
import { supabase } from "../lib/supabase";

function Contacto() {
  const [formData, setFormData] = useState({ nombre: "", email: "", asunto: "", mensaje: "" });
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCargando(true);
    setError("");

    // Insertamos en la tabla de Supabase
    const { error: err } = await supabase
      .from("mensajes_contacto")
      .insert([formData]);

    if (err) {
      setError("Hubo un error al enviar el mensaje. Intenta de nuevo.");
      console.error(err);
    } else {
      setEnviado(true);
      setTimeout(() => {
        setEnviado(false);
        setFormData({ nombre: "", email: "", asunto: "", mensaje: "" });
      }, 4000);
    }
    setCargando(false);
  };

  return (
    <main style={{ maxWidth: "1000px", margin: "2rem auto", padding: "0 1rem" }}>
      <div className="catalog-header" style={{ textAlign: "center", marginBottom: "2rem" }}>
        <span className="badge-collection">SOPORTE</span>
        <h1>Ponte en contacto</h1>
        <p>¿Tienes dudas sobre un pedido o quieres cotizar un diseño personalizado? Escríbenos.</p>
      </div>

      <div className="contact-layout" style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "2rem", background: "white", borderRadius: "16px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
        
        {/* Información de contacto (Izquierda) */}
        <div className="contact-info-panel" style={{ background: "#f9fafb", padding: "3rem", borderRight: "1px solid #e5e7eb" }}>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "0.5rem", color: "#111827" }}>Información de contacto</h2>
          <p style={{ color: "#6b7280", marginBottom: "2rem", fontSize: "0.95rem" }}>Estamos aquí para ayudarte a crear la playera perfecta.</p>
          
          <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", alignItems: "center" }}>
            <div style={{ background: "white", width: "40px", height: "40px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>📞</div>
            <div>
              <h4 style={{ margin: 0, fontSize: "0.95rem", color: "#111827" }}>Teléfono</h4>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#6b7280" }}>+52 (998) 173 1070</p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", alignItems: "center" }}>
            <div style={{ background: "white", width: "40px", height: "40px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>✉️</div>
            <div>
              <h4 style={{ margin: 0, fontSize: "0.95rem", color: "#111827" }}>Correo</h4>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#6b7280" }}>PrintFlow98@Gmail.com</p>
            </div>
          </div>
        </div>

        {/* Formulario (Derecha) */}
        <div className="contact-form-panel" style={{ padding: "3rem" }}>
          {enviado ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", textAlign: "center" }}>
              <div style={{ width: "60px", height: "60px", background: "#d1fae5", color: "#10b981", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", marginBottom: "1rem" }}>✓</div>
              <h3 style={{ fontSize: "1.5rem", color: "#111827", marginBottom: "0.5rem" }}>¡Mensaje enviado!</h3>
              <p style={{ color: "#6b7280" }}>Gracias por escribirnos, te responderemos a la brevedad.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {error && <div style={{ background: "#fef2f2", color: "#ef4444", padding: "0.75rem", borderRadius: "6px", fontSize: "0.9rem" }}>{error}</div>}
              
              <div className="campo" style={{ margin: 0 }}>
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.3rem" }}>Nombre completo</label>
                <input type="text" required value={formData.nombre} onChange={(e) => setFormData({...formData, nombre: e.target.value})} style={{ width: "100%", padding: "0.75rem", border: "1px solid #d1d5db", borderRadius: "8px" }} />
              </div>

              <div className="campo" style={{ margin: 0 }}>
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.3rem" }}>Correo electrónico</label>
                <input type="email" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} style={{ width: "100%", padding: "0.75rem", border: "1px solid #d1d5db", borderRadius: "8px" }} />
              </div>

              <div className="campo" style={{ margin: 0 }}>
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.3rem" }}>Asunto</label>
                <input type="text" required value={formData.asunto} onChange={(e) => setFormData({...formData, asunto: e.target.value})} style={{ width: "100%", padding: "0.75rem", border: "1px solid #d1d5db", borderRadius: "8px" }} />
              </div>

              <div className="campo" style={{ margin: 0 }}>
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.3rem" }}>Mensaje</label>
                <textarea rows="4" required value={formData.mensaje} onChange={(e) => setFormData({...formData, mensaje: e.target.value})} style={{ width: "100%", padding: "0.75rem", border: "1px solid #d1d5db", borderRadius: "8px", resize: "none" }} />
              </div>

              <button type="submit" className="btn-primary" style={{ width: "100%", padding: "1rem", borderRadius: "8px", fontWeight: "bold", marginTop: "0.5rem" }} disabled={cargando}>
                {cargando ? "Enviando..." : "Enviar Mensaje"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export default Contacto;