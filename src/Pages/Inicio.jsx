import { Link } from "react-router-dom";
import { useProductos } from "../context/ProductosContext";
import ProductCard from "../components/ProductCard";
import Playera from "../components/Playera";
import "./PrintFlow.css";

const muestra = [
  { id: 1, vista: "frente", tipo: "texto", contenido: "PRINT", x: 50, y: 40, color: "#fff4cb", tamano: 39, fuente: "Arial" },
  { id: 2, vista: "frente", tipo: "texto", contenido: "FLOW", x: 50, y: 50, color: "#ffd545", tamano: 39, fuente: "Arial" },
];
const pasos = [
  ["Elige la playera", "Abre el editor y escoge el color de la prenda."],
  ["Agrega tu diseño", "Sube una imagen o agrega texto. Revisa el frente y la espalda en 3D."],
  ["Pide una cotización", "Indica la talla y la cantidad. Consulta la respuesta en Mis pedidos."],
];

export default function Inicio() {
  const { productos } = useProductos();
  const destacados = productos.slice(0, 3);

  return (
    <main className="pf-page pf-home">
      <section className="pf-hero pf-ink-pattern">
        <div className="pf-hero-copy">
          <span className="pf-kicker">Impresión personalizada</span>
          <h1>Tu diseño.<br /><em>Tu playera.</em></h1>
          <p>Explora los diseños del catálogo o crea el tuyo con texto e imágenes. Pruébalo en el editor antes de pedir una cotización.</p>
          <div className="pf-hero-actions">
            <div className="pf-guided-action">
              <span className="pf-action-cue" id="pf-cue-design">Crea tu diseño aquí <span aria-hidden="true">↓</span></span>
              <Link to="/personalizar" aria-describedby="pf-cue-design" className="pf-button pf-primary">Personalizar <span aria-hidden="true">↗</span></Link>
            </div>
            <div className="pf-guided-action">
              <span className="pf-action-cue" id="pf-cue-catalog">Revisa nuestro catálogo aquí <span aria-hidden="true">↓</span></span>
              <Link to="/catalogo" aria-describedby="pf-cue-catalog" className="pf-button">Ver catálogo <span aria-hidden="true">→</span></Link>
            </div>
          </div>
        </div>
        <figure className="pf-hero-art">
          <Playera color="#6739d6" elementos={muestra} modo3D anguloInicial={342} />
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
