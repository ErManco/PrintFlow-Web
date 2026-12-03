import { useState } from "react";
import { supabase } from "../lib/supabase"; 
import VisorDiseno, { IconoOjo } from "./VisorDiseno";
import ChatPedido from "./ChatPedido";
import { usePedidos } from "../context/PedidosContext";

const PASOS = [
  { id: "Pendiente", label: "Pedido recibido", icon: "📦" },
  { id: "En proceso", label: "En preparación", icon: "🎨" },
  { id: "Enviado", label: "En camino", icon: "🚚" },
  { id: "Entregado", label: "Entregado", icon: "✅" }
];

function PedidoDetalleAdmin({ pedido, onClose, onUpdateStatus }) {
  const { recargarPedidos } = usePedidos();
  const [precioCotizacion, setPrecioCotizacion] = useState("");
  const [guardandoPrecio, setGuardandoPrecio] = useState(false);
  const [mostrarDiseno, setMostrarDiseno] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [eliminando, setEliminando] = useState(false);

  const indiceActual = PASOS.findIndex(p => p.id === pedido.estado);
  const pasoActualIndex = indiceActual !== -1 ? indiceActual : 0;
  
  const esCotizacion = pedido.pago_estado === "revision_cotizacion" || pedido.pago_estado === "cotizacion";
  const estaCancelado = pedido.estado === "Cancelado";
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
      
      alert(`Cotización de $${precioNum.toFixed(2)} enviada.`);
      recargarPedidos(); 
      onClose(); 
    } catch (error) {
      alert("Error al guardar el precio.");
    } finally {
      setGuardandoPrecio(false);
    }
  };

  const handleCancelarPedido = async () => {
    const confirmar = window.confirm("¿Estás seguro de que deseas cancelar este pedido? Esta acción no se puede deshacer.");
    if (!confirmar) return;

    setCancelando(true);
    try {
      const { error: errPedido } = await supabase.from("pedidos").update({ 
        estado: "Cancelado", 
        pago_estado: "cancelado" 
      }).eq("id", pedido.id);

      if (errPedido) throw new Error("No se pudo actualizar el estado: " + errPedido.message);
      
      try {
        await supabase.from("chat_mensajes").insert({
          pedido_id: pedido.id,
          emisor_id: pedido.cliente_id,
          mensaje: "⚠️ Este pedido ha sido cancelado por el administrador. Si tienes dudas, por favor usa la sección de Contacto. Este chat y el pedido se eliminarán automáticamente en un lapso de 1 a 3 días.",
          imagen_url: null
        });
      } catch (chatError) {
        console.error("No se pudo enviar el mensaje automático al chat:", chatError);
      }

      alert("Pedido cancelado exitosamente.");
      recargarPedidos();
      onClose(); 
    } catch (error) {
      alert(error.message);
    } finally {
      setCancelando(false);
    }
  };

  const handleEliminarDefinitivamente = async () => {
    const confirmar = window.confirm("⚠️ ATENCIÓN: ¿Estás seguro de que deseas eliminar este pedido definitivamente? Se borrarán el chat, las imágenes y el historial. Esta acción NO se puede deshacer.");
    if (!confirmar) return;

    setEliminando(true);
    try {
      // Al borrar el pedido, Supabase borrará en cascada los items y los mensajes del chat
      const { error } = await supabase.from("pedidos").delete().eq("id", pedido.id);
      
      if (error) throw error;

      alert("Pedido eliminado permanentemente.");
      recargarPedidos();
      onClose(); 
    } catch (error) {
      alert("Error al eliminar el pedido: " + error.message);
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content seguimiento-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "800px" }}>
        <button className="modal-close" onClick={onClose}>×</button>

        <div className="seguimiento-header">
          <h2 style={{ textDecoration: estaCancelado ? "line-through" : "none", color: estaCancelado ? "#ef4444" : "#111827" }}>
            Pedido #{pedido.id}
          </h2>
          <p>Cliente: <strong>{pedido.cliente}</strong> | Total: <strong>{pedido.total}</strong></p>
        </div>

        {estaCancelado && (
          <div style={{ background: "#fef2f2", padding: "1rem", borderRadius: "12px", border: "1px solid #fecaca", marginBottom: "1.5rem", textAlign: "center", color: "#991b1b" }}>
            <h3 style={{ margin: 0 }}>Este pedido ha sido cancelado</h3>
            <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.85rem" }}>⏳ Este registro se eliminará automáticamente en un lapso de 1 a 3 días.</p>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
          
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {config && (
              <button 
                onClick={() => setMostrarDiseno(true)}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", background: "#f5f3ff", border: "1px solid #4f46e5", color: "#4f46e5", padding: "1rem", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s" }}
              >
                <IconoOjo /> Ver Diseño del Cliente
              </button>
            )}

            <div className="timeline-container" style={{ padding: "1rem 0", opacity: estaCancelado ? 0.4 : 1 }}>
              <div className="timeline-track">
                <div className="timeline-progress" style={{ width: `${(pasoActualIndex / (PASOS.length - 1)) * 100}%` }}></div>
                {PASOS.map((paso, index) => {
                  const completado = index <= pasoActualIndex;
                  const activo = index === pasoActualIndex;
                  return (
                    <div key={paso.id} className={`timeline-step ${completado ? 'completado' : ''} ${activo ? 'activo' : ''}`}>
                      <div className="step-icon" style={{ width: "30px", height: "30px", fontSize: "0.8rem" }}>{completado ? paso.icon : <div className="step-dot"></div>}</div>
                      <span className="step-label" style={{ fontSize: "0.65rem" }}>{paso.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", background: esCotizacion && !estaCancelado ? "#fffbeb" : "white", padding: "1rem", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
            {estaCancelado ? (
              <div style={{ textAlign: "center", color: "#6b7280" }}>
                <p>No hay acciones disponibles para pedidos cancelados.</p>
              </div>
            ) : esCotizacion ? (
              <>
                <h3 style={{ color: "#92400e", marginBottom: "0.5rem", fontSize: "1rem" }}>Asignar Precio</h3>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input 
                    type="number" 
                    placeholder="MXN" 
                    value={precioCotizacion}
                    onChange={(e) => setPrecioCotizacion(e.target.value)}
                    style={{ flex: 1, padding: "0.6rem", borderRadius: "8px", border: "1px solid #d1d5db" }}
                  />
                  <button onClick={handleAsignarPrecio} disabled={guardandoPrecio} style={{ padding: "0.6rem 1rem", background: "#f59e0b", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>
                    {guardandoPrecio ? "..." : "Enviar"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 style={{ marginBottom: "0.5rem", fontSize: "1rem", color: "#374151" }}>Actualizar Estado</h3>
                <div className="estado-buttons" style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {PASOS.map((paso) => (
                    <button
                      key={paso.id}
                      className={`btn-estado ${pedido.estado === paso.id ? 'current' : ''}`}
                      onClick={() => onUpdateStatus(pedido.id, paso.id)}
                      disabled={pedido.estado === paso.id}
                      style={{ fontSize: "0.75rem", padding: "0.3rem 0.6rem" }}
                    >
                      {paso.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <ChatPedido pedidoId={pedido.id} bloqueado={estaCancelado} />

        {/* BOTONES DE ACCIÓN (Cancelar o Eliminar) */}
        <div style={{ marginTop: "1.5rem", borderTop: "1px solid #e5e7eb", paddingTop: "1rem", display: "flex", justifyContent: "flex-end", gap: "1rem" }}>
          
          {/* Si NO está cancelado, mostramos el botón de Cancelar */}
          {!estaCancelado && pedido.estado !== "Entregado" && (
            <button 
              onClick={handleCancelarPedido}
              disabled={cancelando}
              style={{ background: "transparent", color: "#ef4444", border: "1px solid #ef4444", padding: "0.5rem 1rem", borderRadius: "8px", fontSize: "0.85rem", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#fef2f2"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              {cancelando ? "Cancelando..." : "Cancelar este Pedido"}
            </button>
          )}

          {/* Si YA está cancelado, mostramos el botón de Eliminar Definitivamente */}
          {estaCancelado && (
            <button 
              onClick={handleEliminarDefinitivamente}
              disabled={eliminando}
              style={{ background: "#991b1b", color: "white", border: "none", padding: "0.6rem 1.2rem", borderRadius: "8px", fontSize: "0.85rem", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: "0.5rem" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#7f1d1d"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "#991b1b"; }}
            >
              {eliminando ? "Eliminando..." : "🗑️ Eliminar Definitivamente"}
            </button>
          )}
        </div>

        {mostrarDiseno && config && <VisorDiseno config={config} onClose={() => setMostrarDiseno(false)} />}
      </div>
    </div>
  );
}

export default PedidoDetalleAdmin;