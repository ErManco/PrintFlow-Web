import { useNavigate } from "react-router-dom";
import MapaCliente from "../components/MapaCliente";
import { useCarrito } from "../context/CarritoContext";
import { useNotificaciones } from "../context/NotificacionesContext";

function Carrito() {
  const { carrito, eliminarDelCarrito, total } = useCarrito();
  const { mostrarNotificacion } = useNotificaciones();
  const navigate = useNavigate();

  const handleEliminar = (itemId) => {
    eliminarDelCarrito(itemId);
    mostrarNotificacion("Producto eliminado del carrito.", "info");
  };

  if (carrito.length === 0) {
    return (
      <main className="pf-page empty-state">
        <div className="empty-icon-container">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
          </svg>
        </div>
        <h3 className="empty-title">Tu carrito está vacío</h3>
        <p className="empty-text">Parece que aún no has agregado ninguna playera.</p>
        <MapaCliente titulo="¿Qué quieres hacer?" puntos={[
          { nombre: "Comprar un diseño", ruta: "/catalogo", accion: "Ir al catálogo" },
          { nombre: "Crear mi playera", ruta: "/personalizar", accion: "Abrir el editor" },
        ]} />
      </main>
    );
  }

  return (
    <main className="pf-page" style={{ maxWidth: "950px" }}>
      <div className="catalog-header">
        <h1>Tu Carrito</h1>
      </div>
      <MapaCliente titulo="Cómo finalizar tu compra" puntos={[
        { nombre: "Revisa tu carrito", detalle: "Verifica talla, color y cantidad.", actual: true },
        { nombre: "Continúa al pago", detalle: "Comprueba el total y elige cómo pagar.", ruta: "#total-carrito", accion: "Ver el total" },
        { nombre: "Sigue tu pedido", detalle: "Consulta su estado después de pagar.", ruta: "/mis-pedidos", accion: "Mis pedidos" },
      ]} />

      <div className="table-container pf-client-table" role="region" aria-label="Productos en tu carrito" tabIndex={0}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Talla / Color</th>
              <th>Precio</th>
              <th>Cant.</th>
              <th>Subtotal</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {carrito.map((item) => (
              <tr key={item.itemId}>
                <td style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <img src={item.imagen} alt={item.titulo} style={{ width: "40px", height: "40px", objectFit: "cover", borderRadius: "4px" }} />
                  <strong>{item.titulo}</strong>
                </td>
                <td>
                  {item.talla} {item.color ? `| ${item.color}` : ""}
                  {item.configuracion?.tipoTela && <div>Tela · {item.configuracion.tipoTela}</div>}
                </td>
                <td>${item.precio}</td>
                <td>{item.cantidad}</td>
                <td><strong>${item.precio * item.cantidad}</strong></td>
                <td>
                  <button className="btn-logout" onClick={() => handleEliminar(item.itemId)}>Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pf-cart-total" id="total-carrito" tabIndex={-1}>
        <h2 style={{ fontSize: "1.5rem" }}>Total: <span style={{ color: "#4f46e5" }}>${total.toFixed(2)} MXN</span></h2>
        <button className="btn-primary btn-large" onClick={() => navigate("/pago")}>Proceder al Pago</button>
      </div>
    </main>
  );
}

export default Carrito;
