import { Link } from "react-router-dom";
import { useProductos } from "../context/ProductosContext";
import ProductCard from "../components/ProductCard";
import Playera from "../components/Playera";
import logoPrintFlow from "../assets/LogoPrintFlow.png";
import "./PrintFlow.css";

const muestra = [
  { id: 1, superficie: "cuerpo", tipo: "imagen", url: logoPrintFlow, nombre: "Logo de PrintFlow", x: 50, y: 41, tamano: 122 },
];
const pasos = [
  ["Elige la playera", "Abre el editor y escoge el color de la prenda."],
  ["Agrega tu diseño", "Sube una imagen o agrega texto. Revisa el frente y la espalda en 3D."],
  ["Pide una cotización", "Indica la talla y la cantidad. Consulta la respuesta en Mis pedidos."],
];
export default function Inicio() {
  const { productos } = useProductos();
  const destacados = productos.slice(0, 3);
  const vistaCatalogo = productos.filter(producto => producto.imagen).slice(0, 2);

  return (
    <main className="pf-page pf-home">
      <section className="pf-hero" aria-labelledby="pf-home-title">
        <div className="pf-hero-copy">
          <h1 id="pf-home-title">Impresión de playeras <em>en Cancún.</em></h1>
          <p>En PrintFlow estampamos tus ideas en playeras personalizadas. También puedes elegir uno de los diseños listos para pedir en nuestro catálogo.</p>
          <a href="#explorar-printflow" className="pf-home-scroll">
            <svg viewBox="0 0 64 52" aria-hidden="true" focusable="false">
              <path className="pf-home-scroll-line" d="M13 5C1 18 22 29 34 18C44 8 21 6 25 26C28 36 43 35 44 47" />
              <path className="pf-home-scroll-tip" d="m33 39 11 9 8-12" />
            </svg>
            <span>Desliza para explorar</span>
          </a>
        </div>
        <div className="pf-hero-art">
          <span className="pf-art-spark pf-art-spark-top" aria-hidden="true">✧</span>
          <span className="pf-art-spark pf-art-spark-side" aria-hidden="true">✦</span>
          <img className="pf-hero-logo" src={logoPrintFlow} alt="PrintFlow · Diseña, pide, recibe" width="528" height="397" />
        </div>
      </section>

      <section className="pf-home-opciones" aria-labelledby="explorar-printflow">
        <h2 id="explorar-printflow" tabIndex={-1}>¿Por dónde quieres empezar?</h2>
        <div className="pf-home-opciones-grid">
          <article className="pf-home-opcion pf-home-opcion-diseno">
            <div className="pf-home-opcion-copy">
              <h3>Personaliza tu playera</h3>
              <p>Agrega texto o imágenes y gira la playera para revisar tu diseño en 3D.</p>
              <Link className="pf-button pf-primary" to="/personalizar">Abrir el editor <span aria-hidden="true">↗</span></Link>
            </div>
            <Playera color="#dcd2f5" elementos={muestra} modo3D corte="oversize" anguloInicial={348} giroAutomatico />
          </article>
          <article className="pf-home-opcion pf-home-opcion-catalogo">
            <div className="pf-home-opcion-copy">
              <h3>¿O prefieres ver nuestros diseños?</h3>
              <p>Explora las playeras estampadas listas para pedir.</p>
              <Link className="pf-button" to="/catalogo">Ver catálogo <span aria-hidden="true">↗</span></Link>
            </div>
            {vistaCatalogo.length > 0 && <div className="pf-home-catalogo-vista" data-imagenes={vistaCatalogo.length}>
              {vistaCatalogo.map(producto => <img key={producto.id} src={producto.imagen} alt="" loading="lazy" />)}
            </div>}
          </article>
        </div>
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
