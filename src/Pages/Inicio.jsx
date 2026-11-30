import { Link } from "react-router-dom";
import { useProductos } from "../context/ProductosContext";
import ProductCard from "../components/ProductCard";
import logoPrintFlow from "../assets/LogoPrintFlow.png"; 

function Inicio() {
  const { productos } = useProductos();
  
  const productosDestacados = productos.slice(0, 3);

  // Estilo base para los botones del Hero para asegurar el centrado
  const btnStyle = {
    padding: "1rem 2rem", 
    fontSize: "1rem", 
    borderRadius: "8px",
    display: "inline-flex", 
    alignItems: "center", 
    justifyContent: "center",
    textDecoration: "none"
  };

  return (
    <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 20px" }}>
      {/* 1. HERO SECTION */}
      <section className="hero-section" style={{ minHeight: "70vh", display: "flex", alignItems: "center", gap: "4rem", padding: "4rem 0" }}>
        <div className="hero-content" style={{ flex: 1 }}>
          <span className="badge-collection" style={{ marginBottom: "1.5rem", display: "inline-block" }}>COLECCIÓN 2026</span>
          <h1 style={{ fontSize: "3.8rem", lineHeight: "1.1", marginBottom: "1.5rem", fontWeight: "800", letterSpacing: "-0.02em" }}>
            Diseños que se <br/> llevan puestos.
          </h1>
          <p style={{ fontSize: "1.15rem", color: "#4b5563", marginBottom: "2.5rem", maxWidth: "500px", lineHeight: "1.6" }}>
            Descubre nuestra colección de playeras premium con diseños exclusivos. 
            Calidad, comodidad y estilo en cada prenda.
          </p>
          <div style={{ display: "flex", gap: "1rem" }}>
            <Link to="/catalogo" className="btn-primary btn-large" style={{ ...btnStyle, color: "white" }}>
              Ver Catálogo
            </Link>
            <Link to="/personalizar" className="btn-secondary btn-large" style={{ ...btnStyle, color: "#4f46e5" }}>
              Personalizar Playera
            </Link>
          </div>
        </div>
        <div className="hero-image" style={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "center" }}>
          {/* Logo intacto, sin fondos añadidos */}
          <img src={logoPrintFlow} alt="PrintFlow" style={{ maxWidth: "450px", width: "100%", objectFit: "contain" }} />
        </div>
      </section>

      {/* 2. SECCIÓN DE CARACTERÍSTICAS */}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "2rem", padding: "4rem 0", borderTop: "1px solid #e5e7eb" }}>
        <div style={{ textAlign: "center", padding: "2.5rem 1.5rem", background: "#f9fafb", borderRadius: "16px" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>✨</div>
          <h3 style={{ fontSize: "1.2rem", marginBottom: "0.75rem", color: "#111827" }}>Diseños Exclusivos</h3>
          <p style={{ color: "#6b7280", fontSize: "0.95rem", lineHeight: "1.5" }}>Cada playera cuenta con un diseño único creado por nuestro equipo de artistas.</p>
        </div>
        <div style={{ textAlign: "center", padding: "2.5rem 1.5rem", background: "#f9fafb", borderRadius: "16px" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>💎</div>
          <h3 style={{ fontSize: "1.2rem", marginBottom: "0.75rem", color: "#111827" }}>Calidad Premium</h3>
          <p style={{ color: "#6b7280", fontSize: "0.95rem", lineHeight: "1.5" }}>Utilizamos algodón de la más alta calidad para garantizar tu comodidad.</p>
        </div>
        <div style={{ textAlign: "center", padding: "2.5rem 1.5rem", background: "#f9fafb", borderRadius: "16px" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>🚚</div>
          <h3 style={{ fontSize: "1.2rem", marginBottom: "0.75rem", color: "#111827" }}>Envío Rápido</h3>
          <p style={{ color: "#6b7280", fontSize: "0.95rem", lineHeight: "1.5" }}>Recibe tus playeras en la puerta de tu casa en tiempo récord.</p>
        </div>
      </section>

      {/* 3. PRODUCTOS DESTACADOS */}
      {productosDestacados.length > 0 && (
        <section style={{ padding: "5rem 0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "2.5rem" }}>
            <h2 style={{ fontSize: "2.2rem", fontWeight: "800", color: "#111827" }}>Diseños Destacados</h2>
            <Link to="/catalogo" style={{ color: "#4f46e5", fontWeight: "600", textDecoration: "none", fontSize: "1rem" }}>Ver todos →</Link>
          </div>
          <div className="product-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "2rem" }}>
            {productosDestacados.map((producto) => (
              <ProductCard key={producto.id} producto={producto} />
            ))}
          </div>
        </section>
      )}

      {/* 4. CALL TO ACTION FINAL */}
      <section style={{ background: "#111827", color: "white", textAlign: "center", padding: "6rem 2rem", borderRadius: "24px", margin: "4rem 0" }}>
        <h2 style={{ fontSize: "2.8rem", marginBottom: "1rem", fontWeight: "800" }}>¿Listo para encontrar tu estilo?</h2>
        <p style={{ color: "#9ca3af", marginBottom: "2.5rem", fontSize: "1.2rem", maxWidth: "600px", margin: "0 auto 2.5rem auto" }}>
          Explora todo nuestro catálogo y encuentra la playera perfecta para ti.
        </p>
        <Link to="/catalogo" className="btn-primary btn-large" style={{ ...btnStyle, padding: "1rem 2.5rem", fontSize: "1.1rem", color: "white" }}>
          Ir al Catálogo
        </Link>
      </section>
    </main>
  );
}

export default Inicio;