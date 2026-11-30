import { useState } from "react";
import { supabase } from "../lib/supabase"; 

const PASOS = [
  { id: "Pendiente", label: "Pedido recibido", icon: "📦" },
  { id: "En proceso", label: "En preparación", icon: "🎨" },
  { id: "Enviado", label: "En camino", icon: "🚚" },
  { id: "Entregado", label: "Entregado", icon: "✅" }
];

function PedidoDetalleAdmin({ pedido, onClose, onUpdateStatus }) {
  const [precioCotizacion, setPrecioCotizacion] = useState("");
  const [guardandoPrecio, setGuardandoPrecio] = useState(false);

  const indiceActual = PASOS.findIndex(p => p.id === pedido.estado);
  const pasoActualIndex = indiceActual !== -1 ? indiceActual : 0;
  
  // Detectamos si es una cotización
  const esCotizacion = pedido.pago_estado === "revision_cotizacion" || pedido.pago_estado === "cotizacion";
  
  // Buscamos el item personalizado para sacar la configuración
  const itemPersonalizado = pedido.items?.find(i => i.es_personalizado);
  const config = itemPersonalizado?.configuracion;

  const handleAsignarPrecio = async () => {
    const precioNum = parseFloat(precioCotizacion);
    if (isNaN(precioNum) || precioNum <= 0) {
      return alert("Ingresa un precio válido mayor a 0.");
    }

    setGuardandoPrecio(true);
    try {
      // Actualizamos el total y pasamos a "cotizacion_enviada" (para que el cliente acepte)
      const { error } = await supabase
        .from("pedidos")
        .update({ 
          total: precioNum, 
          pago_estado: "cotizacion_enviada", // <-- Nuevo estado
          estado: "Pendiente" 
        })
        .eq("id", pedido.id);

      if (error) throw error;
      
      alert(`Cotización de $${precioNum.toFixed(2)} MXN enviada al cliente.`);
      onClose(); 
      window.location.reload();
    } catch (error) {
      console.error(error);
      alert("Error al guardar el precio.");
    } finally {
      setGuardandoPrecio(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content seguimiento-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>

        <div className="seguimiento-header">
          <h2>Pedido #{pedido.id}</h2>
          <p>Cliente: <strong>{pedido.cliente}</strong> | Total: <strong>{pedido.total}</strong></p>
        </div>

        {/* --- SECCIÓN DE COTIZACIÓN --- */}
        {esCotizacion && (
          <div style={{ background: "#fffbeb", padding: "1.5rem", borderRadius: "12px", border: "1px solid #f59e0b", marginBottom: "2rem" }}>
            <h3 style={{ color: "#92400e", marginBottom: "0.5rem" }}>⚠️ Diseño Pendiente de Cotización</h3>
            <p style={{ fontSize: "0.9rem", color: "#b45309", marginBottom: "1rem" }}>
              Revisa el diseño del cliente y asigna un precio final.
            </p>
            
            {/* PREVISUALIZACIÓN DEL DISEÑO */}
            {config ? (
              <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", background: "white", padding: "1rem", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: "0.8rem", fontWeight: "bold", color: "#6b7280", marginBottom: "0.5rem" }}>Frente</p>
                  <div style={{ position: "relative", width: "100%", aspectRatio: "1", background: "#f3f4f6", borderRadius: "8px", overflow: "hidden" }}>
                    <svg viewBox="0 0 24 24" style={{ position: "absolute", width: "100%", height: "100%", fill: config.colorPlayera }}>
                      <path d="M20.38,6.29L16.5,4H7.5L3.62,6.29A1.5,1.5,0,0,0,3,7.59V11a1.5,1.5,0,0,0,1.5,1.5H6v8.5A1.5,1.5,0,0,0,7.5,22.5h9a1.5,1.5,0,0,0,1.5-1.5v-8.5h1.5A1.5,1.5,0,0,0,21,11V7.59A1.5,1.5,0,0,0,20.38,6.29ZM15,3a3,3,0,0,1-6,0Z" />
                    </svg>
                    {config.elementos?.filter(e => e.vista === "frente").map(el => (
                      <div key={el.id} style={{ position: "absolute", left: `${el.x}%`, top: `${el.y}%`, transform: "translate(-50%, -50%)" }}>
                        {el.tipo === "texto" ? (
                          <p style={{ color: el.color, fontSize: `${el.tamano / 2}px`, fontFamily: el.fuente, fontWeight: "bold", margin: 0, textTransform: "uppercase" }}>{el.contenido}</p>
                        ) : (
                          <img src={el.url} alt="img" style={{ width: `${el.tamano / 2}px` }} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                {config.elementos?.some(e => e.vista === "espalda") && (
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: "0.8rem", fontWeight: "bold", color: "#6b7280", marginBottom: "0.5rem" }}>Espalda</p>
                    <div style={{ position: "relative", width: "100%", aspectRatio: "1", background: "#f3f4f6", borderRadius: "8px", overflow: "hidden" }}>
                      <svg viewBox="0 0 24 24" style={{ position: "absolute", width: "100%", height: "100%", fill: config.colorPlayera }}>
                        <path d="M20.38,6.29L16.5,4H7.5L3.62,6.29A1.5,1.5,0,0,0,3,7.59V11a1.5,1.5,0,0,0,1.5,1.5H6v8.5A1.5,1.5,0,0,0,7.5,22.5h9a1.5,1.5,0,0,0,1.5-1.5v-8.5h1.5A1.5,1.5,0,0,0,21,11V7.59A1.5,1.5,0,0,0,20.38,6.29ZM15,3a3,3,0,0,1-6,0Z" />
                      </svg>
                      {config.elementos?.filter(e => e.vista === "espalda").map(el => (
                        <div key={el.id} style={{ position: "absolute", left: `${el.x}%`, top: `${el.y}%`, transform: "translate(-50%, -50%)" }}>
                          {el.tipo === "texto" ? (
                            <p style={{ color: el.color, fontSize: `${el.tamano / 2}px`, fontFamily: el.fuente, fontWeight: "bold", margin: 0, textTransform: "uppercase" }}>{el.contenido}</p>
                          ) : (
                            <img src={el.url} alt="img" style={{ width: `${el.tamano / 2}px` }} />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: "0.85rem", fontStyle: "italic" }}>No se encontró la previsualización del diseño.</p>
            )}

            <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#92400e" }}>Precio final (MXN)</label>
                <input 
                  type="number" 
                  placeholder="Ej. 450" 
                  value={precioCotizacion}
                  onChange={(e) => setPrecioCotizacion(e.target.value)}
                  style={{ width: "100%", padding: "0.75rem", borderRadius: "8px", border: "1px solid #d1d5db", marginTop: "0.25rem" }}
                />
              </div>
              <button 
                onClick={handleAsignarPrecio}
                disabled={guardandoPrecio}
                style={{ padding: "0.75rem 1.5rem", background: "#f59e0b", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", alignSelf: "flex-end" }}
              >
                {guardandoPrecio ? "Guardando..." : "Enviar Cotización"}
              </button>
            </div>
          </div>
        )}

        {/* LÍNEA DE TIEMPO Y BOTONES DE ESTADO (Igual que antes) */}
        <div className="timeline-container">
          <div className="timeline-track">
            <div className="timeline-progress" style={{ width: `${(pasoActualIndex / (PASOS.length - 1)) * 100}%` }}></div>
            {PASOS.map((paso, index) => {
              const completado = index <= pasoActualIndex;
              const activo = index === pasoActualIndex;
              return (
                <div key={paso.id} className={`timeline-step ${completado ? 'completado' : ''} ${activo ? 'activo' : ''}`}>
                  <div className="step-icon">{completado ? paso.icon : <div className="step-dot"></div>}</div>
                  <span className="step-label">{paso.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="actualizar-estado-section">
          <h3>Actualizar estado del pedido</h3>
          <div className="estado-buttons">
            {PASOS.map((paso) => (
              <button
                key={paso.id}
                className={`btn-estado ${pedido.estado === paso.id ? 'current' : ''}`}
                onClick={() => onUpdateStatus(pedido.id, paso.id)}
                disabled={pedido.estado === paso.id || esCotizacion}
              >
                {paso.label}
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

export default PedidoDetalleAdmin;