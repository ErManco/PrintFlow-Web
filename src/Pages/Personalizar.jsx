import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { usePedidos } from "../context/PedidosContext";

function Personalizar() {
  const { user } = useAuth();
  const { recargarPedidos } = usePedidos(); // Para actualizar el contexto de pedidos
  const navigate = useNavigate();

  // Estados del editor
  const [colorPlayera, setColorPlayera] = useState("#ffffff");
  const [vistaActual, setVistaActual] = useState("frente");
  const [elementos, setElementos] = useState([]); 
  const [idActivo, setIdActivo] = useState(null); 
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false); // Pantalla de éxito
  
  const contenedorRef = useRef(null);
  const dragInfo = useRef({ isDragging: false, offsetX: 0, offsetY: 0 });

  // --- FUNCIONES DE ELEMENTOS (Iguales) ---
  const agregarTexto = () => {
    const nuevo = { id: Date.now(), tipo: "texto", contenido: "Nuevo Texto", color: "#1f2937", tamano: 24, fuente: "Arial", x: 50, y: 40, vista: vistaActual };
    setElementos([...elementos, nuevo]);
    setIdActivo(nuevo.id);
  };

  const agregarImagen = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const nuevo = { id: Date.now(), tipo: "imagen", url: reader.result, x: 50, y: 40, tamano: 120, vista: vistaActual };
        setElementos([...elementos, nuevo]);
        setIdActivo(nuevo.id);
      };
      reader.readAsDataURL(file);
    }
  };

  const eliminarElemento = (id) => {
    setElementos(elementos.filter(el => el.id !== id));
    if (idActivo === id) setIdActivo(null);
  };

  const actualizarElementoActivo = (cambios) => {
    setElementos(elementos.map(el => el.id === idActivo ? { ...el, ...cambios } : el));
  };

  const elementoActivo = elementos.find(el => el.id === idActivo);

  // --- ARRASTRE ---
  const handleMouseDown = (e, id) => {
    const rect = e.currentTarget.getBoundingClientRect();
    dragInfo.current = { isDragging: true, offsetX: (e.clientX - rect.left) / rect.width, offsetY: (e.clientY - rect.top) / rect.height };
    setIdActivo(id);
  };

  const handleMouseMove = (e) => {
    if (!dragInfo.current.isDragging || !contenedorRef.current) return;
    const rectPadre = contenedorRef.current.getBoundingClientRect();
    let x = ((e.clientX - rectPadre.left) / rectPadre.width) * 100;
    let y = ((e.clientY - rectPadre.top) / rectPadre.height) * 100;
    x -= dragInfo.current.offsetX * 10; 
    y -= dragInfo.current.offsetY * 10;
    x = Math.max(10, Math.min(90, x));
    y = Math.max(10, Math.min(90, y));
    actualizarElementoActivo({ x, y });
  };

  const handleMouseUp = () => { dragInfo.current.isDragging = false; };

  // --- ENVIAR SOLICITUD DE COTIZACIÓN (NUEVO FLUJO) ---
  const handleSolicitarCotizacion = async () => {
    if (!user) return alert("Inicia sesión para enviar tu diseño.");
    if (elementos.length === 0) return alert("Agrega al menos un elemento a tu diseño.");

    setEnviando(true);
    try {
      // 1. Creamos el pedido directamente como "Revisión de Cotización"
      const { data: nuevoPedido, error: errPedido } = await supabase
        .from("pedidos")
        .insert([{
          cliente_id: user.id,
          total: 0, // Total desconocido por ahora
          estado: "Pendiente", 
          pago_estado: "revision_cotizacion", // <-- Nuevo estado
          pago_metodo: "cotizacion"
        }])
        .select()
        .single();

      if (errPedido) throw errPedido;

      // 2. Guardamos los elementos del diseño como un item del pedido
      const { error: errItem } = await supabase
        .from("pedido_items")
        .insert([{
          pedido_id: nuevoPedido.id,
          titulo: "Playera Personalizada (Solicitud)",
          precio: 0,
          cantidad: 1,
          talla: "M",
          es_personalizado: true,
          configuracion: { colorPlayera, elementos }
        }]);

      if (errItem) throw errItem;

      // 3. Recargamos los pedidos y mostramos la pantalla de éxito
      recargarPedidos();
      setEnviado(true);
    } catch (error) {
      console.error(error);
      alert("Hubo un error al enviar tu diseño. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  const elementosVisibles = elementos.filter(el => el.vista === vistaActual);

  // --- PANTALLA DE ÉXITO ---
  if (enviado) {
    return (
      <main style={{ maxWidth: "600px", margin: "4rem auto", padding: "2rem", textAlign: "center", background: "white", borderRadius: "24px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
        <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>🎨</div>
        <h1 style={{ fontSize: "2rem", marginBottom: "1rem", color: "#111827" }}>¡Diseño enviado a revisión!</h1>
        <p style={{ fontSize: "1.1rem", color: "#4b5563", lineHeight: "1.6", marginBottom: "2rem" }}>
          Tu diseño ha sido recibido con éxito. Un diseñador de PrintFlow está revisando tu arte para verificar la calidad de impresión y preparar tu cotización.
        </p>
        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "1.5rem", borderRadius: "12px", marginBottom: "2rem", color: "#166534", textAlign: "left" }}>
          <h3 style={{ marginBottom: "0.5rem", fontSize: "1rem" }}>⏱️ ¿Qué sigue?</h3>
          <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "0.95rem", lineHeight: "1.5" }}>
            <li>Revisaremos tu diseño en un lapso de <strong>24 a 48 horas</strong>.</li>
            <li>Te enviaremos una propuesta con el costo final.</li>
            <li>Podrás aprobarla y pagarla desde tu apartado de "Mis Pedidos".</li>
          </ul>
        </div>
        <button 
          onClick={() => navigate("/mis-pedidos")}
          style={{ padding: "1rem 2rem", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", fontSize: "1rem", fontWeight: "bold", cursor: "pointer" }}
        >
          Ir a Mis Pedidos
        </button>
      </main>
    );
  }

  // --- EDITOR (Igual que antes) ---
  return (
    <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "1rem", display: "grid", gridTemplateColumns: "300px 1fr", gap: "2rem", minHeight: "75vh" }}>
      
      {/* BARRA LATERAL IZQUIERDA */}
      <div style={{ background: "white", padding: "1.5rem", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.05)", display: "flex", flexDirection: "column", gap: "1rem", border: "1px solid #e5e7eb" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: "800", marginBottom: "0.5rem" }}>Herramientas</h2>
        <button onClick={agregarTexto} style={{ padding: "0.8rem", background: "#e0e7ff", color: "#4f46e5", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", fontSize: "0.9rem" }}>+ Agregar Texto</button>
        <label style={{ padding: "0.8rem", background: "#f3f4f6", color: "#374151", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", textAlign: "center", border: "2px dashed #d1d5db", fontSize: "0.9rem" }}>
          + Subir Imagen
          <input type="file" accept="image/png" onChange={agregarImagen} style={{ display: "none" }} />
        </label>

        {elementoActivo && elementoActivo.vista === vistaActual ? (
          <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: "1rem", marginTop: "0.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <h3 style={{ fontSize: "0.9rem", fontWeight: "bold" }}>Editar {elementoActivo.tipo}</h3>
              <button onClick={() => eliminarElemento(elementoActivo.id)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "0.8rem" }}>Eliminar</button>
            </div>
            {elementoActivo.tipo === "texto" && (
              <>
                <input type="text" value={elementoActivo.contenido} onChange={(e) => actualizarElementoActivo({ contenido: e.target.value })} style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem", border: "1px solid #ccc", borderRadius: "4px", fontSize: "0.9rem" }} />
                <select value={elementoActivo.fuente} onChange={(e) => actualizarElementoActivo({ fuente: e.target.value })} style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem", borderRadius: "4px", fontSize: "0.9rem" }}>
                  <option value="Arial">Arial</option>
                  <option value="Impact">Impact</option>
                  <option value="Pacifico">Pacifico</option>
                  <option value="Bangers">Bangers</option>
                </select>
                <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <input type="color" value={elementoActivo.color} onChange={(e) => actualizarElementoActivo({ color: e.target.value })} style={{ width: "30px", height: "30px", padding: 0, border: "none" }} />
                  <input type="range" min="12" max="60" value={elementoActivo.tamano} onChange={(e) => actualizarElementoActivo({ tamano: Number(e.target.value) })} style={{ width: "100%" }} />
                </div>
              </>
            )}
            {elementoActivo.tipo === "imagen" && (
               <input type="range" min="50" max="250" value={elementoActivo.tamano} onChange={(e) => actualizarElementoActivo({ tamano: Number(e.target.value) })} style={{ width: "100%" }} />
            )}
          </div>
        ) : (
          <p style={{ fontSize: "0.85rem", color: "#9ca3af", textAlign: "center", marginTop: "1rem" }}>Selecciona un elemento de la playera para editarlo</p>
        )}

        <div style={{ marginTop: "auto", paddingTop: "1rem", borderTop: "1px solid #e5e7eb" }}>
          <label style={{ fontSize: "0.9rem", fontWeight: "bold", display: "block", marginBottom: "0.5rem" }}>Color de la Prenda</label>
          <label style={{ display: "block", width: "100%", height: "40px", borderRadius: "8px", background: "linear-gradient(90deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)", position: "relative", cursor: "pointer", overflow: "hidden", border: "3px solid white", boxShadow: "0 2px 10px rgba(0,0,0,0.15)" }}>
            <input type="color" value={colorPlayera} onChange={(e) => setColorPlayera(e.target.value)} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" }} />
          </label>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.5rem", fontSize: "0.8rem", color: "#6b7280" }}>
            <span>Elige tu tono exacto</span>
            <span style={{ fontWeight: "bold", color: "#4f46e5" }}>{colorPlayera.toUpperCase()}</span>
          </div>
        </div>
      </div>

      {/* ÁREA DE TRABAJO */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h2 style={{ fontSize: "1.3rem", fontWeight: "bold" }}>Lienzo de Diseño</h2>
          <button onClick={handleSolicitarCotizacion} disabled={enviando} style={{ padding: "0.6rem 1.5rem", background: enviando ? "#9ca3af" : "#4f46e5", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: enviando ? "not-allowed" : "pointer", fontSize: "0.9rem" }}>
            {enviando ? "Enviando..." : "Solicitar Cotización"}
          </button>
        </div>

        <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
          <button onClick={() => { setVistaActual("frente"); setIdActivo(null); }} style={{ padding: "0.5rem 1.5rem", borderRadius: "8px", border: "none", background: vistaActual === "frente" ? "#e0e7ff" : "transparent", color: vistaActual === "frente" ? "#4f46e5" : "#6b7280", fontWeight: "bold", cursor: "pointer" }}>Frente</button>
          <button onClick={() => { setVistaActual("espalda"); setIdActivo(null); }} style={{ padding: "0.5rem 1.5rem", borderRadius: "8px", border: "none", background: vistaActual === "espalda" ? "#e0e7ff" : "transparent", color: vistaActual === "espalda" ? "#4f46e5" : "#6b7280", fontWeight: "bold", cursor: "pointer" }}>Espalda</button>
        </div>

        <div style={{ background: "#e5e7eb", flex: 1, borderRadius: "16px", display: "flex", justifyContent: "center", alignItems: "center", position: "relative", overflow: "hidden", padding: "1rem" }}>
           <div ref={contenedorRef} style={{ position: "relative", width: "100%", maxWidth: "380px", aspectRatio: "1" }} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
              <svg viewBox="0 0 24 24" style={{ position: "absolute", width: "100%", height: "100%", fill: colorPlayera, filter: "drop-shadow(0 20px 30px rgba(0,0,0,0.15))", transition: "fill 0.2s" }}>
                <path d="M20.38,6.29L16.5,4H7.5L3.62,6.29A1.5,1.5,0,0,0,3,7.59V11a1.5,1.5,0,0,0,1.5,1.5H6v8.5A1.5,1.5,0,0,0,7.5,22.5h9a1.5,1.5,0,0,0,1.5-1.5v-8.5h1.5A1.5,1.5,0,0,0,21,11V7.59A1.5,1.5,0,0,0,20.38,6.29ZM15,3a3,3,0,0,1-6,0Z" />
              </svg>
              {elementosVisibles.map((el) => (
                <div key={el.id} onMouseDown={(e) => handleMouseDown(e, el.id)} style={{ position: "absolute", left: `${el.x}%`, top: `${el.y}%`, transform: "translate(-50%, -50%)", cursor: "grab", border: idActivo === el.id ? "2px dashed #4f46e5" : "2px dashed transparent", padding: "4px", userSelect: "none" }}>
                  {el.tipo === "texto" ? (
                    <p style={{ color: el.color, fontSize: `${el.tamano}px`, fontFamily: el.fuente, fontWeight: "bold", margin: 0, textTransform: "uppercase", textShadow: "1px 1px 2px rgba(0,0,0,0.3)", whiteSpace: "nowrap", pointerEvents: "none" }}>{el.contenido}</p>
                  ) : (
                    <img src={el.url} alt="capa" style={{ width: `${el.tamano}px`, pointerEvents: "none" }} />
                  )}
                </div>
              ))}
           </div>
        </div>
      </div>
    </main>
  );
}

export default Personalizar;