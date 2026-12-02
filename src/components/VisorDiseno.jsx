// src/components/VisorDiseno.jsx

// Ícono SVG del ojo
export const IconoOjo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12C23 12 19 20 12 20C5 20 1 12 1 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" fill="currentColor"/>
  </svg>
);

function VisorDiseno({ config, onClose }) {
  if (!config) return null;

  const renderizarPlayera = (vista) => {
    const elementosFiltrados = config.elementos?.filter(e => e.vista === vista) || [];
    if (elementosFiltrados.length === 0) return null;

    return (
      <div style={{ flex: 1 }}>
        <p style={{ textAlign: "center", fontWeight: "bold", color: "#6b7280", marginBottom: "0.5rem", textTransform: "capitalize" }}>
          {vista}
        </p>
        <div style={{ position: "relative", width: "100%", aspectRatio: "1", background: "#f3f4f6", borderRadius: "12px", overflow: "hidden" }}>
          <svg viewBox="0 0 24 24" style={{ position: "absolute", width: "100%", height: "100%", fill: config.colorPlayera }}>
            <path d="M20.38,6.29L16.5,4H7.5L3.62,6.29A1.5,1.5,0,0,0,3,7.59V11a1.5,1.5,0,0,0,1.5,1.5H6v8.5A1.5,1.5,0,0,0,7.5,22.5h9a1.5,1.5,0,0,0,1.5-1.5v-8.5h1.5A1.5,1.5,0,0,0,21,11V7.59A1.5,1.5,0,0,0,20.38,6.29ZM15,3a3,3,0,0,1-6,0Z" />
          </svg>
          {elementosFiltrados.map(el => (
            <div key={el.id} style={{ position: "absolute", left: `${el.x}%`, top: `${el.y}%`, transform: "translate(-50%, -50%)", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
              {el.tipo === "texto" ? (
                <p style={{ color: el.color, fontSize: `${el.tamano}px`, fontFamily: el.fuente, fontWeight: "bold", margin: 0, textTransform: "uppercase", textShadow: "1px 1px 2px rgba(0,0,0,0.3)", whiteSpace: "nowrap" }}>
                  {el.contenido}
                </p>
              ) : (
                <img src={el.url} alt="capa" style={{ width: `${el.tamano}px`, pointerEvents: "none" }} />
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "800px", padding: "2rem" }}>
        <button className="modal-close" onClick={onClose} style={{ fontSize: "1.5rem" }}>×</button>
        <h2 style={{ textAlign: "center", marginBottom: "1.5rem", color: "#111827" }}>Diseño de la Playera</h2>
        
        <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
          {renderizarPlayera("frente")}
          {renderizarPlayera("espalda")}
        </div>
      </div>
    </div>
  );
}

export default VisorDiseno;