import { Link } from "react-router-dom";
import { useProductos } from "../context/ProductosContext";
import { useState } from "react";
import ProductCard from "../components/ProductCard";
import Playera from "../components/Playera";
import logoPrintFlow from "../assets/LogoPrintFlow.png";
import logoPortada from "../assets/PrintFlow.png";
import "./PrintFlow.css";

const muestra = [
  { id: 1, superficie: "cuerpo", tipo: "imagen", url: logoPrintFlow, nombre: "Logo de PrintFlow", x: 50, y: 41, tamano: 122 },
];
export default function Inicio() {
  const { productos, cargando } = useProductos();
  const [catalogoEnPausa, setCatalogoEnPausa] = useState(false);
  const destacados = productos.slice(0, 3);
  const galeria = productos.filter(producto => producto.imagen).slice(0, 10);
  const vistaCatalogo = galeria.slice(0, 2);
  const galeriaAnimada = galeria.length > 1;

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
          <figure className="pf-hero-print">
            <img className="pf-hero-logo" src={logoPortada} alt="PrintFlow · Diseña, pide, recibe" width="1152" height="864" />
            <span className="pf-hero-inks" aria-hidden="true"><i /><i /><i /><i /></span>
          </figure>
        </div>
      </section>

      <section className="pf-home-opciones" aria-labelledby="explorar-printflow">
        <h2 id="explorar-printflow" tabIndex={-1}>¿Por dónde quieres empezar?</h2>
        <svg className="pf-home-ramas" viewBox="0 0 1000 72" preserveAspectRatio="none" aria-hidden="true">
          <path className="pf-home-rama-diseno" d="M500 1C500 47 260 12 250 65M241 54l9 12 12-10" />
          <path className="pf-home-rama-catalogo" d="M500 1C500 49 736 11 750 65M738 55l12 11 10-13" />
        </svg>
        <div className="pf-home-opciones-grid">
          <article className="pf-home-opcion pf-home-opcion-diseno">
            <div className="pf-home-opcion-copy">
              <h3>Personaliza tu playera</h3>
              <p>Agrega texto o imágenes y gira la playera para revisar tu diseño en 3D.</p>
              <Link className="pf-button pf-primary" to="/personalizar">Abrir el editor <span aria-hidden="true">↗</span></Link>
            </div>
            <div className="pf-home-playera-vista">
              <span aria-hidden="true">✧</span>
              <Playera color="#dcd2f5" elementos={muestra} modo3D corte="oversize" anguloInicial={348} giroAutomatico />
            </div>
          </article>
          <article className="pf-home-opcion pf-home-opcion-catalogo">
            <div className="pf-home-opcion-copy">
              <h3>¿O prefieres ver nuestros diseños?</h3>
              <p>Explora las playeras estampadas listas para pedir.</p>
              <Link className="pf-button" to="/catalogo">Ver catálogo <span aria-hidden="true">↗</span></Link>
            </div>
            {vistaCatalogo.length > 0 && <div className="pf-home-catalogo-vista" data-imagenes={vistaCatalogo.length}>
              {vistaCatalogo.map(producto => <div className="pf-home-muestra" key={producto.id}>
                <img src={producto.imagen} alt="" loading="lazy" />
              </div>)}
            </div>}
          </article>
        </div>
      </section>

      <section className="pf-home-galeria" aria-labelledby="vista-catalogo">
        <div className="pf-home-galeria-heading">
          <h2 id="vista-catalogo">Un vistazo al catálogo <span aria-hidden="true">✦</span></h2>
          <div className="pf-home-galeria-acciones">
            {galeriaAnimada && (
              <button className="pf-button pf-home-galeria-pausa" type="button" onClick={() => setCatalogoEnPausa(enPausa => !enPausa)}>
                {catalogoEnPausa ? "Reanudar" : "Pausar"}
              </button>
            )}
            <Link className="pf-button pf-primary" to="/catalogo">Ir al catálogo <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        {galeria.length > 0 ? (
          <div className="pf-home-galeria-ventana">
            <div
              className="pf-home-galeria-cinta"
              data-animada={galeriaAnimada}
              data-en-pausa={catalogoEnPausa}
              style={{ "--pf-galeria-duracion": `${Math.max(24, galeria.length * 6)}s` }}
            >
              {(galeriaAnimada ? [false, true] : [false]).map(copia => (
                <ul className="pf-home-galeria-grupo" key={String(copia)} aria-hidden={copia || undefined}>
                  {galeria.map(producto => (
                    <li className="pf-home-galeria-tarjeta" key={producto.id}>
                      <img src={producto.imagen} alt="" loading="lazy" decoding="async" />
                      <span>{producto.titulo}</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        ) : (
          <p role="status">{cargando ? "Cargando catálogo…" : "Por ahora no hay fotos para mostrar aquí."}</p>
        )}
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
