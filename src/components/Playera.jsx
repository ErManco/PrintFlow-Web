import { useRef, useState } from "react";
import Playera3D from "./Playera3D";
import Estampa from "./Estampa";
import { nombreDeCapa } from "./estampados";
import "./Playera.css";

const sinElementos = [];

function Cara({ cara, elementos, activo, seleccionar, mover, contenedor }) {
  const arrastre = useRef(null);

  return (
    <div className={`pf-shirt-face pf-shirt-${cara}`}>
      <div className="pf-shirt-fabric" />
      <div className="pf-shirt-neck" />
      <div className="pf-shirt-print" ref={contenedor}>
        {seleccionar && <div className="pf-print-guide" aria-hidden="true" />}
        {elementos.filter(el => (el.vista || "frente") === cara).map(el => {
          const ancho = `${el.tamano / 3.8}cqw`;
          const contenido = el.tipo === "texto"
            ? <span style={{ color: el.color, fontSize: ancho, fontFamily: el.fuente }}>{el.contenido}</span>
            : el.tipo === "imagen"
              ? <img src={el.url} alt={el.nombre || "Imagen del diseño"} draggable={false} style={{ width: ancho }} />
              : <Estampa elemento={el} style={{ width: ancho }} />;
          const estilo = {
            left: `${el.x}%`, top: `${el.y}%`,
            transform: `translate(-50%, -50%) rotate(${el.rotacion || 0}deg)`,
          };
          const marca = <span className="pf-layer-art" style={{ opacity: (el.opacidad ?? 100) / 100 }}>{contenido}</span>;
          return seleccionar ? (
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
          ) : <div key={el.id} className="pf-shirt-layer" style={estilo}>{marca}</div>;
        })}
      </div>
    </div>
  );
}

export default function Playera({ color, elementos = sinElementos, cara = "frente", modo3D = false, activo, seleccionar, mover,
  anguloInicial = 0, angulo: anguloControlado, cambiarAngulo, controles = false }) {
  const [anguloInterno, setAnguloInterno] = useState(anguloInicial);
  const [nivelZoom, setNivelZoom] = useState(1);
  const angulo = anguloControlado ?? anguloInterno;
  const setAngulo = cambiarAngulo ?? setAnguloInterno;
  const [sinWebGL, setSinWebGL] = useState(false);
  const girando = modo3D && !sinWebGL;
  const arrastre = useRef(null);
  const contenedor = useRef(null);

  return (
    <div className="pf-shirt-preview">
      <div className={`pf-shirt-scene ${girando ? "is-3d" : ""}`}
        onPointerDown={event => {
          if (!girando || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          arrastre.current = { id: event.pointerId, x: event.clientX, angulo };
        }}
        onPointerMove={event => {
          const inicio = arrastre.current;
          if (inicio?.id !== event.pointerId) return;
          setAngulo(((inicio.angulo + (event.clientX - inicio.x) * 1.3) % 360 + 360) % 360);
        }}
        onLostPointerCapture={() => { arrastre.current = null; }}>
        {girando ? (
          <Playera3D color={color} elementos={elementos} angulo={angulo} zoom={[.8, 1, 1.09][nivelZoom]} onUnavailable={setSinWebGL} />
        ) : (
          <div className="pf-shirt-model" style={{ "--shirt": color }}>
            <Cara key={cara} cara={cara} elementos={elementos} activo={activo} contenedor={contenedor}
              seleccionar={seleccionar} mover={mover} />
          </div>
        )}
      </div>
      {girando && (
        <div className="pf-preview-controls">
          <label className="pf-rotation">
            Giro de la playera
            <input type="range" min="0" max="360" value={Math.round(angulo)} onChange={event => setAngulo(Number(event.target.value))} />
          </label>
          {controles && (
            <div className="pf-camera" role="group" aria-label="Encuadre de la playera">
              <button type="button" aria-label="Alejar" disabled={nivelZoom === 0} onClick={() => setNivelZoom(nivelZoom - 1)}>−</button>
              <button type="button" onClick={() => { setNivelZoom(1); setAngulo(cara === "espalda" ? 180 : 0); }}>Centrar</button>
              <button type="button" aria-label="Acercar" disabled={nivelZoom === 2} onClick={() => setNivelZoom(nivelZoom + 1)}>+</button>
            </div>
          )}
        </div>
      )}
      {modo3D && sinWebGL && <p className="pf-rotation" role="status">Vista plana. El navegador no pudo abrir la vista 3D.</p>}
    </div>
  );
}
