import { useState } from "react";
import { usePedidos } from "../context/PedidosContext";
import PedidoDetalleAdmin from "../components/PedidoDetalleAdmin";

function Pedidos() {
  const { pedidos, cargandoPedidos, actualizarEstadoPedido } = usePedidos();
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);

  const handleUpdateStatus = (idPedido, nuevoEstado) => {
    actualizarEstadoPedido(idPedido, nuevoEstado);
    setPedidoSeleccionado((prev) => ({ ...prev, estado: nuevoEstado }));
  };

  return (
    <main>
      <div className="catalog-header">
        <span className="badge-collection">ADMINISTRACIÓN</span>
        <h1>Gestión de Pedidos</h1>
        <p>Revisa los pedidos y asigna precios a los diseños personalizados.</p>
      </div>

      {cargandoPedidos ? (
        <p>Cargando pedidos...</p>
      ) : pedidos.length > 0 ? (
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => {
                // Evaluamos los diferentes estados del flujo de cotización
                const esRevision = pedido.pago_estado === "revision_cotizacion";
                const esCotizacionEnviada = pedido.pago_estado === "cotizacion_enviada";
                const estaCancelado = pedido.estado === "Cancelado";

                // Determinamos el color de fondo de la fila
                let bgFila = "transparent";
                if (esRevision) bgFila = "#fffbeb"; // Amarillo claro para por cotizar
                else if (estaCancelado) bgFila = "#fef2f2"; // Rojo claro para cancelados

                return (
                  <tr key={pedido.id} style={{ background: bgFila, opacity: estaCancelado ? 0.6 : 1 }}>
                    <td><strong>PED-{pedido.id.toString().padStart(3, '0')}</strong></td>
                    <td>{pedido.fecha}</td>
                    <td>{pedido.cliente}</td>
                    <td className="total-col">
                      {esRevision ? (
                        <span style={{ color: "#d97706", fontWeight: "bold" }}>Por cotizar</span>
                      ) : (
                        pedido.total
                      )}
                    </td>
                    <td>
                      <span className={`status-badge status-${pedido.estado.toLowerCase().replace(" ", "-")}`}>
                        {pedido.estado}
                      </span>
                    </td>
                    <td>
                      <button 
                        className="btn-ver-detalle" 
                        onClick={() => setPedidoSeleccionado(pedido)}
                        style={{ 
                          background: esRevision ? "#f59e0b" : "", 
                          color: esRevision ? "white" : "",
                          cursor: esCotizacionEnviada ? "default" : "pointer"
                        }}
                        disabled={esCotizacionEnviada}
                      >
                        {esRevision 
                          ? "Asignar Precio" 
                          : esCotizacionEnviada 
                            ? "Esperando Cliente" 
                            : estaCancelado 
                              ? "Ver (Cancelado)" 
                              : "Ver seguimiento"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <h3 className="empty-title">No hay pedidos registrados</h3>
        </div>
      )}

      {pedidoSeleccionado && (
        <PedidoDetalleAdmin 
          pedido={pedidoSeleccionado} 
          onClose={() => {
            setPedidoSeleccionado(null);
          }}
          onUpdateStatus={handleUpdateStatus}
        />
      )}
    </main>
  );
}

export default Pedidos;