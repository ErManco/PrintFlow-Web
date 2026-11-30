import { useState } from "react";
import { usePedidos } from "../context/PedidosContext";
import { useAuth } from "../context/AuthContext";
import PedidoDetalleCliente from "../components/PedidoDetalleCliente";
import { supabase } from "../lib/supabase";
import { useNavigate } from "react-router-dom";

function MisPedidos() {
  const { pedidos, cargandoPedidos, recargarPedidos } = usePedidos();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);

  const misPedidos = pedidos.filter(
    (pedido) => pedido.cliente_id === user?.id
  );

  const handleAceptarCotizacion = async (idPedido) => {
    try {
      // Al aceptar, pasamos el estado a "pendiente" de pago.
      // Aquí podrías redirigir a la pasarela de pagos reales en el futuro.
      await supabase.from("pedidos").update({ pago_estado: "pendiente" }).eq("id", idPedido);
      alert("¡Cotización aceptada! Procede al pago.");
      recargarPedidos();
    } catch (e) {
      alert("Error al aceptar la cotización.");
    }
  };

  const handleRechazarCotizacion = async (idPedido) => {
    if (!window.confirm("¿Estás seguro de que deseas rechazar y cancelar este pedido?")) return;
    try {
      await supabase.from("pedidos").update({ estado: "Cancelado", pago_estado: "cancelado" }).eq("id", idPedido);
      alert("Pedido cancelado.");
      recargarPedidos();
    } catch (e) {
      alert("Error al cancelar el pedido.");
    }
  };

  return (
    <main>
      <div className="catalog-header">
        <span className="badge-collection">MI CUENTA</span>
        <h1>Mis pedidos</h1>
        <p>Consulta el estado de tus compras recientes, {user?.name || "Cliente"}.</p>
      </div>

      {cargandoPedidos ? (
        <p>Cargando tus pedidos...</p>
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

                return (
                  <tr key={pedido.id} style={{ background: esCotizacionEnviada ? "#f0fdf4" : estaCancelado ? "#fef2f2" : "transparent" }}>
                    <td><strong>PED-{pedido.id.toString().padStart(3, '0')}</strong></td>
                    <td>{pedido.fecha}</td>
                    <td className="total-col">
                      {esRevision ? <span style={{ color: "#d97706" }}>En revisión</span> : pedido.total}
                    </td>
                    <td>
                      <span className={`status-badge status-${pedido.estado.toLowerCase().replace(" ", "-")}`}>
                        {pedido.estado}
                      </span>
                    </td>
                    <td>
                      {esRevision ? (
                        <span style={{ fontSize: "0.85rem", color: "#6b7280" }}>Esperando revisión del diseñador...</span>
                      ) : esCotizacionEnviada ? (
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <button onClick={() => handleAceptarCotizacion(pedido.id)} style={{ padding: "0.4rem 0.8rem", background: "#10b981", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" }}>Aceptar y Pagar</button>
                          <button onClick={() => handleRechazarCotizacion(pedido.id)} style={{ padding: "0.4rem 0.8rem", background: "#ef4444", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" }}>Rechazar</button>
                        </div>
                      ) : (
                        <button 
                          className="btn-ver-detalle" 
                          onClick={() => setPedidoSeleccionado(pedido)}
                          disabled={estaCancelado}
                        >
                          Ver seguimiento
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <h3 className="empty-title">Aún no tienes pedidos</h3>
        </div>
      )}

      {pedidoSeleccionado && (
        <PedidoDetalleCliente 
          pedido={pedidoSeleccionado} 
          onClose={() => setPedidoSeleccionado(null)}
        />
      )}
    </main>
  );
}

export default MisPedidos;