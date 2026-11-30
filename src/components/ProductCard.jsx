import { Link } from "react-router-dom";

function ProductCard({ producto }) {
  const imagen = producto.imagen || "";
  const precio = Number(producto.precio || 299).toFixed(2);

  return (
    <Link to={`/producto/${producto.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <article style={{ 
        background: "white", borderRadius: "16px", overflow: "hidden", 
        border: "1px solid #e5e7eb", transition: "all 0.3s ease",
        display: "flex", flexDirection: "column", height: "100%",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-5px)";
        e.currentTarget.style.boxShadow = "0 20px 25px -5px rgba(0, 0, 0, 0.1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 4px 6px -1px rgba(0, 0, 0, 0.05)";
      }}
      >
        <div style={{ position: "relative", background: "#f3f4f6", paddingTop: "100%", overflow: "hidden" }}>
          {imagen ? (
            <img 
              src={imagen} 
              alt={producto.titulo} 
              style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }} 
            />
          ) : (
            <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af" }}>
              Sin imagen
            </div>
          )}
          <span style={{ 
            position: "absolute", top: "1rem", left: "1rem", 
            background: "rgba(79, 70, 229, 0.9)", color: "white", 
            padding: "0.25rem 0.75rem", borderRadius: "999px", 
            fontSize: "0.75rem", fontWeight: "bold", backdropFilter: "blur(4px)" 
          }}>
            {producto.categoria}
          </span>
        </div>

        <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", flex: 1 }}>
          <h3 style={{ fontSize: "1.1rem", fontWeight: "700", marginBottom: "0.5rem", color: "#111827" }}>{producto.titulo}</h3>
          <p style={{ fontSize: "0.9rem", color: "#6b7280", marginBottom: "1rem", flex: 1, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {producto.descripcion}
          </p>
          
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #f3f4f6", paddingTop: "1rem" }}>
            <span style={{ fontSize: "1.25rem", fontWeight: "800", color: "#4f46e5" }}>${precio} <span style={{ fontSize: "0.8rem", color: "#6b7280", fontWeight: "normal" }}>MXN</span></span>
            <span style={{ color: "#4f46e5", fontWeight: "bold", fontSize: "1.2rem" }}>→</span>
          </div>
        </div>
      </article>
    </Link>
  );
}

export default ProductCard;