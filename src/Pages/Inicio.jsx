import { Link } from "react-router-dom";
import { useProductos } from "../context/ProductosContext";
import ProductCard from "../components/ProductCard";
import Playera from "../components/Playera";
import logoPrintFlow from "../assets/LogoPrintFlow.png";
import logoIcono from "../assets/LogoPrintFlow3.png";
import logoTexto from "../assets/LogoPrintFlow2.png";
import "./PrintFlow.css";

const muestra = [
  { id: 1, superficie: "cuerpo", tipo: "imagen", url: logoPrintFlow, nombre: "Logo de PrintFlow", x: 50, y: 41, tamano: 122 },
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
      <section className="pf-hero" aria-labelledby="pf-home-title">
        <div className="pf-hero-copy">
          <div className="pf-hero-logo">
            <img className="pf-hero-logo-icono" src={logoIcono} alt="" width="227" height="182" />
            <img className="pf-hero-logo-texto" src={logoTexto} alt="PrintFlow" width="396" height="102" />
          </div>
          <h1 id="pf-home-title">Tu diseño.<br /><em>Tu playera.</em></h1>
          <p>Somos PrintFlow y hacemos playeras estampadas. Elige un diseño de nuestro catálogo o crea el tuyo con texto e imágenes y revísalo en 3D antes de cotizar.</p>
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
          <Playera color="#dcd2f5" elementos={muestra} modo3D corte="oversize" anguloInicial={348} giroAutomatico />
          <figcaption>Arrastra la playera para girarla</figcaption>
        </figure>
        <a href="#como-funciona" className="pf-home-scroll">
          <span>Descubre cómo funciona</span>
          <svg viewBox="0 0 94 68" aria-hidden="true" focusable="false">
            <path className="pf-home-scroll-line" d="M46 3C17 12 19 32 44 31C69 30 70 14 53 17C39 19 37 37 46 57" />
            <path className="pf-home-scroll-tip" d="m33 49 14 12 9-15" />
          </svg>
        </a>
      </section>

      <section className="pf-home-steps" aria-labelledby="como-funciona">
        <h2 id="como-funciona" tabIndex={-1}>De tu idea a una cotización</h2>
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
