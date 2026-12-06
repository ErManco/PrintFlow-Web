import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useProductos } from "../context/ProductosContext";
import { useCarrito } from "../context/CarritoContext";
import { useAuth } from "../context/AuthContext";

function ProductoDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { productos, cargando } = useProductos();
  const { agregarAlCarrito } = useCarrito();
  const { user } = useAuth();

  const [tallaSeleccionada, setTallaSeleccionada] = useState("M");
  const [colorSeleccionado, setColorSeleccionado] = useState(null);
  const [cantidad, setCantidad] = useState(1); 

  const producto = productos.find((p) => String(p.id) === String(id));

  useEffect(() => {
    if (producto?.colores && Object.keys(producto.colores).length > 0) {
      setColorSeleccionado(Object.keys(producto.colores)[0]);
    } else {
      setColorSeleccionado(null);
    }
    setCantidad(1); // Reiniciar cantidad al cambiar de talla
  }, [producto, tallaSeleccionada]);

  if (cargando) return <main className="empty-state"><h3 className="empty-title">Cargando...</h3></main>;
  if (!producto) return <main className="empty-state"><h3 className="empty-title">Producto no encontrado</h3></main>;

  const imagenAMostrar = colorSeleccionado && producto.colores ? producto.colores[colorSeleccionado] : producto.imagen;
  const precio = Number(producto.precio || 299).toFixed(2);
  
  // Lógica de inventario
  const stockActual = producto.stock ? (producto.stock[tallaSeleccionada] || 0) : 0;
  const sinStock = stockActual === 0;

  const handleAgregarCarrito = () => {
    if (!user) {
      alert("Debes iniciar sesión para agregar productos al carrito.");
      navigate("/login");
      return;
    }
    if (sinStock) return;

    // Agregamos la cantidad seleccionada varias veces al carrito
    for (let i = 0; i < cantidad; i++) {
        agregarAlCarrito(producto, tallaSeleccionada, colorSeleccionado);
    }
  };

  return (
    <main className="product-detail-container">
      <button className="btn-back" onClick={() => navigate("/catalogo")}>← Volver al catálogo</button>

      <div className="product-detail-layout">
        <div className="product-detail-image">
          {imagenAMostrar ? (
            <img src={imagenAMostrar} alt={producto.titulo} className="real-shirt-img" />
          ) : (
            <div className="shirt-mockup">Sin imagen</div>
          )}
        </div>

        <div className="product-detail-info">
          <span className="badge-collection">{producto.categoria}</span>
          <h1>{producto.titulo}</h1>
          <p className="product-price">${precio} MXN</p>
          <p className="product-detail-desc">{producto.descripcion}</p>

          <hr className="divider" />

          <div className="selector-group">
            <h3>Tallas disponibles</h3>
            <div className="options-container">
              {["S", "M", "L", "XL"].map((talla) => {
                const stockTalla = producto.stock ? (producto.stock[talla] || 0) : 0;
                return (
                  <button
                    key={talla}
                    className={`option-btn ${tallaSeleccionada === talla ? "active" : ""}`}
                    onClick={() => setTallaSeleccionada(talla)}
                    disabled={stockTalla === 0}
                    style={{ opacity: stockTalla === 0 ? 0.4 : 1, textDecoration: stockTalla === 0 ? "line-through" : "none" }}
                  >
                    {talla}
                  </button>
                );
              })}
            </div>
          </div>

          {producto.colores && Object.keys(producto.colores).length > 0 && (
            <div className="selector-group">
              <h3>Colores disponibles</h3>
              <div className="options-container">
                {Object.keys(producto.colores).map((hex) => (
                  <button
                    key={hex}
                    className={`color-btn ${colorSeleccionado === hex ? "active" : ""}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => setColorSeleccionado(hex)}
                    title={hex}
                  ></button>
                ))}
              </div>
            </div>
          )}

          {/* SELECTOR DE CANTIDAD */}
          {!sinStock && (
            <div className="selector-group" style={{ display: "flex", alignItems: "center", gap: "1rem", marginTop: "1rem" }}>
              <h3>Cantidad:</h3>
              <select 
                value={cantidad} 
                onChange={(e) => setCantidad(Number(e.target.value))}
                style={{ padding: "0.5rem", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "1rem" }}
              >
                {Array.from({ length: stockActual }, (_, i) => i + 1).map(num => (
                  <option key={num} value={num}>{num}</option>
                ))}
              </select>
              <span style={{ color: "#6b7280", fontSize: "0.9rem" }}>({stockActual} disponibles)</span>
            </div>
          )}

          <button 
            className="btn-primary btn-large" 
            onClick={handleAgregarCarrito}
            disabled={sinStock}
            style={{ marginTop: "1.5rem", opacity: sinStock ? 0.5 : 1, cursor: sinStock ? "not-allowed" : "pointer" }}
          >
            {sinStock ? "Agotado" : (user ? "Agregar al carrito" : "Inicia sesión para comprar")}
          </button>
        </div>
      </div>
    </main>
  );
}

export default ProductoDetalle;