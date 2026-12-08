import { useRef, useState } from "react";

const mapas = "https://www.google.com/maps";

export const modalidadesEntrega = {
  envio: "Envío por paquetería",
  entrega_local: "Entrega local",
  recoleccion: "Recolección",
};

export function ElegirEntrega({ valor, cambiar }) {
  return (
    <label className="pf-field">¿Cómo quieres recibir tu pedido?
      <select required value={valor} onChange={event => cambiar(event.target.value)}>
        <option value="" disabled>Selecciona una opción</option>
        <option value="envio">Envío</option>
        <option value="recoleccion">Recolección</option>
      </select>
    </label>
  );
}

export function enlaceValido(valor) {
  try {
    const url = new URL(valor);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const rutas = { "maps.app.goo.gl": /^\/[\w-]+\/?$/, "goo.gl": /^\/maps\//,
      "www.google.com": /^\/maps(?:\/|$)/, "maps.google.com": /^\/maps(?:\/|$)|^\/$/ };
    return rutas[url.hostname]?.test(url.pathname) ? url.href : null;
  } catch {
    return null;
  }
}

export function EnlaceDestino({ url }) {
  const enlace = enlaceValido(url);
  return enlace && <a className="pf-enlace-destino" href={enlace} target="_blank" rel="noreferrer">Abrir ubicación en Google Maps ↗</a>;
}

export default function DestinoEnvio({ codigoPostal, cambiarPostal, ubicacion, cambiarUbicacion, direccion, cambiarDireccion }) {
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState("");
  const enlaceRef = useRef(null);

  function usarUbicacion() {
    if (!navigator.geolocation) {
      setAviso("La ubicación del dispositivo no está disponible. Puedes compartir un punto de Google Maps.");
      return;
    }
    setBuscando(true);
    setAviso("");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const query = `${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}`;
      enlaceRef.current?.setCustomValidity("");
      cambiarUbicacion(`${mapas}/search/?api=1&query=${encodeURIComponent(query)}`);
      setAviso("Ubicación añadida. Abre el enlace para revisar el punto.");
      setBuscando(false);
    }, () => {
      setAviso("No se pudo obtener tu ubicación. Revisa el permiso o comparte un punto de Google Maps.");
      setBuscando(false);
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  return (
    <div className="pf-destino">
      <strong>Ubicación de referencia (opcional)</strong>
      <div className="pf-actions">
        <button type="button" className="pf-button" disabled={buscando} onClick={usarUbicacion}>
          {buscando ? "Buscando ubicación…" : "Usar mi ubicación"}
        </button>
        <a className="pf-button" href={mapas} target="_blank" rel="noreferrer">Elegir en Google Maps ↗</a>
      </div>
      <label className="pf-field">Enlace del punto de entrega (opcional)
        <input ref={enlaceRef} type="url" maxLength={2048} value={ubicacion} onChange={event => {
          const valor = event.target.value.trim();
          event.target.setCustomValidity(valor && !enlaceValido(valor) ? "Pega un enlace de Google Maps obtenido con Compartir." : "");
          cambiarUbicacion(valor);
          setAviso("");
        }} placeholder="https://maps.app.goo.gl/…" />
        <small>Selecciona un punto en Google Maps, pulsa Compartir y pega el enlace aquí.</small>
      </label>
      <EnlaceDestino url={ubicacion} />
      {aviso && <p role="status">{aviso}</p>}
      <label className="pf-field">Dirección de entrega (opcional)
        <input type="text" autoComplete="shipping street-address" maxLength={250} value={direccion}
          onChange={event => cambiarDireccion(event.target.value)} placeholder="Calle, número, colonia y ciudad" />
      </label>
      <label className="pf-field">Código postal (México, opcional)
        <input type="text" inputMode="numeric" autoComplete="shipping postal-code" pattern="[0-9]{5}" maxLength={5}
          value={codigoPostal} onChange={event => cambiarPostal(event.target.value)} />
        <small>El equipo puede verificar la ubicación y acordar contigo la entrega por chat.</small>
      </label>
    </div>
  );
}
