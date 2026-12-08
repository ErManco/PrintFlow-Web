import { useEffect, useRef, useState } from "react";
import Playera3D, { capaEnPunto } from "./Playera3D";
import Estampa from "./Estampa";
import { esPatronCompleto, nombreDeCapa } from "./estampados";
import { puntoEstampado } from "./puntoEstampado";
import { cargarModelo, esModeloImportado } from "./modelosImportados";
import { superficies } from "./superficies";
import "./Playera.css";

const sinElementos = [];

export function CapasPlayera({ cara, elementos, activo, seleccionar, mover, mapa = false }) {
  const arrastre = useRef(null);
  const contenedor = useRef(null);
  const proporcion = mapa ? superficies.find(zona => zona.id === cara)?.proporcionHorizontal || 1 : 1;

  return (
    <div className={`pf-shirt-face pf-shirt-${cara}`}>
      {!mapa && <><div className="pf-shirt-fabric" /><div className="pf-shirt-neck" /></>}
      <div className="pf-shirt-print" ref={contenedor}>
        {!mapa && seleccionar && <div className="pf-print-guide" aria-hidden="true" />}
        {(mapa ? elementos.flatMap(el => [
          { ...el, x: el.x - 100, repeticion: -1 }, el, { ...el, x: el.x + 100, repeticion: 1 },
        ]) : elementos).map(el => {
          const ancho = mapa ? `${el.tamano / 380 * (cara === "cuerpo" ? 37.5 : 50)}cqw` : `${el.tamano / 3.8}cqw`;
          const contenido = el.tipo === "texto"
            ? <span style={{ color: el.color, fontSize: ancho, fontFamily: el.fuente }}>{el.contenido}</span>
            : el.tipo === "imagen"
              ? <img src={el.url} alt={el.nombre || "Imagen del diseño"} draggable={false} style={{ width: ancho }} />
              : <Estampa elemento={el} style={{ width: ancho }} />;
          const estilo = {
            left: `${el.x}%`, top: `${el.y}%`,
            transform: `translate(-50%, -50%) scaleX(${proporcion}) rotate(${el.rotacion || 0}deg)`,
          };
          const marca = <span className="pf-layer-art" style={{ opacity: (el.opacidad ?? 100) / 100 }}>{contenido}</span>;
          return seleccionar && !el.repeticion ? (
            <button key={el.id} type="button" className="pf-shirt-layer" style={estilo}
              aria-label={nombreDeCapa(el)} aria-pressed={activo === el.id}
              onClick={() => seleccionar(el.id)}
              onKeyDown={event => {
                const desplazamiento = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
                if (!desplazamiento || !mover) return;
                event.preventDefault();
                const distancia = event.shiftKey ? 5 : 1;
                seleccionar(el.id);
                mover(el.id, el.x + desplazamiento[0] * distancia, el.y + desplazamiento[1] * distancia);
              }}
              onPointerDown={event => {
                if (event.button !== 0) return;
                seleccionar(el.id);
                event.currentTarget.setPointerCapture(event.pointerId);
                arrastre.current = { id: event.pointerId, x: event.clientX, y: event.clientY, capaX: el.x, capaY: el.y };
              }}
              onPointerMove={event => {
                const inicio = arrastre.current;
                const rect = contenedor.current?.getBoundingClientRect();
                if (inicio?.id !== event.pointerId || !rect?.width) return;
                mover(el.id, inicio.capaX + (event.clientX - inicio.x) / rect.width * 100,
                  inicio.capaY + (event.clientY - inicio.y) / rect.height * 100);
              }}
              onLostPointerCapture={() => { arrastre.current = null; }}>
              {marca}
            </button>
          ) : <div key={el.repeticion ? `${el.id}:${el.repeticion}` : el.id}
            className="pf-shirt-layer" aria-hidden={el.repeticion ? true : undefined}
            style={el.repeticion ? { ...estilo, pointerEvents: "none" } : estilo}>{marca}</div>;
        })}
      </div>
    </div>
  );
}

