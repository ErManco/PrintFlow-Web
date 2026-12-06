import { useState, useEffect } from "react";
import { usePedidos } from "../context/PedidosContext";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import VisorDiseno, { IconoOjo } from "../components/VisorDiseno";
import ChatPedido from "../components/ChatPedido";
import { supabase } from "../lib/supabase";
import { useNavigate, useSearchParams } from "react-router-dom";

function MisPedidos() {
  const { pedidos, cargandoPedidos, recargarPedidos } = usePedidos();
  const { user } = useAuth();
  const { vaciarCarrito } = useCarrito(); 
  const { mostrarNotificacion } = useNotificaciones();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams(); 
  
  const [modalAbierto, setModalAbierto] = useState(null);
  const [mostrarDiseno, setMostrarDiseno] = useState(null);
  const [procesandoPago, setProcesandoPago] = useState(false);

  // EFECTO PARA DETECTAR SI VIENE DE UN PAGO EXITOSO
  useEffect(() => {
    const pagoStatus = searchParams.get("pago");
    const pedidoId = searchParams.get("pedido_id");
    
    if (pagoStatus === "exitoso" && pedidoId) {
      // 1. Primero verificamos que el pedido existe
      supabase.from("pedidos").select("*, items:pedido_items(*)").eq("id", pedidoId).single().then(async ({ data: pedidoReal, error: errSelect }) => {
        
        if (errSelect || !pedidoReal) {
          mostrarNotificacion("Error al buscar el pedido: " + (errSelect?.message || "No encontrado"), "error");
          return;
        }

        // 2. Intentamos actualizar el pedido y capturamos cualquier error
        const { error: errUpdate } = await supabase
          .from("pedidos")
          .update({ estado: "Pendiente", pago_estado: "pagado" })
          .eq("id", pedidoId);

        if (errUpdate) {
          mostrarNotificacion("Error al actualizar el pedido: " + errUpdate.message, "error");
          console.error("Error de RLS o update:", errUpdate);
          return;
        }
        
        // 3. Si todo salió bien, descontamos el stock
        for (const item of pedidoReal.items) {
          if (item.producto_id) {
            const { data: prod } = await supabase.from("productos").select("stock").eq("id", item.producto_id).single();
            if (prod && prod.stock) {
              const nuevoStock = { ...prod.stock };
              nuevoStock[item.talla] = Math.max(0, (nuevoStock[item.talla] || 0) - item.cantidad);
              await supabase.from("productos").update({ stock: nuevoStock }).eq("id", item.producto_id);
            }
          }
        }
        
        vaciarCarrito();
        mostrarNotificacion("¡Pago exitoso! Tu pedido está en preparación.", "exito");
        recargarPedidos();
        navigate("/mis-pedidos", { replace: true });
      });
    } else if (pagoStatus === "cancelado") {
      mostrarNotificacion("El pago fue cancelado. Tus productos siguen en el carrito.", "advertencia");
      navigate("/mis-pedidos", { replace: true });
    }
  }, [searchParams, navigate, recargarPedidos, vaciarCarrito, mostrarNotificacion]);

  // FILTRO DE PEDIDOS: Mostramos todo excepto los que están esperando pago sin ser cotización
  const misPedidos = pedidos.filter(p => {
    if (p.cliente_id !== user?.id) return false;
    if (p.estado === "esperando_pago" && p.pago_estado !== "revision_cotizacion") return false;
    return true;
  });

  // FUNCIÓN PARA ABRIR EL MODAL Y REFRESCAR LOS DATOS
  const handleAbrirModal = (pedido) => {
    setModalAbierto(pedido);
    recargarPedidos(); // Refrescamos por si el admin acaba de cotizar
  };

  const handlePagarCotizacion = async (idPedido, metodo = "stripe") => {
    // Buscamos el pedido en el estado más reciente
    const pedidoActual = pedidos.find(p => p.id === idPedido);
    
    if (!pedidoActual || Number(pedidoActual.total) <= 0) {
      mostrarNotificacion("El pedido aún no tiene un precio asignado. Actualiza la página e intenta de nuevo.", "advertencia");
      return;
    }

    setProcesandoPago(true);
    try {
      const functionName = metodo === "paypal" ? "quick-responder" : metodo === "mercadopago" ? "MercadoPago" : "smooth-function";
      const { data, error } = await supabase.functions.invoke(functionName, { body: { pedido_id: idPedido } });
      
      if (error) {
        const errorBody = await error.context?.json().catch(() => null);
        throw new Error(errorBody?.mensaje || errorBody?.error || "Error interno del servidor de pagos.");
      }
      if (data.url) window.location.href = data.url;
    } catch (error) {
      mostrarNotificacion("Error: " + error.message, "error");
    } finally {
      setProcesandoPago(false);
    }
  };

  const handleRechazarCotizacion = async (idPedido) => {
    if (!window.confirm("¿Seguro que deseas cancelar este pedido? Esta acción no se puede deshacer.")) return;
    await supabase.from("pedidos").update({ estado: "Cancelado", pago_estado: "cancelado" }).eq("id", idPedido);
    await supabase.from("chat_mensajes").insert({ pedido_id: idPedido, emisor_id: user.id, mensaje: "⚠️ El cliente ha rechazado la cotización y cancelado el pedido. Este chat y el pedido se eliminarán automáticamente en un lapso de 1 a 3 días.", imagen_url: null });
    mostrarNotificacion("Cotización rechazada y pedido cancelado.", "info");
    recargarPedidos();
    setModalAbierto(null);
  };

  return (
    <main>
      <div className="catalog-header">
        <span className="badge-collection">MI CUENTA</span>
        <h1>Mis pedidos</h1>
        <p>Consulta el estado de tus compras y negociaciones.</p>
      </div>

      {cargandoPedidos ? (
        <p>Cargando...</p>
      ) : misPedidos.length > 0 ? (
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr><th>ID</th><th>Fecha</th><th>Total</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {misPedidos.map((pedido) => {
                const esRevision = pedido.pago_estado === "revision_cotizacion";
                const esCotizacionEnviada = pedido.pago_estado === "cotizacion_enviada";
                const estaCancelado = pedido.estado === "Cancelado";
                const estaPagado = pedido.pago_estado === "pagado";
                const config = pedido.items?.find(i => i.es_personalizado)?.configuracion;

                return (
                  <tr key={pedido.id} style={{ background: esCotizacionEnviada ? "#f0fdf4" : estaCancelado ? "#fef2f2" : "transparent", opacity: estaCancelado ? 0.6 : 1 }}>
                    <td><strong>PED-{pedido.id.toString().padStart(3, '0')}</strong></td>
                    <td>{pedido.fecha}</td>
                    <td className="total-col">{esRevision ? "En revisión" : pedido.total}</td>
                    <td>
                      <span className={`status-badge status-${pedido.estado.toLowerCase().replace(" ", "-")}`}>{pedido.estado}</span>
                      {estaPagado && <span style={{display: "block", fontSize: "0.7rem", color: "#10b981", marginTop: "4px", fontWeight: "bold"}}>Pagado</span>}
                    </td>
                    <td style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                      {config && (<button onClick={() => setMostrarDiseno(config)} title="Ver diseño" style={{ background: "#f3f4f6", border: "1px solid #d1d5db", borderRadius: "6px", width: "36px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#4b5563" }}><IconoOjo /></button>)}
                      
                      {/* AQUÍ USAMOS handleAbrirModal PARA RECARGAR LOS DATOS AL ENTRAR AL CHAT */}
                      <button onClick={() => handleAbrirModal(pedido)} className="btn-ver-detalle" style={{ background: esRevision ? "#f59e0b" : esCotizacionEnviada ? "#10b981" : estaCancelado ? "#f3f4f6" : "" , color: (esRevision || esCotizacionEnviada) ? "white" : estaCancelado ? "#9ca3af" : "" }}>{esRevision ? "Ver estado" : esCotizacionEnviada ? "Revisar Propuesta" : estaCancelado ? "Ver (Cancelado)" : "Ver / Chatear"}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state"><h3 className="empty-title">Aún no tienes pedidos</h3></div>
      )}

      {mostrarDiseno && <VisorDiseno config={mostrarDiseno} onClose={() => setMostrarDiseno(null)} />}

      {modalAbierto && (
        <div className="modal-overlay" onClick={() => setModalAbierto(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: "600px" }}>
            <button className="modal-close" onClick={() => setModalAbierto(null)}>×</button>
            <h2 style={{ textAlign: "center", marginBottom: "1rem" }}>Pedido #{modalAbierto.id}</h2>
            
            {modalAbierto.pago_estado === "cotizacion_enviada" && modalAbierto.estado !== "Cancelado" && (
              <div style={{ background: "#f0fdf4", padding: "1.5rem", borderRadius: "12px", marginBottom: "1.5rem", border: "1px solid #10b981", textAlign: "center" }}>
                <h3 style={{ color: "#065f46", marginBottom: "0.5rem" }}>¡Tienes una propuesta!</h3>
                <p style={{ color: "#047857", marginBottom: "1rem" }}>El diseñador ha cotizado tu playera en <strong>{modalAbierto.total}</strong>.</p>
                <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
                  <button onClick={() => handlePagarCotizacion(modalAbierto.id, "stripe")} disabled={procesandoPago} style={{ padding: "0.6rem 1rem", background: "#635bff", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>💳 Stripe</button>
                  <button onClick={() => handlePagarCotizacion(modalAbierto.id, "paypal")} disabled={procesandoPago} style={{ padding: "0.6rem 1rem", background: "#0070ba", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>🅿️ PayPal</button>
                  <button onClick={() => handlePagarCotizacion(modalAbierto.id, "mercadopago")} disabled={procesandoPago} style={{ padding: "0.6rem 1rem", background: "#009ee3", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>💙 Mercado Pago</button>
                </div>
                <button onClick={() => handleRechazarCotizacion(modalAbierto.id)} style={{ marginTop: "1rem", color: "#ef4444", background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem", textDecoration: "underline" }}>Rechazar propuesta</button>
              </div>
            )}

            {modalAbierto.pago_estado === "revision_cotizacion" && (
              <div style={{ background: "#fffbeb", padding: "1rem", borderRadius: "12px", border: "1px solid #f59e0b", marginBottom: "1.5rem", textAlign: "center", color: "#92400e" }}>
                <p style={{ margin: 0, fontWeight: "bold" }}>Tu diseño está en revisión.</p>
                <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.85rem" }}>Usa el chat de abajo para comunicarte con el diseñador mientras preparamos tu cotización.</p>
              </div>
            )}

            {modalAbierto.estado === "Cancelado" && (
              <div style={{ background: "#fef2f2", padding: "1rem", borderRadius: "12px", border: "1px solid #fecaca", marginBottom: "1.5rem", textAlign: "center", color: "#991b1b" }}>
                <p style={{ margin: 0, fontWeight: "bold" }}>Este pedido fue cancelado.</p>
                <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.85rem" }}>Si tienes dudas, por favor <a href="/contacto" style={{ color: "#991b1b", fontWeight: "bold" }}>contáctanos aquí</a>.<br/><br/><em>⏳ Este registro se eliminará automáticamente en un lapso de 1 a 3 días.</em></p>
              </div>
            )}
            
            {/* EL CHAT SIEMPRE SE MUESTRA */}
            <ChatPedido pedidoId={modalAbierto.id} bloqueado={modalAbierto.estado === "Cancelado"} />
          </div>
        </div>
      )}
    </main>
  );
}

export default MisPedidos;