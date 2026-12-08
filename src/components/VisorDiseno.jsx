import Playera from "./Playera";
import LienzoEstampado from "./LienzoEstampado";
import { urlImagenChatPedido } from "../lib/supabase";

export const IconoOjo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12C23 12 19 20 12 20C5 20 1 12 1 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" fill="currentColor"/>
  </svg>
);

export default function VisorDiseno({ config, onClose }) {
  if (!config) return null;

  const elementos = config.elementos || [];
  const continuo = Boolean(config.corte || elementos.some(el => el.superficie));
  const caras = ["frente", "espalda"].filter(cara =>
    elementos.some(el => (el.vista || "frente") === cara)
  );

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="titulo-diseno"
        onClick={event => event.stopPropagation()} style={{ maxWidth: "800px", padding: "2rem" }}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar visor del diseño">×</button>
        <h2 id="titulo-diseno" style={{ textAlign: "center", marginBottom: "1rem" }}>{config.propuestaDisenoPath ? "Diseño vigente de la cotización" : "Diseño de la playera"}</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
          {config.propuestaDisenoPath ? (
            <img src={urlImagenChatPedido(config.propuestaDisenoPath)} alt="Diseño aprobado por el cliente" style={{ maxWidth: "100%", maxHeight: "70vh", objectFit: "contain", margin: "auto" }} />
          ) : continuo ? (
            <Playera color={config.colorPlayera || "#ffffff"} elementos={elementos} corte={config.corte} modo3D controles
              alternativa={<LienzoEstampado color={config.colorPlayera} corte={config.corte} elementos={elementos} />} />
          ) : (caras.length ? caras : ["frente"]).map(cara => (
            <section key={cara} style={{ flex: "1 1 200px", textAlign: "center", background: "#f5f2ff", borderRadius: "12px" }}>
              <h3 style={{ paddingTop: ".75rem" }}>{cara === "frente" ? "Frente" : "Espalda"}</h3>
              <Playera color={config.colorPlayera || "#ffffff"} elementos={elementos} cara={cara} />
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
