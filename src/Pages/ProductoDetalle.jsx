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
    setCantidad(1); 
  }, [producto, tallaSeleccionada]);

  if (cargando) return <main className="empty-state"><h3 className="empty-title">Cargando...</h3></main>;
  if (!producto) return <main className="empty-state"><h3 className="empty-title">Producto no encontrado</h3></main>;

  const imagenAMostrar = colorSeleccionado && producto.colores ? producto.colores[colorSeleccionado] : producto.imagen;
  const precio = Number(producto.precio || 299).toFixed(2);
  
  const stockActual = producto.stock ? (producto.stock[tallaSeleccionada] || 0) : 0;
  const sinStock = stockActual === 0;

  const handleAgregarCarrito = () => {
    if (!user) {
      alert("Debes iniciar sesión para agregar productos al carrito.");
      navigate("/login");
      return;
    }
    if (sinStock) return;

    for (let i = 0; i < cantidad; i++) {
        agregarAlCarrito(producto, tallaSeleccionada, colorSeleccionado);
    }
  };

  return (
    <main style={{ maxWidth: "1100px", margin: "2rem auto", padding: "0 1.5rem" }}>
      
      {/* Botón de volver */}
      <button 
        onClick={() => navigate("/catalogo")} 
        style={{ 
          display: "inline-flex", alignItems: "center", gap: "0.5rem", 
          background: "white", border: "1px solid #e5e7eb", padding: "0.6rem 1.2rem", 
          borderRadius: "8px", cursor: "pointer", fontWeight: "600", color: "#4b5563", 
          marginBottom: "2rem", transition: "all 0.2s"
        }}
      >
        ← Volver al catálogo
      </button>

      {/* GRID RESPONSIVO: 2 columnas en PC, 1 en móvil */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "3rem", alignItems: "start" }}>
        
        {/* CONTENEDOR DE LA IMAGEN (Con límite de tamaño) */}
        <div style={{ 
          background: "#f9fafb", borderRadius: "24px", padding: "2rem", 
          display: "flex", justifyContent: "center", alignItems: "center",
          aspectRatio: "1", maxHeight: "500px", overflow: "hidden",
          border: "1px solid #f3f4f6"
        }}>
          {imagenAMostrar ? (
            <img 
              src={imagenAMostrar} 
              alt={producto.titulo} 
              style={{ width: "100%", height: "100%", objectFit: "contain", maxHeight: "450px" }} 
            />
          ) : (
            <div style={{ color: "#9ca3af" }}>Sin imagen</div>
          )}
        </div>

        {/* INFORMACIÓN Y COMPRA */}
        <div style={{ paddingTop: "1rem" }}>
          <span style={{ 
            background: "#e0e7ff", color: "#4f46e5", padding: "0.4rem 1rem", 
            borderRadius: "999px", fontSize: "0.8rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em"
          }}>
            {producto.categoria}
          </span>
          
          <h1 style={{ fontSize: "2.5rem", fontWeight: "800", margin: "1rem 0 0.5rem 0", lineHeight: "1.1", color: "#111827" }}>
            {producto.titulo}
          </h1>
          
          <p style={{ fontSize: "1.8rem", color: "#4f46e5", fontWeight: "700", marginBottom: "1.5rem" }}>
            ${precio} <span style={{ fontSize: "1rem", color: "#6b7280", fontWeight: "normal" }}>MXN</span>
          </p>
          
          <p style={{ fontSize: "1.05rem", color: "#4b5563", lineHeight: "1.7", marginBottom: "2rem" }}>
            {producto.descripcion}
          </p>

          <hr style={{ border: "none", borderTop: "1px solid #e5e7eb", margin: "2rem 0" }} />

          {/* Tallas */}
          <div style={{ marginBottom: "1.5rem" }}>
            <h3 style={{ fontSize: "1rem", marginBottom: "0.75rem", color: "#374151" }}>Tallas disponibles</h3>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              {["S", "M", "L", "XL"].map((talla) => {
                const stockTalla = producto.stock ? (producto.stock[talla] || 0) : 0;
                return (
                  <button
                    key={talla}
                    onClick={() => setTallaSeleccionada(talla)}
                    disabled={stockTalla === 0}
                    style={{ 
                      width: "50px", height: "50px", borderRadius: "8px", fontWeight: "600",
                      border: tallaSeleccionada === talla ? "2px solid #4f46e5" : "1px solid #d1d5db",
                      background: tallaSeleccionada === talla ? "#e0e7ff" : "white",
                      color: tallaSeleccionada === talla ? "#4f46e5" : "#4b5563",
                      cursor: stockTalla === 0 ? "not-allowed" : "pointer", 
                      opacity: stockTalla === 0 ? 0.4 : 1,
                      textDecoration: stockTalla === 0 ? "line-through" : "none",
                      transition: "all 0.2s"
                    }}
                  >
                    {talla}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Colores */}
          {producto.colores && Object.keys(producto.colores).length > 0 && (
            <div style={{ marginBottom: "1.5rem" }}>
              <h3 style={{ fontSize: "1rem", marginBottom: "0.75rem", color: "#374151" }}>Colores disponibles</h3>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                {Object.keys(producto.colores).map((hex) => (
                  <button
                    key={hex}
                    onClick={() => setColorSeleccionado(hex)}
                    style={{ 
                      width: "40px", height: "40px", borderRadius: "50%", backgroundColor: hex,
                      border: colorSeleccionado === hex ? "3px solid #4f46e5" : "1px solid #d1d5db",
                      cursor: "pointer", transition: "all 0.2s",
                      boxShadow: colorSeleccionado === hex ? "0 0 0 4px #e0e7ff" : "none"
                    }}
                    title={hex}
                  ></button>
                ))}
              </div>
            </div>
          )}

          {/* Cantidad */}
          {!sinStock && (
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem" }}>
              <h3 style={{ fontSize: "1rem", color: "#374151" }}>Cantidad:</h3>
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
            onClick={handleAgregarCarrito}
            disabled={sinStock}
            style={{ 
              width: "100%", padding: "1.2rem", background: sinStock ? "#9ca3af" : "#4f46e5", color: "white", 
              border: "none", borderRadius: "12px", fontSize: "1.1rem", fontWeight: "700", 
              cursor: sinStock ? "not-allowed" : "pointer", transition: "background 0.2s"
            }}
            onMouseEnter={(e) => { if(!sinStock) e.currentTarget.style.background = "#4338ca" }}
            onMouseLeave={(e) => { if(!sinStock) e.currentTarget.style.background = "#4f46e5" }}
          >
            {sinStock ? "Agotado" : (user ? "Agregar al carrito" : "Inicia sesión para comprar")}
          </button>
        </div>
      </div>
    </main>
  );
}

export default ProductoDetalle;