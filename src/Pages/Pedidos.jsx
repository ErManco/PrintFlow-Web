import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePedidos } from "../context/PedidosContext";
import PedidoDetalleAdmin from "../components/PedidoDetalleAdmin";

function Pedidos() {
  const { pedidos, cargandoPedidos, actualizarEstadoPedido } = usePedidos();
  const [parametros, setParametros] = useSearchParams();
  const pedidoId = parametros.get("pedido");
  const pedidoSeleccionado = pedidos.find(pedido => String(pedido.id) === pedidoId);
  const [filtro, setFiltro] = useState("todos");
  const filtros = [
    ["todos", "Todos", pedidos],
    ["revision", "Por cotizar", pedidos.filter(pedido => pedido.pago_estado === "revision_cotizacion")],
    ["enviadas", "Cotización enviada", pedidos.filter(pedido => pedido.pago_estado === "cotizacion_enviada")],
  ];
  const visibles = filtros.find(([id]) => id === filtro)[2];

  const handleUpdateStatus = (idPedido, nuevoEstado) => {
    actualizarEstadoPedido(idPedido, nuevoEstado);
  };

  return (
    <main>
      <div className="catalog-header">
        <h1>Gestión de pedidos</h1>
        <p>Revisa los pedidos y cotiza los diseños personalizados y los envíos del catálogo.</p>
      </div>
      {pedidoId && !cargandoPedidos && !pedidoSeleccionado && <p role="status">La solicitud enlazada ya no está disponible.</p>}

      {!cargandoPedidos && pedidos.length > 0 && (
        <div className="pf-order-filters" role="group" aria-label="Filtrar pedidos">
          {filtros.map(([id, etiqueta, resultados]) => (
            <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
              {etiqueta} <strong>{resultados.length}</strong>
            </button>
          ))}
        </div>
      )}

      {cargandoPedidos ? (
        <p role="status">Cargando pedidos…</p>
      ) : visibles.length > 0 ? (
        <div className="table-container" role="region" aria-label="Resultados de pedidos" tabIndex={0}>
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
              {visibles.map((pedido) => {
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
                      {esCotizacionEnviada && <div><small>Esperando respuesta del cliente</small></div>}
                    </td>
                    <td>
                      <button 
                        className="btn-ver-detalle" 
                        onClick={() => setParametros({ pedido: pedido.id }, { replace: true })}
                        style={{ 
                          background: esRevision ? "#f59e0b" : "", 
                          color: esRevision ? "white" : ""
                        }}
                      >
                        {esRevision 
                          ? "Asignar Precio" 
                          : esCotizacionEnviada 
                            ? "Ver / Chatear"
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
          <h2 className="empty-title">{filtro === "todos" ? "No hay pedidos registrados" : "No hay pedidos con este filtro"}</h2>
        </div>
      )}

      {pedidoSeleccionado && (
        <PedidoDetalleAdmin key={pedidoSeleccionado.id}
          pedido={pedidoSeleccionado} 
          onClose={() => {
            setParametros({}, { replace: true });
          }}
          onUpdateStatus={handleUpdateStatus}
        />
      )}
    </main>
  );
}

export default Pedidos;