export default function Playera({ color, elementos = sinElementos, cara = "frente", modo3D = false, activo, seleccionar, mover,
  anguloInicial = 0, angulo: anguloControlado, cambiarAngulo, controles = false, corte, alternativa, colocarEnPrenda,
  seleccionarEnPrenda, moverEnPrenda, giroAutomatico = false }) {
  const [anguloInterno, setAnguloInterno] = useState(anguloInicial);
  const [nivelZoom, setNivelZoom] = useState(1);
  const zoom = [.8, 1, 1.09][nivelZoom];
  const angulo = anguloControlado ?? anguloInterno;
  const setAngulo = cambiarAngulo ?? setAnguloInterno;
  const [sinWebGL, setSinWebGL] = useState(false);
  const [cargaModelo, setCargaModelo] = useState(null);
  const requiereModelo = modo3D && esModeloImportado(corte);
  const cargaActual = requiereModelo && cargaModelo?.corte === corte ? cargaModelo : null;
  const modelo = cargaActual?.modelo;
  const falloModelo = cargaActual?.error;
  const cargandoModelo = requiereModelo && !cargaActual && !sinWebGL;
  const girando = modo3D && !sinWebGL && !falloModelo && !cargandoModelo;
  const arrastre = useRef(null);
  const [imagenes] = useState(() => new Map());
  const [giroPausado, setGiroPausado] = useState(false);
  const [movimientoReducido, setMovimientoReducido] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (!giroAutomatico) return;
    const preferencia = matchMedia("(prefers-reduced-motion: reduce)");
    const cambiarPreferencia = event => setMovimientoReducido(event.matches);
    preferencia.addEventListener("change", cambiarPreferencia);
    return () => preferencia.removeEventListener("change", cambiarPreferencia);
  }, [giroAutomatico]);

  useEffect(() => {
    if (!giroAutomatico || !girando || giroPausado || movimientoReducido) return;
    let anterior;
    let frame;
    function girar(ahora) {
      if (anterior !== undefined) {
        const avance = Math.min(ahora - anterior, 50) * .018;
        setAnguloInterno(valor => (valor + avance) % 360);
      }
      anterior = ahora;
      frame = requestAnimationFrame(girar);
    }
    frame = requestAnimationFrame(girar);
    return () => cancelAnimationFrame(frame);
  }, [giroAutomatico, girando, giroPausado, movimientoReducido]);

  useEffect(() => {
    if (!requiereModelo || sinWebGL) return;
    let vigente = true;
    cargarModelo(corte).then(
      modelo => { if (vigente) setCargaModelo({ corte, modelo }); },
      () => { if (vigente) setCargaModelo({ corte, error: true }); },
    );
    return () => { vigente = false; };
  }, [corte, requiereModelo, sinWebGL]);

  const mensajeAlternativa = falloModelo ? "No se pudo cargar el modelo de la camiseta." : "El navegador no pudo abrir la prenda 3D.";
  if (modo3D && (sinWebGL || falloModelo) && alternativa) {
    return <><p role="status">{mensajeAlternativa} Puedes seguir editando en el mapa de impresión.</p>{alternativa}</>;
  }

  function puntoDelPuntero(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = 2 * (event.clientX - rect.left) / rect.width - 1;
    const y = 1 - 2 * (event.clientY - rect.top) / rect.height;
    return puntoEstampado(corte, angulo, zoom, rect.width / rect.height, x, y, modelo);
  }

  return (
    <div className="pf-shirt-preview">
      <div className={`pf-shirt-scene ${girando ? "is-3d" : ""}`} data-colocando={Boolean(colocarEnPrenda)}
        data-editando={Boolean(moverEnPrenda && elementos.some(capa => !esPatronCompleto(capa)))}
        onClick={event => {
          if (!girando || !colocarEnPrenda) return;
          const punto = puntoDelPuntero(event);
          if (punto) colocarEnPrenda(punto);
        }}
        onPointerDown={event => {
          if (!girando || colocarEnPrenda || event.button !== 0 || arrastre.current) return;
          if (moverEnPrenda) {
            const punto = puntoDelPuntero(event);
            const capa = punto && capaEnPunto(elementos, punto, imagenes);
            if (!capa) return;
            seleccionarEnPrenda(capa.id, capa.superficie);
            arrastre.current = { id: event.pointerId, capaId: capa.id, superficie: punto.superficie, dx: capa.x - punto.x, dy: capa.y - punto.y };
          } else {
            if (giroAutomatico) setGiroPausado(true);
            arrastre.current = { id: event.pointerId, x: event.clientX, angulo };
          }
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const inicio = arrastre.current;
          if (inicio?.id !== event.pointerId) return;
          if (inicio.capaId) {
            const punto = puntoDelPuntero(event);
            if (!punto) return;
            if (punto.superficie !== inicio.superficie) {
              Object.assign(inicio, { superficie: punto.superficie, dx: 0, dy: 0 });
            }
            moverEnPrenda(inicio.capaId, punto.superficie, punto.x + inicio.dx, punto.y + inicio.dy);
            return;
          }
          setAngulo(((inicio.angulo + (event.clientX - inicio.x) * 1.3) % 360 + 360) % 360);
        }}
        onLostPointerCapture={() => { arrastre.current = null; }}>
        {cargandoModelo ? <p className="pf-garment-loading" role="status">Cargando la camiseta…</p> : girando ? (
          <Playera3D color={color} elementos={elementos} angulo={angulo} zoom={zoom} corte={corte} modelo={modelo} onUnavailable={setSinWebGL} imagenes={imagenes} />
        ) : (
          <div className="pf-shirt-model" style={{ "--shirt": color }}>
            <CapasPlayera key={cara} cara={cara} elementos={elementos.filter(el => (el.vista || "frente") === cara)} activo={activo}
              seleccionar={seleccionar} mover={mover} />
          </div>
        )}
      </div>
      {girando && (
        <div className="pf-preview-controls">
          <label className="pf-rotation">
            Giro de la playera
            <input type="range" min="0" max="360" value={Math.round(angulo)} onChange={event => {
              if (giroAutomatico) setGiroPausado(true);
              setAngulo(Number(event.target.value));
            }} />
          </label>
          {giroAutomatico && !movimientoReducido && <button type="button" className="pf-button" onClick={() => setGiroPausado(pausa => !pausa)}>
            {giroPausado ? "Reanudar giro" : "Pausar giro"}
          </button>}
          {controles && (
            <div className="pf-camera" role="group" aria-label="Encuadre de la playera">
              <button type="button" aria-label="Alejar" disabled={nivelZoom === 0} onClick={() => setNivelZoom(nivelZoom - 1)}>−</button>
              <button type="button" onClick={() => { setNivelZoom(1); setAngulo(cara === "espalda" ? 180 : 0); }}>Centrar</button>
              <button type="button" aria-label="Acercar" disabled={nivelZoom === 2} onClick={() => setNivelZoom(nivelZoom + 1)}>+</button>
            </div>
          )}
        </div>
      )}
      {modo3D && (sinWebGL || falloModelo) && <p className="pf-rotation" role="status">Vista plana. {mensajeAlternativa}</p>}
    </div>
  );
}
