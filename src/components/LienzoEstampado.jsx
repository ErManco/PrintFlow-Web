import { CapasPlayera } from "./Playera";
import { superficies } from "./superficies";
import Estampa from "./Estampa";
import { esPatronCompleto } from "./estampados";

export default function LienzoEstampado({ corte, color, elementos, zona, activo, cambiarZona, seleccionar, mover, colocar }) {
  const paneles = corte === "sin-mangas" ? superficies.slice(0, 1) : superficies;
  const fondo = elementos.find(esPatronCompleto);
  return (
    <div className="pf-wrap-map" style={{ "--garment-color": color }}>
      {paneles.map(superficie => {
        const { id, nombre } = superficie;
        return (
        <div className="pf-wrap-zone" key={id} data-zona={id} data-activa={id === zona}>
          {cambiarZona ? (
            <button type="button" aria-pressed={id === zona} className="pf-zone-name" onClick={() => cambiarZona(id)}>{nombre}</button>
          ) : <strong className="pf-zone-name">{nombre}</strong>}
          <div className="pf-zone-stage" onClick={event => {
            if (!colocar || event.target.closest(".pf-shirt-layer")) return;
            const rect = event.currentTarget.getBoundingClientRect();
            colocar(id, (event.clientX - rect.left) / rect.width * 100, (event.clientY - rect.top) / rect.height * 100);
          }}>
            {id === "cuerpo" && <div className="pf-wrap-markers" aria-hidden="true"><span>Costado</span><span>Centro del pecho</span><span>Costado</span></div>}
            {fondo && <Estampa elemento={fondo} superficie={superficie} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />}
            <CapasPlayera mapa cara={id} elementos={elementos.filter(el => el.superficie === id && !esPatronCompleto(el))}
              activo={activo} seleccionar={seleccionar} mover={mover} />
          </div>
        </div>
      ); })}
    </div>
  );
}
