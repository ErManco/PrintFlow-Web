import { Link } from "react-router-dom";
import { useProductos } from "../context/ProductosContext";
import ProductCard from "../components/ProductCard";
import Playera from "../components/Playera";
import "./PrintFlow.css";

const muestra = [
  { id: 1, superficie: "cuerpo", tipo: "texto", contenido: "PRINT", x: 50, y: 37, color: "#2c1d5a", tamano: 48, fuente: "Arial" },
  { id: 2, superficie: "cuerpo", tipo: "texto", contenido: "FLOW", x: 50, y: 47, color: "#8052c0", tamano: 48, fuente: "Arial" },
];
const pasos = [
  ["Elige la playera", "Abre el editor y escoge el color de la prenda."],
  ["Agrega tu diseño", "Sube una imagen o agrega texto. Revisa el frente y la espalda en 3D."],
  ["Pide una cotización", "Indica la talla y la cantidad. Consulta la respuesta en Mis pedidos."],
];
const caminos = [
  ["design", "Crea tu diseño aquí", "/personalizar", "Personalizar", "M93 2C91 22 58 17 54 43m-7-11 7 11 12-7"],
  ["catalog", "Revisa nuestro catálogo aquí", "/catalogo", "Ver catálogo", "M7 2C10 23 42 16 46 43m-12-7 12 7 7-11"],
];

export default function Inicio() {
  const { productos } = useProductos();
  const destacados = productos.slice(0, 3);

  return (
    <main className="pf-page pf-home">
      <section className="pf-hero">
        <div className="pf-hero-copy">
          <span className="pf-kicker">Impresión personalizada</span>
          <h1>Tu diseño.<br /><em>Tu playera.</em></h1>
          <p>Explora los diseños del catálogo o crea el tuyo con texto e imágenes. Pruébalo en el editor antes de pedir una cotización.</p>
          <nav className="pf-mindmap" aria-labelledby="pf-map-start">
            <p id="pf-map-start">¿Por dónde quieres empezar?</p>
            <div className="pf-hero-actions">
              {caminos.map(([id, mensaje, destino, accion, flecha]) => (
                <div key={id} className="pf-guided-action">
                  <svg className="pf-map-arrow" viewBox="0 0 100 46" aria-hidden="true" focusable="false">
                    <path d={flecha} pathLength="100" />
                  </svg>
                  <Link to={destino} aria-describedby={`pf-cue-${id}`} className="pf-map-link">
                    <span className="pf-action-cue" id={`pf-cue-${id}`}>{mensaje}</span>
                    <strong>{accion} <span aria-hidden="true">↗</span></strong>
                  </Link>
                </div>
              ))}
            </div>
          </nav>
        </div>
        <figure className="pf-hero-art">
          <span className="pf-art-spark pf-art-spark-top" aria-hidden="true">✧</span>
          <span className="pf-art-spark pf-art-spark-side" aria-hidden="true">✦</span>
          <Playera color="#dcd2f5" elementos={muestra} modo3D corte="oversize" anguloInicial={338} />
          <figcaption>Ejemplo de estampado · Arrastra para girar</figcaption>
        </figure>
      </section>

      <section className="pf-home-steps">
        <h2>De tu idea a una cotización</h2>
        <ol>
          {pasos.map(([titulo, descripcion]) => (
            <li key={titulo}><div><h3>{titulo}</h3><p>{descripcion}</p></div></li>
          ))}
        </ol>
      </section>

      {destacados.length > 0 && (
        <section className="pf-featured">
          <div className="pf-section-heading"><h2>Diseños destacados</h2><Link className="pf-back" to="/catalogo">Ver catálogo →</Link></div>
          <div className="product-grid">
            {destacados.map(producto => <ProductCard key={producto.id} producto={producto} />)}
          </div>
        </section>
      )}
    </main>
  );
}
