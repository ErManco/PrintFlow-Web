import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import MapaCliente from "../components/MapaCliente";
import ResumenCompra from "../components/ResumenCompra";
import DestinoEnvio, { enlaceValido } from "../components/DestinoEnvio";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { usePedidos } from "../context/PedidosContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { supabase } from "../lib/supabase";

export default function Pago() {
  const { user } = useAuth();
  const { carrito, total, vaciarCarrito } = useCarrito();
  const { agregarPedido, recargarPedidos } = usePedidos();
  const { mostrarNotificacion } = useNotificaciones();
  const navigate = useNavigate();
  const [metodo, setMetodo] = useState("stripe"); 
  const [procesando, setProcesando] = useState(false);
  const [entrega, setEntrega] = useState("");
  const [codigoPostal, setCodigoPostal] = useState("");
  const [direccion, setDireccion] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const admiteEnvio = carrito.every(item => Number.isSafeInteger(Number(item.id)) && Number(item.id) > 0 && !item.esPersonalizado);
  const cotizarEnvio = admiteEnvio && entrega === "envio";

  if (!carrito.length) return <Navigate to="/carrito" replace />;

  const handlePagar = async event => {
    event.preventDefault();
    if (procesando || (admiteEnvio && !entrega)) return;
    if (total <= 0) {
      mostrarNotificacion("El total del carrito es inválido (0).", "error");
      return;
    }

    setProcesando(true);
    try {
      if (cotizarEnvio) {
        const enlace = ubicacion ? enlaceValido(ubicacion) : null;
        if (ubicacion && !enlace) throw new Error("Pega un enlace válido de Google Maps.");
        const { error } = await supabase.rpc("solicitar_envio_catalogo", {
          p_destino: { codigoPostalEnvio: codigoPostal, direccionEnvio: direccion.trim() || null, ubicacionEnvio: enlace },
          p_articulos: carrito.map(item => ({
            producto_id: Number(item.id), cantidad: item.cantidad, talla: item.talla, color: item.color,
          })),
        });
        if (error) throw error;
        mostrarNotificacion("Solicitud enviada. Revisa el costo de envío en Mis pedidos cuando esté listo.", "exito");
        await recargarPedidos();
        navigate("/mis-pedidos", { replace: true });
        vaciarCarrito();
        return;
      }

      const articulosDB = carrito.map((item) => ({
        producto_id: Number(item.id) > 0 ? Number(item.id) : null,
        titulo: item.titulo,
        precio: Number(item.precio),
        cantidad: item.cantidad,
        talla: item.talla,
        color: item.color,
        es_personalizado: item.esPersonalizado || false,
        configuracion: item.configuracion || null,
      }));

      const nuevoPedido = await agregarPedido({
        cliente_id: user.id, total: total, estado: "esperando_pago", pago_metodo: metodo, pago_estado: "pendiente", items: articulosDB
      });

      const functionName = metodo === "paypal" ? "quick-responder" : metodo === "mercadopago" ? "MercadoPago" : "smooth-function";

      const { data, error } = await supabase.functions.invoke(functionName, { body: { pedido_id: nuevoPedido.id } });

      if (error) {
        const errorBody = await error.context?.json().catch(() => null);
        throw new Error(errorBody?.mensaje || errorBody?.error || "Error interno del servidor de pagos.");
      }
      
      if (data.url) window.location.href = data.url; 
    } catch (err) {
      mostrarNotificacion((cotizarEnvio ? "No se pudo solicitar el envío. " : "Error al procesar el pago. ") + err.message, "error");
    } finally {
      setProcesando(false);
    }
  };

  return (
    <main className="pf-page" style={{ maxWidth: "680px" }}>
      <div className="catalog-header" style={{ textAlign: "center" }}><h1>Finalizar Compra</h1></div>
      <MapaCliente titulo="Tu ruta de pago" puntos={[
        { nombre: "Revisa tu compra", ruta: "/carrito", accion: "Volver al carrito" },
        { nombre: "Elige cómo continuar", detalle: "Solicita el costo de envío o continúa al pago.", actual: true },
        { nombre: "Consulta el estado", detalle: "Al regresar, abre Mis pedidos para revisar la confirmación." },
      ]} />
      <form onSubmit={handlePagar} style={{ background: "white", padding: "2rem", borderRadius: "16px", border: "1px solid #e5e7eb" }}>
        {admiteEnvio && (
          <fieldset className="pf-quote-fields" disabled={procesando}>
            <legend>Entrega</legend>
            <label><input type="radio" name="entrega" value="envio" required checked={cotizarEnvio}
              onChange={() => setEntrega("envio")} /> Cotizar envío a domicilio</label>
            <label><input type="radio" name="entrega" value="directo" required checked={entrega === "directo"}
              onChange={() => setEntrega("directo")} /> Continuar sin envío</label>
            {cotizarEnvio && <DestinoEnvio codigoPostal={codigoPostal} cambiarPostal={setCodigoPostal} ubicacion={ubicacion}
              cambiarUbicacion={setUbicacion} direccion={direccion} cambiarDireccion={setDireccion} />}
          </fieldset>
        )}
        <ResumenCompra items={carrito} total={total} envioPendiente={admiteEnvio && entrega !== "directo"} />
        {cotizarEnvio ? (
          <>
            <p>Puedes revisar y pagar el total con envío en Mis pedidos cuando el equipo te envíe la cotización.</p>
            <button type="submit" className="pf-button pf-primary pf-submit" disabled={procesando}>
              {procesando ? "Enviando solicitud…" : "Solicitar cotización de envío"}
            </button>
          </>
        ) : (!admiteEnvio || entrega === "directo") && <>
        <p style={{ marginBottom: "1rem", fontWeight: "bold" }}>Selecciona tu método de pago:</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "stripe" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "stripe" ? "#f5f3ff" : "white" }}><input type="radio" name="pago" value="stripe" checked={metodo === "stripe"} onChange={() => setMetodo("stripe")} /><span style={{ fontWeight: "bold" }}>💳 Tarjeta de Crédito / Débito (Stripe)</span></label>
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "paypal" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "paypal" ? "#f5f3ff" : "white" }}><input type="radio" name="pago" value="paypal" checked={metodo === "paypal"} onChange={() => setMetodo("paypal")} /><span style={{ fontWeight: "bold" }}>🅿️ PayPal</span></label>
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "mercadopago" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "mercadopago" ? "#f5f3ff" : "white" }}><input type="radio" name="pago" value="mercadopago" checked={metodo === "mercadopago"} onChange={() => setMetodo("mercadopago")} /><span style={{ fontWeight: "bold" }}>💙 Mercado Pago</span></label>
        </div>
        <button type="submit" disabled={procesando} className="pf-button pf-primary pf-submit">{procesando ? "Redirigiendo..." : "Pagar"}</button>
        </>}
      </form>
    </main>
  );
}
