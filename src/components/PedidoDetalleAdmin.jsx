import { useState } from "react";
import { supabase } from "../lib/supabase"; 
import VisorDiseno, { IconoOjo } from "./VisorDiseno";
import ChatPedido from "./ChatPedido";

const PASOS = [
  { id: "Pendiente", label: "Pedido recibido", icon: "📦" },
  { id: "En proceso", label: "En preparación", icon: "🎨" },
  { id: "Enviado", label: "En camino", icon: "🚚" },
  { id: "Entregado", label: "Entregado", icon: "✅" }
];

function PedidoDetalleAdmin({ pedido, onClose, onUpdateStatus }) {
  const [precioCotizacion, setPrecioCotizacion] = useState("");
  const [guardandoPrecio, setGuardandoPrecio] = useState(false);
  const [mostrarDiseno, setMostrarDiseno] = useState(false);

  const indiceActual = PASOS.findIndex(p => p.id === pedido.estado);
  const pasoActualIndex = indiceActual !== -1 ? indiceActual : 0;
  
  const esCotizacion = pedido.pago_estado === "revision_cotizacion" || pedido.pago_estado === "cotizacion";
  const itemPersonalizado = pedido.items?.find(i => i.es_personalizado);
  const config = itemPersonalizado?.configuracion;

  const handleAsignarPrecio = async () => {
    const precioNum = parseFloat(precioCotizacion);
    if (isNaN(precioNum) || precioNum <= 0) return alert("Ingresa un precio válido.");

    setGuardandoPrecio(true);
    try {
      await supabase.from("pedidos").update({ 
        total: precioNum, 
        pago_estado: "cotizacion_enviada",
        estado: "Pendiente" 
      }).eq("id", pedido.id);
      
      alert(`Cotización de $${precioNum.toFixed(2)} enviada al cliente.`);
      onClose(); 
      window.location.reload();
    } catch (error) {
      alert("Error al guardar el precio.");
    } finally {
      setGuardandoPrecio(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content seguimiento-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "700px" }}>
        <button className="modal-close" onClick={onClose}>×</button>

        <div className="seguimiento-header">
          <h2>Pedido #{pedido.id}</h2>
          <p>Cliente: <strong>{pedido.cliente}</strong> | Total: <strong>{pedido.total}</strong></p>
        </div>

        {/* BOTÓN DEL OJO PARA VER EL DISEÑO */}
        {config && (
          <div style={{ marginBottom: "1.5rem", textAlign: "center" }}>
            <button 
              onClick={() => setMostrarDiseno(true)}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "white", border: "1px solid #4f46e5", color: "#4f46e5", padding: "0.6rem 1.2rem", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s" }}
            >
              <IconoOjo /> Ver Diseño del Cliente
            </button>
          </div>
        )}

        {mostrarDiseno && config && <VisorDiseno config={config} onClose={() => setMostrarDiseno(false)} />}

        {/* SECCIÓN DE COTIZACIÓN */}
        {esCotizacion && (
          <div style={{ background: "#fffbeb", padding: "1.5rem", borderRadius: "12px", border: "1px solid #f59e0b", marginBottom: "2rem" }}>
            <h3 style={{ color: "#92400e", marginBottom: "0.5rem" }}>⚠️ Asignar Precio al Diseño</h3>
            <p style={{ fontSize: "0.9rem", color: "#b45309", marginBottom: "1rem" }}>
              Usa el chat de abajo si necesitas aclarar algo con el cliente. Cuando estés listo, envía el precio.
            </p>
            <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
              <input 
                type="number" 
                placeholder="Precio final (MXN)" 
                value={precioCotizacion}
                onChange={(e) => setPrecioCotizacion(e.target.value)}
                style={{ flex: 1, padding: "0.75rem", borderRadius: "8px", border: "1px solid #d1d5db" }}
              />
              <button onClick={handleAsignarPrecio} disabled={guardandoPrecio} style={{ padding: "0.75rem 1.5rem", background: "#f59e0b", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>
                {guardandoPrecio ? "Guardando..." : "Enviar Cotización"}
              </button>
            </div>
          </div>
        )}

        {/* CHAT */}
        <ChatPedido pedidoId={pedido.id} />

        {/* LÍNEA DE TIEMPO Y ACTUALIZAR ESTADO */}
        <div className="timeline-container" style={{ marginTop: "2rem" }}>
          <div className="timeline-track">
            <div className="timeline-progress" style={{ width: `${(pasoActualIndex / (PASOS.length - 1)) * 100}%` }}></div>
            {PASOS.map((paso, index) => {
              const completado = index <= pasoActualIndex;
              const activo = index === pasoActualIndex;
              return (
                <div key={paso.id} className={`timeline-step ${completado ? 'completado' : ''} ${activo ? 'activo' : ''}`}>
                  <div className="step-icon">{completado ? paso.icon : <div className="step-dot"></div>}</div>
                  <span className="step-label">{paso.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="actualizar-estado-section">
          <h3>Actualizar estado del pedido</h3>
          <div className="estado-buttons">
            {PASOS.map((paso) => (
              <button
                key={paso.id}
                className={`btn-estado ${pedido.estado === paso.id ? 'current' : ''}`}
                onClick={() => onUpdateStatus(pedido.id, paso.id)}
                disabled={pedido.estado === paso.id || esCotizacion}
              >
                {paso.label}
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

export default PedidoDetalleAdmin;