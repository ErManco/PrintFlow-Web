import { useRef, useState } from "react";
import "./Playera.css";

const caras = ["frente", "espalda"];

function Cara({ cara, elementos, activo, seleccionar, mover, contenedor }) {
  const arrastre = useRef(null);

  return (
    <div className={`pf-shirt-face pf-shirt-${cara}`}>
      <div className="pf-shirt-fabric" />
      <div className="pf-shirt-neck" />
      <div className="pf-shirt-print" ref={contenedor}>
        {elementos.filter(el => (el.vista || "frente") === cara).map(el => {
          const contenido = el.tipo === "texto"
            ? <span style={{ color: el.color, fontSize: `${el.tamano / 3.8}cqw`, fontFamily: el.fuente }}>{el.contenido}</span>
            : <img src={el.url} alt={el.nombre || "Imagen del diseño"} draggable={false} style={{ width: `${el.tamano / 3.8}cqw` }} />;
          const estilo = { left: `${el.x}%`, top: `${el.y}%` };
          return seleccionar ? (
            <button key={el.id} type="button" className="pf-shirt-layer" style={estilo}
              aria-pressed={activo === el.id}
              onClick={() => seleccionar(el.id)}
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
              {contenido}
            </button>
          ) : <div key={el.id} className="pf-shirt-layer" style={estilo}>{contenido}</div>;
        })}
      </div>
    </div>
  );
}

export default function Playera({ color, elementos = [], cara = "frente", modo3D = false, activo, seleccionar, mover, anguloInicial = 0 }) {
  const [angulo, setAngulo] = useState(anguloInicial);
  const arrastre = useRef(null);
  const contenedor = useRef(null);

  return (
    <div className="pf-shirt-preview">
      <div className={`pf-shirt-scene ${modo3D ? "is-3d" : ""}`}
        onPointerDown={event => {
          if (!modo3D || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          arrastre.current = { id: event.pointerId, x: event.clientX, angulo };
        }}
        onPointerMove={event => {
          const inicio = arrastre.current;
          if (inicio?.id !== event.pointerId) return;
          setAngulo(((inicio.angulo + (event.clientX - inicio.x) * 1.3) % 360 + 360) % 360);
        }}
        onLostPointerCapture={() => { arrastre.current = null; }}>
        <div className="pf-shirt-model" style={{ "--shirt": color, "--turn": `${modo3D ? angulo : 0}deg` }}>
          {modo3D && [-7, -5, -3, -1, 1, 3, 5, 7].map(depth => (
            <div key={depth} className="pf-shirt-fabric pf-shirt-depth" style={{ transform: `translateZ(${depth}px)` }} />
          ))}
          {(modo3D ? caras : [cara]).map(lado => (
            <Cara key={lado} cara={lado} elementos={elementos} activo={activo} contenedor={contenedor}
              seleccionar={modo3D ? undefined : seleccionar} mover={mover} />
          ))}
        </div>
      </div>
      {modo3D && (
        <label className="pf-rotation">
          Giro de la playera
          <input type="range" min="0" max="360" value={Math.round(angulo)} onChange={event => setAngulo(Number(event.target.value))} />
        </label>
      )}
    </div>
  );
}
