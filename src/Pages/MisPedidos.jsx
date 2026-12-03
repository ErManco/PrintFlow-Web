import { useState } from "react";
import { usePedidos } from "../context/PedidosContext";
import { useAuth } from "../context/AuthContext";
import VisorDiseno, { IconoOjo } from "../components/VisorDiseno";
import ChatPedido from "../components/ChatPedido";
import { supabase } from "../lib/supabase";

function MisPedidos() {
  const { pedidos, cargandoPedidos, recargarPedidos } = usePedidos();
  const { user } = useAuth();
  
  const [modalAbierto, setModalAbierto] = useState(null);
  const [mostrarDiseno, setMostrarDiseno] = useState(null);

  const misPedidos = pedidos.filter(p => p.cliente_id === user?.id);

  const handleAceptarCotizacion = async (idPedido) => {
    await supabase.from("pedidos").update({ pago_estado: "pendiente" }).eq("id", idPedido);
    alert("¡Cotización aceptada! Ya puedes proceder al pago.");
    recargarPedidos();
    setModalAbierto(null);
  };

  const handleRechazarCotizacion = async (idPedido) => {
    if (!window.confirm("¿Seguro que deseas cancelar este pedido? Esta acción no se puede deshacer y el registro se eliminará en unos días.")) return;
    await supabase.from("pedidos").update({ estado: "Cancelado", pago_estado: "cancelado" }).eq("id", idPedido);
    
    await supabase.from("chat_mensajes").insert({
      pedido_id: idPedido,
      emisor_id: user.id,
      mensaje: "⚠️ El cliente ha rechazado la cotización y cancelado el pedido. Este chat y el pedido se eliminarán automáticamente en un lapso de 1 a 3 días.",
      imagen_url: null
    });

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
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {misPedidos.map((pedido) => {
                const esRevision = pedido.pago_estado === "revision_cotizacion";
                const esCotizacionEnviada = pedido.pago_estado === "cotizacion_enviada";
                const estaCancelado = pedido.estado === "Cancelado";
                const config = pedido.items?.find(i => i.es_personalizado)?.configuracion;

                return (
                  <tr key={pedido.id} style={{ background: esCotizacionEnviada ? "#f0fdf4" : estaCancelado ? "#fef2f2" : "transparent", opacity: estaCancelado ? 0.6 : 1 }}>
                    <td><strong>PED-{pedido.id.toString().padStart(3, '0')}</strong></td>
                    <td>{pedido.fecha}</td>
                    <td className="total-col">{esRevision ? "En revisión" : pedido.total}</td>
                    <td>
                      <span className={`status-badge status-${pedido.estado.toLowerCase().replace(" ", "-")}`}>{pedido.estado}</span>
                    </td>
                    <td style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                      
                      {config && (
                        <button 
                          onClick={() => setMostrarDiseno(config)}
                          title="Ver mi diseño"
                          style={{ background: "#f3f4f6", border: "1px solid #d1d5db", borderRadius: "6px", width: "36px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#4b5563" }}
                        >
                          <IconoOjo />
                        </button>
                      )}

                      <button 
                        onClick={() => setModalAbierto(pedido)}
                        className="btn-ver-detalle"
                        style={{ background: esRevision ? "#f59e0b" : esCotizacionEnviada ? "#10b981" : estaCancelado ? "#f3f4f6" : "" , color: (esRevision || esCotizacionEnviada) ? "white" : estaCancelado ? "#9ca3af" : "" }}
                      >
                        {esCotizacionEnviada ? "Revisar Propuesta" : estaCancelado ? "Ver (Cancelado)" : "Ver / Chatear"}
                      </button>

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
                <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
                  <button onClick={() => handleAceptarCotizacion(modalAbierto.id)} style={{ padding: "0.6rem 1.5rem", background: "#10b981", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Aceptar y Pagar</button>
                  <button onClick={() => handleRechazarCotizacion(modalAbierto.id)} style={{ padding: "0.6rem 1.5rem", background: "#ef4444", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Rechazar</button>
                </div>
              </div>
            )}

            {modalAbierto.estado === "Cancelado" && (
              <div style={{ background: "#fef2f2", padding: "1rem", borderRadius: "12px", border: "1px solid #fecaca", marginBottom: "1.5rem", textAlign: "center", color: "#991b1b" }}>
                <p style={{ margin: 0, fontWeight: "bold" }}>Este pedido fue cancelado.</p>
                <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.85rem" }}>
                  Si tienes dudas, por favor <a href="/contacto" style={{ color: "#991b1b", fontWeight: "bold" }}>contáctanos aquí</a>.
                  <br/><br/>
                  <em>⏳ Este registro se eliminará automáticamente en un lapso de 1 a 3 días.</em>
                </p>
              </div>
            )}
            
            <ChatPedido 
              pedidoId={modalAbierto.id} 
              bloqueado={modalAbierto.estado === "Cancelado"} 
            />
          </div>
        </div>
      )}
    </main>
  );
}

export default MisPedidos;