import { useId } from "react";
import { Link } from "react-router-dom";
import "./MapaCliente.css";

const flechas = {
  1: [["M300 4C334 18 280 36 300 56", "m286 51 14 6 3-14"]],
  2: [
    ["M285 4C275 31 202 19 150 56", "m151 42-2 15 15-3"],
    ["M315 4C325 31 398 19 450 56", "m449 42 2 15-15-3"],
  ],
  3: [
    ["M280 4C257 39 158 16 100 56", "m100 43-2 14 15-2"],
    ["M300 4C309 21 289 33 300 56", "m288 50 12 7 8-11"],
    ["M320 4C343 39 442 16 500 56", "m500 43 2 14-15-2"],
  ],
};

export default function MapaCliente({ titulo, puntos }) {
  const id = useId();
  return (
    <section className="pf-client-map" data-ramas={puntos.length} aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      {flechas[puntos.length] && <svg className="pf-client-map-arrows" viewBox="0 0 600 60"
        preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {flechas[puntos.length].map(([trazo, punta], i) => (
          <g className={`pf-branch pf-branch-${i + 1}`} key={trazo}>
            <path className="pf-branch-line" d={trazo} />
            <path d={punta} />
          </g>
        ))}
      </svg>}
      <ol>
        {puntos.map(({ nombre, detalle, ruta, accion, actual }) => {
          const contenido = <>
            <strong>{nombre}</strong>
            {detalle && <p>{detalle}</p>}
            {ruta && <span className="pf-node-action">{accion} <span aria-hidden="true">↗</span></span>}
          </>;
          return (
            <li key={nombre} aria-current={actual ? "step" : undefined}>
              {!ruta ? <div className="pf-map-node">{contenido}</div>
                : /^(#|tel:|mailto:)/.test(ruta)
                  ? <a className="pf-map-node" href={ruta}>{contenido}</a>
                  : <Link className="pf-map-node" to={ruta}>{contenido}</Link>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
