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

  const producto = productos.find((p) => String(p.id) === String(id));

  useEffect(() => {
    if (producto?.colores && Object.keys(producto.colores).length > 0) {
      setColorSeleccionado(Object.keys(producto.colores)[0]);
    } else {
      setColorSeleccionado(null);
    }
  }, [producto]);

  if (cargando) return <main className="empty-state"><h3 className="empty-title">Cargando...</h3></main>;
  if (!producto) return <main className="empty-state"><h3 className="empty-title">Producto no encontrado</h3></main>;

  const imagenAMostrar = colorSeleccionado && producto.colores ? producto.colores[colorSeleccionado] : producto.imagen;
  const precio = Number(producto.precio || 299).toFixed(2);

  const handleAgregarCarrito = () => {
    if (!user) {
      alert("Debes iniciar sesión para agregar productos al carrito.");
      navigate("/login");
      return;
    }
    agregarAlCarrito(producto, tallaSeleccionada, colorSeleccionado);
    alert(`Agregado: Talla ${tallaSeleccionada} ${colorSeleccionado ? `- Color ${colorSeleccionado}` : ""}`);
  };

  return (
    <main style={{ maxWidth: "1100px", margin: "2rem auto", padding: "0 1.5rem" }}>
      
      {/* Botón de volver estilizado */}
      <button 
        onClick={() => navigate("/catalogo")} 
        style={{ 
          display: "inline-flex", alignItems: "center", gap: "0.5rem", 
          background: "white", border: "1px solid #e5e7eb", padding: "0.6rem 1.2rem", 
          borderRadius: "8px", cursor: "pointer", fontWeight: "600", color: "#4b5563", 
          marginBottom: "2rem", transition: "all 0.2s"
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#4f46e5"; e.currentTarget.style.color = "#4f46e5"; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5e7eb"; e.currentTarget.style.color = "#4b5563"; }}
      >
        ← Volver al catálogo
      </button>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4rem", alignItems: "start" }}>
        
        {/* Contenedor de la imagen con límite */}
        <div style={{ 
          background: "#f9fafb", borderRadius: "24px", padding: "2rem", 
          display: "flex", justifyContent: "center", alignItems: "center",
          minHeight: "400px", maxHeight: "500px", overflow: "hidden",
          border: "1px solid #f3f4f6"
        }}>
          {imagenAMostrar ? (
            <img 
              src={imagenAMostrar} 
              alt={producto.titulo} 
              style={{ width: "100%", height: "100%", objectFit: "contain", maxHeight: "450px", borderRadius: "12px" }} 
            />
          ) : (
            <div style={{ color: "#9ca3af" }}>Sin imagen</div>
          )}
        </div>

        {/* Información del producto */}
        <div style={{ paddingTop: "1rem" }}>
          <span style={{ 
            background: "#e0e7ff", color: "#4f46e5", padding: "0.4rem 1rem", 
            borderRadius: "999px", fontSize: "0.8rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em"
          }}>
            {producto.categoria}
          </span>
          
          <h1 style={{ fontSize: "2.8rem", fontWeight: "800", margin: "1rem 0 0.5rem 0", lineHeight: "1.1", color: "#111827" }}>
            {producto.titulo}
          </h1>
          
          <p style={{ fontSize: "1.8rem", color: "#4f46e5", fontWeight: "700", marginBottom: "1.5rem" }}>
            ${precio} <span style={{ fontSize: "1rem", color: "#6b7280", fontWeight: "normal" }}>MXN</span>
          </p>
          
          <p style={{ fontSize: "1.05rem", color: "#4b5563", lineHeight: "1.7", marginBottom: "2rem" }}>
            {producto.descripcion}
          </p>

          <hr style={{ border: "none", borderTop: "1px solid #e5e7eb", margin: "2rem 0" }} />

          {/* Selector de Tallas */}
          <div style={{ marginBottom: "2rem" }}>
            <h3 style={{ fontSize: "1rem", marginBottom: "1rem", color: "#374151" }}>Tallas disponibles</h3>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              {["S", "M", "L", "XL"].map((talla) => (
                <button
                  key={talla}
                  onClick={() => setTallaSeleccionada(talla)}
                  style={{ 
                    width: "50px", height: "50px", borderRadius: "8px", fontWeight: "600",
                    border: tallaSeleccionada === talla ? "2px solid #4f46e5" : "1px solid #d1d5db",
                    background: tallaSeleccionada === talla ? "#e0e7ff" : "white",
                    color: tallaSeleccionada === talla ? "#4f46e5" : "#4b5563",
                    cursor: "pointer", transition: "all 0.2s"
                  }}
                >
                  {talla}
                </button>
              ))}
            </div>
          </div>

          {/* Selector de Colores */}
          {producto.colores && Object.keys(producto.colores).length > 0 && (
            <div style={{ marginBottom: "2.5rem" }}>
              <h3 style={{ fontSize: "1rem", marginBottom: "1rem", color: "#374151" }}>Colores disponibles</h3>
              <div style={{ display: "flex", gap: "0.75rem" }}>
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
                  ></button>
                ))}
              </div>
            </div>
          )}

          <button 
            onClick={handleAgregarCarrito}
            style={{ 
              width: "100%", padding: "1.2rem", background: "#4f46e5", color: "white", 
              border: "none", borderRadius: "12px", fontSize: "1.1rem", fontWeight: "700", 
              cursor: "pointer", transition: "background 0.2s"
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "#4338ca"}
            onMouseLeave={(e) => e.currentTarget.style.background = "#4f46e5"}
          >
            {user ? "Agregar al carrito" : "Inicia sesión para comprar"}
          </button>
        </div>
      </div>
    </main>
  );
}

export default ProductoDetalle;