import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

const esperaAutomatica = 3000;
const velocidad = 0.035; // Píxeles por milisegundo.

export default function GaleriaCatalogo({ productos }) {
  const ventanaRef = useRef(null);
  const grupoRef = useRef(null);
  const tieneBucle = productos.length > 1;

  useEffect(() => {
    if (!tieneBucle) return;

    const ventana = ventanaRef.current;
    const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)");
    const escuchas = new AbortController();
    const opciones = { signal: escuchas.signal };
    let temporizador;
    let fotograma;
    let posicionAutomatica = ventana.scrollLeft;
    let puntero;
    let arrastro = false;

    function reprogramar() {
      window.clearTimeout(temporizador);
      window.cancelAnimationFrame(fotograma);
      if (puntero || movimientoReducido.matches) return;

      temporizador = window.setTimeout(() => {
        let tiempoAnterior = performance.now();
        let posicion = ventana.scrollLeft;

        function avanzar(tiempo) {
          const anchoGrupo = grupoRef.current.getBoundingClientRect().width;
          if (anchoGrupo <= 0) return;

          posicion = (posicion + Math.min(tiempo - tiempoAnterior, 40) * velocidad) % anchoGrupo;
          tiempoAnterior = tiempo;
          ventana.scrollLeft = posicion;
          posicionAutomatica = ventana.scrollLeft;
          fotograma = window.requestAnimationFrame(avanzar);
        }

        fotograma = window.requestAnimationFrame(avanzar);
      }, esperaAutomatica);
    }

    function alDesplazar() {
      if (ventana.scrollLeft !== posicionAutomatica) reprogramar();
    }

    function alPresionar(evento) {
      if (!evento.isPrimary || evento.button !== 0) return;
      arrastro = false;
      puntero = { id: evento.pointerId, tipo: evento.pointerType, x: evento.clientX, inicio: ventana.scrollLeft };
      reprogramar();
    }

    function alMover(evento) {
      if (puntero?.id !== evento.pointerId || puntero.tipo !== "mouse") return;
      const distancia = evento.clientX - puntero.x;
      if (!arrastro && Math.abs(distancia) < 6) return;

      if (!arrastro) {
        arrastro = true;
        ventana.setPointerCapture(evento.pointerId);
        ventana.dataset.arrastrando = "true";
      }
      ventana.scrollLeft = puntero.inicio - distancia;
    }

    function alSoltar(evento) {
      if (puntero?.id !== evento.pointerId) return;
      puntero = undefined;
      delete ventana.dataset.arrastrando;
      reprogramar();
    }

    function alHacerClic(evento) {
      if (!arrastro || evento.detail === 0) return;
      evento.preventDefault();
      evento.stopPropagation();
    }

    ventana.addEventListener("scroll", alDesplazar, opciones);
    ventana.addEventListener("wheel", reprogramar, { ...opciones, passive: true });
    ventana.addEventListener("keydown", reprogramar, opciones);
    ventana.addEventListener("focusin", reprogramar, opciones);
    ventana.addEventListener("pointerdown", alPresionar, opciones);
    ventana.addEventListener("pointermove", alMover, opciones);
    ventana.addEventListener("click", alHacerClic, { ...opciones, capture: true });
    window.addEventListener("pointerup", alSoltar, opciones);
    window.addEventListener("pointercancel", alSoltar, opciones);
    ventana.addEventListener("lostpointercapture", alSoltar, opciones);
    movimientoReducido.addEventListener("change", reprogramar, opciones);
    reprogramar();

    return () => {
      escuchas.abort();
      window.clearTimeout(temporizador);
      window.cancelAnimationFrame(fotograma);
      delete ventana.dataset.arrastrando;
    };
  }, [tieneBucle]);

  return (
    <div className="pf-home-galeria-ventana" ref={ventanaRef} role="region" aria-label="Diseños del catálogo" tabIndex={tieneBucle ? 0 : undefined}>
      <div className="pf-home-galeria-cinta" data-animada={tieneBucle}>
        {(tieneBucle ? [false, true] : [false]).map(copia => (
          <ul
            className="pf-home-galeria-grupo"
            key={String(copia)}
            ref={copia ? undefined : grupoRef}
            aria-hidden={copia || undefined}
          >
            {productos.map(producto => (
              <li className="pf-home-galeria-tarjeta" key={producto.id}>
                <Link to={`/producto/${producto.id}`} tabIndex={copia ? -1 : undefined} draggable={false}>
                  <img src={producto.imagen} alt="" loading="lazy" decoding="async" draggable={false} />
                  <span>{producto.titulo}</span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
