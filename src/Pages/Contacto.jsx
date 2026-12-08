import { useState } from "react";
import MapaCliente from "../components/MapaCliente";
import { supabase } from "../lib/supabase";
import { useNotificaciones } from "../context/NotificacionesContext";
import "./PrintFlow.css";

const formularioInicial = { nombre: "", email: "", asunto: "", mensaje: "" };
const opciones = [
  { nombre: "Llámanos", detalle: "Para dudas rápidas o sobre un pedido.", ruta: "tel:+529981731070", accion: "+52 (998) 173 1070" },
  { nombre: "Envíanos un correo", ruta: "mailto:PrintFlow98@gmail.com", accion: "PrintFlow98@gmail.com" },
  { nombre: "Usa el formulario", detalle: "Si tu consulta es sobre un pedido, incluye su número en el mensaje.", ruta: "#mensaje-contacto", accion: "Ir al formulario" },
];
const campos = [
  ["nombre", "Nombre completo", "text", "name"],
  ["email", "Correo electrónico", "email", "email"],
  ["asunto", "Asunto", "text", "off"],
];

export default function Contacto() {
  const { mostrarNotificacion } = useNotificaciones();
  const [formData, setFormData] = useState(formularioInicial);
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  function cambiarCampo(event) {
    const { name, value } = event.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (cargando) return;
    setCargando(true);
    setError("");

    try {
      const { error } = await supabase.from("mensajes_contacto").insert([formData]);
      if (error) throw error;
      setFormData(formularioInicial);
      setEnviado(true);
      mostrarNotificacion("¡Mensaje enviado con éxito!", "exito");
    } catch {
      setError("No se pudo enviar el mensaje. Conservamos tu texto para que puedas reintentar.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="pf-page pf-contact">
      <div className="pf-page-heading pf-color-heading">
        <h1>Contacto</h1>
        <p>Elige cómo hablar con PrintFlow.</p>
      </div>
      <MapaCliente titulo="¿Cómo prefieres contactarnos?" puntos={opciones} />
      <section className="pf-contact-form" id="mensaje-contacto" aria-labelledby="titulo-contacto" tabIndex={-1}>
        <h2 id="titulo-contacto">Escríbenos</h2>
        {enviado ? (
          <div>
            <p role="status">¡Mensaje enviado! Te responderemos al correo que indicaste.</p>
            <button type="button" className="pf-button" onClick={() => setEnviado(false)}>Escribir otro mensaje</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <p className="pf-contact-error" role="alert">{error}</p>}
            {campos.map(([nombre, etiqueta, tipo, autocompletar]) => (
              <label className="pf-field" key={nombre}>{etiqueta}
                <input name={nombre} type={tipo} autoComplete={autocompletar} required value={formData[nombre]} onChange={cambiarCampo} />
              </label>
            ))}
            <label className="pf-field">Mensaje
              <textarea name="mensaje" rows={5} required value={formData.mensaje} onChange={cambiarCampo} />
            </label>
            <button type="submit" className="pf-button pf-primary" disabled={cargando}>{cargando ? "Enviando…" : "Enviar mensaje"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
