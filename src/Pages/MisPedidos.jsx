import { useState, useEffect } from "react";
import { usePedidos } from "../context/PedidosContext";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import VisorDiseno, { IconoOjo } from "../components/VisorDiseno";
import ChatPedido from "../components/ChatPedido";
import MapaCliente from "../components/MapaCliente";
import DesgloseCotizacion from "../components/DesgloseCotizacion";
import { EnlaceDestino, modalidadesEntrega } from "../components/DestinoEnvio";
import ResumenCompra from "../components/ResumenCompra";
import TelasPedido from "../components/TelasPedido";
import { supabase } from "../lib/supabase";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

function MisPedidos() {
  const { pedidos, cargandoPedidos, recargarPedidos } = usePedidos();
  const { user } = useAuth();
  const { vaciarCarrito } = useCarrito(); 
  const { mostrarNotificacion } = useNotificaciones();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams(); 
  
  const { state } = useLocation();
  const [pedidoAbiertoId, setPedidoAbiertoId] = useState(state?.pedidoId ?? null);
  const [mostrarDiseno, setMostrarDiseno] = useState(null);
  const [procesandoPago, setProcesandoPago] = useState(false);
  const modalAbierto = pedidos.find(p => p.id === pedidoAbiertoId && p.cliente_id === user?.id);
  const articuloCotizado = modalAbierto?.items?.find(i => i.es_personalizado);
  const destino = modalAbierto?.destino_envio ?? articuloCotizado?.configuracion;
  const modalidad = modalAbierto?.modalidad_entrega ?? articuloCotizado?.configuracion?.modalidadEntrega;
  const admitePropuestas = Boolean(articuloCotizado) &&
    ["revision_cotizacion", "cotizacion_enviada"].includes(modalAbierto?.pago_estado);

  // EFECTO PARA DETECTAR SI VIENE DE UN PAGO EXITOSO
  useEffect(() => {
    const pagoStatus = searchParams.get("pago");
    const pedidoId = searchParams.get("pedido_id");
    
    if (pagoStatus === "exitoso" && pedidoId) {
      const procesarPagoExitoso = async () => {
        try {
          // 1. Traemos el pedido con todos sus items (usando .maybeSingle() para no fallar si no existe)
          const { data: pedidoReal, error: errSelect } = await supabase
            .from("pedidos")
            .select("*, items:pedido_items(*)")
            .eq("id", pedidoId)
            .single();

          if (errSelect || !pedidoReal) {
            mostrarNotificacion("No se encontró el pedido para actualizar el stock.", "error");
            return;
          }

          // 2. Actualizamos el estado del pedido
          await supabase.from("pedidos").update({ estado: "Pendiente", pago_estado: "pagado" }).eq("id", pedidoId);

          // 3. DESCONTAMOS EL STOCK
          if (pedidoReal.items && pedidoReal.items.length > 0) {
            for (const item of pedidoReal.items) {
              // Solo descontamos si tiene un producto_id (evitamos los personalizados)
              if (item.producto_id) {
                // Buscamos el stock actual de ese producto
                const { data: prod } = await supabase
                  .from("productos")
                  .select("stock")
                  .eq("id", item.producto_id)
                  .single();

                if (prod && prod.stock) {
                  const nuevoStock = { ...prod.stock };
                  // Restamos la cantidad comprada a la talla correspondiente
                  nuevoStock[item.talla] = Math.max(0, (nuevoStock[item.talla] || 0) - item.cantidad);
                  
                  // Guardamos el nuevo stock en la base de datos
                  await supabase
                    .from("productos")
                    .update({ stock: nuevoStock })
                    .eq("id", item.producto_id);
                }
              }
            }
          }

          // 4. Terminamos el proceso
          if (pedidoReal.pago_metodo !== "cotizacion" || !pedidoReal.destino_envio) vaciarCarrito();
          mostrarNotificacion("¡Pago exitoso! Tu pedido está en preparación.", "exito");
          setPedidoAbiertoId(pedidoReal.id);
          recargarPedidos();
          navigate("/mis-pedidos", { replace: true });

        } catch (error) {
          console.error("Error al procesar el pago:", error);
          mostrarNotificacion("Hubo un error al actualizar el pedido, pero tu pago fue recibido.", "advertencia");
        }
      };

      procesarPagoExitoso();
    } else if (pagoStatus === "cancelado") {
      mostrarNotificacion("El pago fue cancelado. Tus productos siguen en el carrito.", "advertencia");
      navigate("/mis-pedidos", { replace: true });
    }
  }, [searchParams, navigate, recargarPedidos, vaciarCarrito, mostrarNotificacion]);

  // FILTRO DE PEDIDOS
  const misPedidos = pedidos.filter(p => {
    if (p.cliente_id !== user?.id) return false;
    if (p.estado === "esperando_pago" && p.pago_estado !== "revision_cotizacion") return false;
    return true;
  });

  const handleAbrirModal = (pedido) => {
    setPedidoAbiertoId(pedido.id);
    recargarPedidos(); 
  };

  const handlePagarCotizacion = async (idPedido, metodo = "stripe") => {
    const pedidoActual = pedidos.find(p => p.id === idPedido);
    const total = Number(pedidoActual?.total.replace(/^\$/, ""));
    if (!Number.isFinite(total) || total <= 0) {
      mostrarNotificacion("El pedido aún no tiene un precio asignado.", "advertencia");
      return;
    }

    setProcesandoPago(true);
    try {
      const functionName = metodo === "paypal" ? "quick-responder" : metodo === "mercadopago" ? "MercadoPago" : "smooth-function";
      const { data, error } = await supabase.functions.invoke(functionName, { body: { pedido_id: idPedido } });
      
      if (error) throw new Error("Error en la pasarela.");
      if (data.url) window.location.href = data.url;
    } catch (error) {
      mostrarNotificacion("Error: " + error.message, "error");
    } finally {
      setProcesandoPago(false);
    }
  };

  const handleRechazarCotizacion = async (idPedido) => {
    if (!window.confirm("¿Seguro que deseas cancelar este pedido?")) return;
    await supabase.from("pedidos").update({ estado: "Cancelado", pago_estado: "cancelado" }).eq("id", idPedido);
    await supabase.from("chat_mensajes").insert({ pedido_id: idPedido, emisor_id: user.id, mensaje: "⚠️ El cliente ha rechazado la cotización.", imagen_url: null });
    mostrarNotificacion("Pedido cancelado.", "info");
    recargarPedidos();
    setPedidoAbiertoId(null);
  };

  return (
    <main className="pf-page">
      <div className="catalog-header">
        <span className="badge-collection">MI CUENTA</span>
        <h1>Mis pedidos</h1>
        <p>Consulta el estado de tus compras y negociaciones.</p>
      </div>
      <MapaCliente titulo="¿Qué puedes hacer con un pedido?" puntos={[
        { nombre: "Revisa el estado", detalle: "Abre el pedido para ver sus detalles y acceder a la vista de tu diseño.", ruta: misPedidos.length ? "#lista-pedidos" : "/catalogo", accion: misPedidos.length ? "Ver mis pedidos" : "Explorar el catálogo" },
        { nombre: "Responde una cotización", detalle: "Si el equipo ya te envió un precio, abre el pedido para revisarlo y decidir si quieres continuar." },
        { nombre: "Pide ayuda", detalle: "Incluye el número de pedido en tu mensaje.", ruta: "/contacto", accion: "Contactar a PrintFlow" },
      ]} />

      {cargandoPedidos ? (
        <p>Cargando...</p>
      ) : misPedidos.length > 0 ? (
        <div className="table-container pf-client-table" id="lista-pedidos" role="region" aria-label="Lista de pedidos" tabIndex={0}>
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
        <div className="modal-overlay" onClick={() => setPedidoAbiertoId(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: "600px" }}>
            <button className="modal-close" onClick={() => setPedidoAbiertoId(null)}>×</button>
            <h2 style={{ textAlign: "center", marginBottom: "1rem" }}>Pedido #{modalAbierto.id}</h2>
            {(modalAbierto.estado === "Cancelado" || !["cotizacion_enviada", "pagado"].includes(modalAbierto.pago_estado)) &&
              <TelasPedido items={modalAbierto.items} />}
            {modalidad && <p>Entrega elegida · {modalidadesEntrega[modalidad]}</p>}
            {!(["cotizacion_enviada", "pagado"].includes(modalAbierto.pago_estado)) && <DesgloseCotizacion pedido={modalAbierto} />}
            {destino?.codigoPostalEnvio && ["cotizacion_enviada", "pagado"].includes(modalAbierto.pago_estado) &&
              <p>Destino · C. P. {destino.codigoPostalEnvio}, México</p>}
            <EnlaceDestino url={destino?.ubicacionEnvio} />
            {destino?.direccionEnvio && <p>{destino.direccionEnvio}</p>}
            
            {modalAbierto.pago_estado === "cotizacion_enviada" && modalAbierto.estado !== "Cancelado" && (
              <div style={{ background: "#f0fdf4", padding: "1.5rem", borderRadius: "12px", marginBottom: "1.5rem", border: "1px solid #10b981", textAlign: "center" }}>
                <h3 style={{ color: "#065f46", marginBottom: "0.5rem" }}>
                  {articuloCotizado ? "¡Tienes una propuesta!" : "Tu pedido está listo para pagar"}
                </h3>
                <ResumenCompra items={modalAbierto.items} total={modalAbierto.total}
                  subtotal={modalAbierto.subtotal_cotizacion} envio={modalAbierto.costo_envio}
                  servicio={modalAbierto.servicio_envio} modalidad={modalAbierto.modalidad_entrega} />
                <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
                  <button onClick={() => handlePagarCotizacion(modalAbierto.id, "stripe")} disabled={procesandoPago} style={{ padding: "0.6rem 1rem", background: "#635bff", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>💳 Stripe</button>
                  <button onClick={() => handlePagarCotizacion(modalAbierto.id, "paypal")} disabled={procesandoPago} style={{ padding: "0.6rem 1rem", background: "#0070ba", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>🅿️ PayPal</button>
                  <button onClick={() => handlePagarCotizacion(modalAbierto.id, "mercadopago")} disabled={procesandoPago} style={{ padding: "0.6rem 1rem", background: "#009ee3", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>💙 Mercado Pago</button>
                </div>
                <button onClick={() => handleRechazarCotizacion(modalAbierto.id)} style={{ marginTop: "1rem", color: "#ef4444", background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem", textDecoration: "underline" }}>Rechazar propuesta</button>
              </div>
            )}

            {modalAbierto.pago_estado === "pagado" && modalAbierto.estado !== "Cancelado" && (
              <ResumenCompra pedido={modalAbierto} items={modalAbierto.items} total={modalAbierto.total}
                subtotal={modalAbierto.subtotal_cotizacion} envio={modalAbierto.costo_envio}
                servicio={modalAbierto.servicio_envio} modalidad={modalAbierto.modalidad_entrega} />
            )}

            {modalAbierto.pago_estado === "revision_cotizacion" && (
              <div style={{ background: "#fffbeb", padding: "1rem", borderRadius: "12px", border: "1px solid #f59e0b", marginBottom: "1.5rem", textAlign: "center", color: "#92400e" }}>
                <p style={{ margin: 0, fontWeight: "bold" }}>
                  {modalAbierto.destino_envio ? "Tu pedido está listo para coordinar la entrega." : "Tu diseño está en revisión."}
                </p>
                <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.85rem" }}>Coordina por chat los detalles de tu entrega.</p>
              </div>
            )}

            {modalAbierto.estado === "Cancelado" && (
              <div style={{ background: "#fef2f2", padding: "1rem", borderRadius: "12px", border: "1px solid #fecaca", marginBottom: "1.5rem", textAlign: "center", color: "#991b1b" }}>
                <p style={{ margin: 0, fontWeight: "bold" }}>Este pedido fue cancelado.</p>
                <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.85rem" }}>Si tienes dudas, por favor <a href="/contacto" style={{ color: "#991b1b", fontWeight: "bold" }}>contáctanos aquí</a>.<br/><br/><em>⏳ Este registro se eliminará automáticamente en un lapso de 1 a 3 días.</em></p>
              </div>
            )}
            
            {articuloCotizado?.configuracion && (
              <button type="button" className="btn-ver-detalle" onClick={() => setMostrarDiseno(articuloCotizado.configuracion)}>
                Ver diseño vigente
              </button>
            )}
            <ChatPedido key={modalAbierto.id} pedidoId={modalAbierto.id} bloqueado={modalAbierto.estado === "Cancelado"}
              admitePropuestas={admitePropuestas} disenoVigente={articuloCotizado?.configuracion?.propuestaDisenoPath} />
          </div>
        </div>
      )}
    </main>
  );
}

export default MisPedidos;
