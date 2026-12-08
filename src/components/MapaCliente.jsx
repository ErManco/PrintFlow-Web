import { useId } from "react";
import { Link } from "react-router-dom";
import "./MapaCliente.css";

export default function MapaCliente({ titulo, puntos }) {
  const id = useId();
  return (
    <section className="pf-client-map" aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      <ol>
        {puntos.map(({ nombre, detalle, ruta, accion, actual }) => (
          <li key={nombre} aria-current={actual ? "step" : undefined}>
            <strong>{nombre}</strong>
            {detalle && <p>{detalle}</p>}
            {ruta && (ruta.startsWith("#") || ruta.startsWith("tel:") || ruta.startsWith("mailto:")
              ? <a href={ruta}>{accion} <span aria-hidden="true">↗</span></a>
              : <Link to={ruta}>{accion} <span aria-hidden="true">↗</span></Link>)}
          </li>
        ))}
      </ol>
    </section>
  );
}
