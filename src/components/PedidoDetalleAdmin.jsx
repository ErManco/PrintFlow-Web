import { useState } from "react";
import { supabase } from "../lib/supabase"; 
import VisorDiseno, { IconoOjo } from "./VisorDiseno";
import ChatPedido from "./ChatPedido";
import { usePedidos } from "../context/PedidosContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import DesgloseCotizacion from "./DesgloseCotizacion";
import { EnlaceDestino, enlaceValido, modalidadesEntrega } from "./DestinoEnvio";

const PASOS = [
  { id: "Pendiente", label: "Pedido recibido", icon: "📦" },
  { id: "En proceso", label: "En preparación", icon: "🎨" },
  { id: "Enviado", label: "En camino", icon: "🚚" },
  { id: "Entregado", label: "Entregado", icon: "✅" }
];

function PedidoDetalleAdmin({ pedido, onClose, onUpdateStatus }) {
  const { recargarPedidos } = usePedidos();
  const { mostrarNotificacion } = useNotificaciones();
  const esCatalogo = Boolean(pedido.destino_envio);
  const [precioCotizacion, setPrecioCotizacion] = useState(() =>
    pedido.subtotal_cotizacion ?? (esCatalogo
      ? (pedido.items || []).reduce((total, item) => total + Number(item.precio) * Number(item.cantidad), 0).toFixed(2)
      : pedido.pago_estado === "cotizacion_enviada" ? pedido.total.replace(/^\$/, "") : "")
  );
  const [costoEnvio, setCostoEnvio] = useState(pedido.costo_envio ?? "");
  const [fuenteEnvio, setFuenteEnvio] = useState(pedido.fuente_envio ?? "manual");
  const [servicioEnvio, setServicioEnvio] = useState(pedido.servicio_envio ?? "");
  const [modalidad, setModalidad] = useState(pedido.modalidad_entrega ?? (pedido.costo_envio != null ? "envio" : ""));
  const costoEntrega = modalidad === "recoleccion" ? 0 : costoEnvio;
  const [guardandoPrecio, setGuardandoPrecio] = useState(false);
  const [mostrarDiseno, setMostrarDiseno] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  
  // Estado para el modal de confirmación de cancelación
  const [confirmarCancelacion, setConfirmarCancelacion] = useState(false);

  const indiceActual = PASOS.findIndex(p => p.id === pedido.estado);
  const pasoActualIndex = indiceActual !== -1 ? indiceActual : 0;
  
  const esCotizacion = pedido.pago_estado === "revision_cotizacion" || pedido.pago_estado === "cotizacion_enviada";
  const estaCancelado = pedido.estado === "Cancelado";
  const itemPersonalizado = pedido.items?.find(i => i.es_personalizado);
  const config = itemPersonalizado?.configuracion;
  const destino = pedido.destino_envio ?? config;

  const handleAsignarPrecio = async event => {
    event.preventDefault();
    if (guardandoPrecio) return;
    setGuardandoPrecio(true);
    try {
      const { data: total, error } = await supabase.rpc("enviar_cotizacion_con_entrega", {
        p_pedido_id: pedido.id,
        p_subtotal: precioCotizacion,
        p_modalidad: modalidad,
        p_costo: costoEntrega,
        p_fuente: fuenteEnvio,
        p_servicio: servicioEnvio.trim(),
      });
      if (error) throw error;
      mostrarNotificacion(`Cotización de $${Number(total).toFixed(2)} MXN enviada al cliente.`, "exito");
      await recargarPedidos();
    } catch (error) {
      mostrarNotificacion("Error al guardar el precio: " + error.message, "error");
    } finally {
      setGuardandoPrecio(false);
    }
  };

  const handleCancelarPedido = async () => {
    setConfirmarCancelacion(false); // Cerramos el mini-modal
    setCancelando(true);
    try {
      const { error: errPedido } = await supabase.from("pedidos").update({ estado: "Cancelado", pago_estado: "cancelado" }).eq("id", pedido.id);
      if (errPedido) throw new Error("No se pudo actualizar el estado: " + errPedido.message);
      
      try {
        await supabase.from("chat_mensajes").insert({
          pedido_id: pedido.id, emisor_id: pedido.cliente_id,
          mensaje: "⚠️ Este pedido ha sido cancelado por el administrador. Si tienes dudas, por favor usa la sección de Contacto. Este chat y el pedido se eliminarán automáticamente en un lapso de 1 a 3 días.",
          imagen_url: null
        });
      } catch (chatError) { console.error("No se pudo enviar el mensaje automático al chat:", chatError); }

      mostrarNotificacion("Pedido cancelado exitosamente.", "exito");
      recargarPedidos(); onClose(); 
    } catch (error) {
      mostrarNotificacion(error.message, "error");
    } finally { setCancelando(false); }
  };

  const handleEliminarDefinitivamente = async () => {
    setEliminando(true);
    try {
      const { error } = await supabase.from("pedidos").delete().eq("id", pedido.id);
      if (error) throw error;
      mostrarNotificacion("Pedido eliminado permanentemente.", "exito");
      recargarPedidos(); onClose(); 
    } catch (error) {
      mostrarNotificacion("Error al eliminar el pedido: " + error.message, "error");
    } finally { setEliminando(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content seguimiento-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "800px" }}>
        <button className="modal-close" onClick={onClose}>×</button>

        <div className="seguimiento-header">
          <h2 style={{ textDecoration: estaCancelado ? "line-through" : "none", color: estaCancelado ? "#ef4444" : "#111827" }}>Pedido #{pedido.id}</h2>
          <p>Cliente: <strong>{pedido.cliente}</strong> | Total: <strong>{pedido.total}</strong></p>
          <DesgloseCotizacion pedido={pedido} />
          {!esCotizacion && destino?.direccionEnvio && <p>{destino.direccionEnvio}</p>}
          {!esCotizacion && <EnlaceDestino url={destino?.ubicacionEnvio} />}
        </div>

        {estaCancelado && (
          <div style={{ background: "#fef2f2", padding: "1rem", borderRadius: "12px", border: "1px solid #fecaca", marginBottom: "1.5rem", textAlign: "center", color: "#991b1b" }}>
            <h3 style={{ margin: 0 }}>Este pedido ha sido cancelado</h3>
            <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.85rem" }}>⏳ Este registro se eliminará automáticamente en un lapso de 1 a 3 días.</p>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 275px), 1fr))", gap: "1.5rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {config && <button onClick={() => setMostrarDiseno(true)} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", background: "#f5f3ff", border: "1px solid #4f46e5", color: "#4f46e5", padding: "1rem", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s" }}><IconoOjo />{config.propuestaDisenoPath ? "Ver diseño vigente" : "Ver diseño del cliente"}</button>}
            <div className="timeline-container" style={{ padding: "1rem 0", opacity: estaCancelado ? 0.4 : 1 }}>
              <div className="timeline-track">
                <div className="timeline-progress" style={{ width: `${(pasoActualIndex / (PASOS.length - 1)) * 100}%` }}></div>
                {PASOS.map((paso, index) => {
                  const completado = index <= pasoActualIndex;
                  const activo = index === pasoActualIndex;
                  return (<div key={paso.id} className={`timeline-step ${completado ? 'completado' : ''} ${activo ? 'activo' : ''}`}><div className="step-icon" style={{ width: "30px", height: "30px", fontSize: "0.8rem" }}>{completado ? paso.icon : <div className="step-dot"></div>}</div><span className="step-label" style={{ fontSize: "0.65rem" }}>{paso.label}</span></div>);
                })}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", background: esCotizacion && !estaCancelado ? "#fffbeb" : "white", padding: "1rem", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
            {estaCancelado ? (
              <div style={{ textAlign: "center", color: "#6b7280" }}><p>No hay acciones disponibles para pedidos cancelados.</p></div>
            ) : esCotizacion ? (
              <form onSubmit={handleAsignarPrecio}>
                <fieldset className="pf-quote-fields" disabled={guardandoPrecio}>
                  <legend>{esCatalogo ? "Confirmar entrega del catálogo" : "Cotizar prenda y confirmar entrega"}</legend>
                  <div className="pf-destino-admin">
                    <strong>Destino de envío</strong>
                    {destino?.direccionEnvio && <p>{destino.direccionEnvio}</p>}
                    {destino?.codigoPostalEnvio && <p>C. P. {destino.codigoPostalEnvio}, México</p>}
                    <EnlaceDestino url={destino?.ubicacionEnvio} />
                    {!destino?.codigoPostalEnvio && !destino?.direccionEnvio && !enlaceValido(destino?.ubicacionEnvio) &&
                      <small>El pedido no incluye dirección ni enlace de ubicación.</small>}
                  </div>
                  <a className="pf-enlace-destino" href="#chat-entrega-admin">Abrir chat para acordar la entrega</a>
                  <label className="pf-field">Subtotal de prendas (MXN)
                    <input type="number" min="0.01" step="0.01" required readOnly={esCatalogo} value={precioCotizacion}
                      onChange={event => setPrecioCotizacion(event.target.value)} />
                  </label>
                  <label className="pf-field">Modalidad acordada
                    <select required value={modalidad} onChange={event => setModalidad(event.target.value)}>
                      <option value="" disabled>Selecciona una opción</option>
                      {Object.entries(modalidadesEntrega).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
                    </select>
                  </label>
                  {modalidad === "envio" && <label className="pf-field">Origen de la tarifa
                    <select value={fuenteEnvio} onChange={event => setFuenteEnvio(event.target.value)}>
                      <option value="manual">Tarifa de PrintFlow</option>
                      <option value="plataforma">Cotizada en plataforma de envíos</option>
                    </select>
                  </label>}
                  {modalidad && modalidad !== "recoleccion" && <label className="pf-field">Costo de {modalidad === "envio" ? "envío" : "entrega local"} (MXN)
                    <input type="number" min="0" step="0.01" required value={costoEnvio}
                      onChange={event => setCostoEnvio(event.target.value)} />
                  </label>}
                  {modalidad === "envio" && <label className="pf-field">Paquetería o servicio {fuenteEnvio === "manual" && "(opcional)"}
                    <input value={servicioEnvio} maxLength={100} required={fuenteEnvio === "plataforma"}
                      onChange={event => setServicioEnvio(event.target.value)} />
                  </label>}
                  {modalidad && precioCotizacion !== "" && costoEntrega !== "" &&
                    <p>Total a cobrar <strong>${(Number(precioCotizacion) + Number(costoEntrega)).toFixed(2)} MXN</strong></p>}
                  <button type="submit" className="pf-button pf-enviar-cotizacion">
                    {guardandoPrecio ? "Enviando…" : "Enviar cotización"}
                  </button>
                </fieldset>
              </form>
            ) : (
              <><h3 style={{ marginBottom: "0.5rem", fontSize: "1rem", color: "#374151" }}>Actualizar Estado</h3><div className="estado-buttons" style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>{PASOS.map((paso) => (<button key={paso.id} className={`btn-estado ${pedido.estado === paso.id ? 'current' : ''}`} onClick={() => onUpdateStatus(pedido.id, paso.id)} disabled={pedido.estado === paso.id} style={{ fontSize: "0.75rem", padding: "0.3rem 0.6rem" }}>{paso.label}</button>))}</div></>
            )}
          </div>
        </div>

        <div id="chat-entrega-admin">
          <ChatPedido key={pedido.id} pedidoId={pedido.id} bloqueado={estaCancelado}
            admitePropuestas={esCotizacion && Boolean(itemPersonalizado)} disenoVigente={config?.propuestaDisenoPath} />
        </div>

        <div style={{ marginTop: "1.5rem", borderTop: "1px solid #e5e7eb", paddingTop: "1rem", display: "flex", justifyContent: "flex-end", gap: "1rem" }}>
          {!estaCancelado && pedido.estado !== "Entregado" && (
            <button onClick={() => setConfirmarCancelacion(true)} disabled={cancelando} style={{ background: "transparent", color: "#ef4444", border: "1px solid #ef4444", padding: "0.5rem 1rem", borderRadius: "8px", fontSize: "0.85rem", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s" }} onMouseEnter={(e) => { e.currentTarget.style.background = "#fef2f2"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>{cancelando ? "Cancelando..." : "Cancelar este Pedido"}</button>
          )}
          {estaCancelado && (
            <button onClick={handleEliminarDefinitivamente} disabled={eliminando} style={{ background: "#991b1b", color: "white", border: "none", padding: "0.6rem 1.2rem", borderRadius: "8px", fontSize: "0.85rem", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: "0.5rem" }} onMouseEnter={(e) => { e.currentTarget.style.background = "#7f1d1d"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "#991b1b"; }}>{eliminando ? "Eliminando..." : "🗑️ Eliminar Definitivamente"}</button>
          )}
        </div>

        {/* MINI-MODAL DE CONFIRMACIÓN DE CANCELACIÓN */}
        {confirmarCancelacion && (
          <div style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.5)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ background: "white", padding: "2rem", borderRadius: "16px", maxWidth: "400px", textAlign: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>⚠️</div>
              <h3 style={{ color: "#111827", marginBottom: "0.5rem" }}>¿Cancelar este pedido?</h3>
              <p style={{ color: "#6b7280", fontSize: "0.9rem", marginBottom: "1.5rem" }}>Esta acción no se puede deshacer. El cliente será notificado.</p>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button onClick={() => setConfirmarCancelacion(false)} style={{ flex: 1, padding: "0.8rem", background: "#f3f4f6", color: "#4b5563", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Cancelar</button>
                <button onClick={handleCancelarPedido} style={{ flex: 1, padding: "0.8rem", background: "#ef4444", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Sí, cancelar</button>
              </div>
            </div>
          </div>
        )}

        {mostrarDiseno && config && <VisorDiseno config={config} onClose={() => setMostrarDiseno(false)} />}
      </div>
    </div>
  );
}

export default PedidoDetalleAdmin;
