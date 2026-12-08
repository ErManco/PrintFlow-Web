import { useState } from "react";
import { Navigate } from "react-router-dom";
import MapaCliente from "../components/MapaCliente";
import ResumenCompra from "../components/ResumenCompra";
import DestinoEnvio, { ElegirEntrega, enlaceValido } from "../components/DestinoEnvio";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { usePedidos } from "../context/PedidosContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { supabase } from "../lib/supabase";

export default function Pago() {
  const { user } = useAuth();
  const { carrito, total } = useCarrito();
  const { agregarPedido } = usePedidos();
  const { mostrarNotificacion } = useNotificaciones();
  const [metodo, setMetodo] = useState("stripe"); 
  const [procesando, setProcesando] = useState(false);
  const [entrega, setEntrega] = useState("");
  const [codigoPostal, setCodigoPostal] = useState("");
  const [direccion, setDireccion] = useState("");
  const [ubicacion, setUbicacion] = useState("");

  if (!carrito.length) return <Navigate to="/carrito" replace />;

  const handlePagar = async event => {
    event.preventDefault();
    if (procesando || !entrega) return;
    if (total <= 0) {
      mostrarNotificacion("El total del carrito es inválido (0).", "error");
      return;
    }

    setProcesando(true);
    try {
      const enlace = entrega === "envio" && ubicacion ? enlaceValido(ubicacion) : null;
      if (entrega === "envio" && ubicacion && !enlace) throw new Error("Pega un enlace válido de Google Maps.");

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
        cliente_id: user.id, total, estado: "esperando_pago", pago_metodo: metodo, pago_estado: "pendiente",
        modalidad_entrega: entrega,
        destino_envio: entrega === "envio" ? { codigoPostalEnvio: codigoPostal, direccionEnvio: direccion.trim(), ubicacionEnvio: enlace } : null,
        items: articulosDB,
      });

      const functionName = metodo === "paypal" ? "quick-responder" : metodo === "mercadopago" ? "MercadoPago" : "smooth-function";

      const { data, error } = await supabase.functions.invoke(functionName, { body: { pedido_id: nuevoPedido.id } });

      if (error) {
        const errorBody = await error.context?.json().catch(() => null);
        throw new Error(errorBody?.mensaje || errorBody?.error || "Error interno del servidor de pagos.");
      }
      
      if (data.url) window.location.href = data.url; 
    } catch (err) {
      mostrarNotificacion("Error al procesar el pago: " + err.message, "error");
    } finally {
      setProcesando(false);
    }
  };

  return (
    <main className="pf-page" style={{ maxWidth: "680px" }}>
      <div className="catalog-header" style={{ textAlign: "center" }}><h1>Finalizar Compra</h1></div>
      <MapaCliente titulo="Tu ruta de pago" puntos={[
        { nombre: "Revisa tu compra", ruta: "/carrito", accion: "Volver al carrito" },
        { nombre: "Elige entrega y pago", detalle: "Selecciona envío o recolección y paga tus productos.", actual: true },
        { nombre: "Coordina la entrega", detalle: "Al regresar, abre el chat en Mis pedidos para acordar los detalles." },
      ]} />
      <form onSubmit={handlePagar} style={{ background: "white", padding: "2rem", borderRadius: "16px", border: "1px solid #e5e7eb" }}>
        <fieldset className="pf-quote-fields" disabled={procesando}>
          <legend>Entrega</legend>
          <ElegirEntrega valor={entrega} cambiar={setEntrega} />
          {entrega === "envio" && <DestinoEnvio codigoPostal={codigoPostal} cambiarPostal={setCodigoPostal} ubicacion={ubicacion}
            cambiarUbicacion={setUbicacion} direccion={direccion} cambiarDireccion={setDireccion} />}
          {entrega && <p>{entrega === "envio"
            ? "Este pago cubre los productos. Coordina los detalles del envío por chat en Mis pedidos."
            : "Acuerda por chat en Mis pedidos cuándo recoger tu compra."}</p>}
        </fieldset>
        <ResumenCompra items={carrito} total={total} />
        <p style={{ marginBottom: "1rem", fontWeight: "bold" }}>Selecciona tu método de pago:</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "stripe" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "stripe" ? "#f5f3ff" : "white" }}><input type="radio" name="pago" value="stripe" checked={metodo === "stripe"} onChange={() => setMetodo("stripe")} /><span style={{ fontWeight: "bold" }}>💳 Tarjeta de Crédito / Débito (Stripe)</span></label>
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "paypal" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "paypal" ? "#f5f3ff" : "white" }}><input type="radio" name="pago" value="paypal" checked={metodo === "paypal"} onChange={() => setMetodo("paypal")} /><span style={{ fontWeight: "bold" }}>🅿️ PayPal</span></label>
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "mercadopago" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "mercadopago" ? "#f5f3ff" : "white" }}><input type="radio" name="pago" value="mercadopago" checked={metodo === "mercadopago"} onChange={() => setMetodo("mercadopago")} /><span style={{ fontWeight: "bold" }}>💙 Mercado Pago</span></label>
        </div>
        <button type="submit" disabled={procesando} className="pf-button pf-primary pf-submit">{procesando ? "Redirigiendo..." : "Pagar"}</button>
      </form>
    </main>
  );
}
