import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { usePedidos } from "../context/PedidosContext";
import { supabase } from "../lib/supabase";

export default function Pago() {
  const { user } = useAuth();
  const { carrito, total, vaciarCarrito } = useCarrito();
  const { agregarPedido } = usePedidos();
  const [metodo, setMetodo] = useState("stripe"); 
  const [procesando, setProcesando] = useState(false);

  if (!carrito.length) return <Navigate to="/carrito" replace />;

  const handlePagar = async () => {
    setProcesando(true);
    try {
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

      // 1. Guardamos el pedido con estado "esperando_pago"
      const nuevoPedido = await agregarPedido({
        cliente_id: user.id,
        total: total,
        estado: "esperando_pago", // <-- ESTADO INICIAL
        pago_metodo: metodo,
        pago_estado: "pendiente",
        items: articulosDB
      });

      // 2. Llamamos a la pasarela
      const functionName = 
        metodo === "paypal" ? "quick-responder" : 
        metodo === "mercadopago" ? "MercadoPago" : 
        "smooth-function";

      const { data, error } = await supabase.functions.invoke(functionName, {
        body: { pedido_id: nuevoPedido.id },
      });

      if (error) {
        const errorBody = await error.context?.json().catch(() => null);
        throw new Error(errorBody?.mensaje || errorBody?.error || "Error interno del servidor de pagos.");
      }
      
      if (data.url) {
        // No vaciamos el carrito aquí todavía. 
        // Lo vaciaremos cuando regresemos con el pago exitoso.
        window.location.href = data.url; 
      }
    } catch (err) {
      alert("Error al procesar el pago: " + err.message);
    } finally {
      setProcesando(false);
    }
  };

  // ... (el resto del JSX se queda igual)
  return (
    <main style={{ maxWidth: "600px", margin: "4rem auto", padding: "0 1rem" }}>
      <div className="catalog-header" style={{ textAlign: "center" }}>
        <h1>Finalizar Compra</h1>
      </div>

      <div style={{ background: "white", padding: "2rem", borderRadius: "16px", border: "1px solid #e5e7eb" }}>
        <p style={{ fontSize: "1.2rem", marginBottom: "1.5rem", textAlign: "center" }}>Total a pagar: <strong>${total.toFixed(2)} MXN</strong></p>
        
        <p style={{ marginBottom: "1rem", fontWeight: "bold" }}>Selecciona tu método de pago:</p>
        
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "stripe" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "stripe" ? "#f5f3ff" : "white" }}>
            <input type="radio" name="pago" value="stripe" checked={metodo === "stripe"} onChange={() => setMetodo("stripe")} />
            <span style={{ fontWeight: "bold" }}>💳 Tarjeta de Crédito / Débito (Stripe)</span>
          </label>
          
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "paypal" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "paypal" ? "#f5f3ff" : "white" }}>
            <input type="radio" name="pago" value="paypal" checked={metodo === "paypal"} onChange={() => setMetodo("paypal")} />
            <span style={{ fontWeight: "bold" }}>🅿️ PayPal</span>
          </label>
          
          <label style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", border: metodo === "mercadopago" ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: metodo === "mercadopago" ? "#f5f3ff" : "white" }}>
            <input type="radio" name="pago" value="mercadopago" checked={metodo === "mercadopago"} onChange={() => setMetodo("mercadopago")} />
            <span style={{ fontWeight: "bold" }}>💙 Mercado Pago</span>
          </label>
        </div>

        <button 
          onClick={handlePagar}
          disabled={procesando}
          style={{ width: "100%", padding: "1rem", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", fontSize: "1.1rem", fontWeight: "bold", cursor: procesando ? "not-allowed" : "pointer" }}
        >
          {procesando ? "Redirigiendo..." : "Pagar"}
        </button>
      </div>
    </main>
  );
}