import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { usePedidos } from "../context/PedidosContext";
import { supabase } from "../lib/supabase";

function Personalizar() {
  const { user } = useAuth();
  const { mostrarNotificacion } = useNotificaciones();
  const { recargarPedidos } = usePedidos();
  const navigate = useNavigate();

  const [colorPlayera, setColorPlayera] = useState("#ffffff");
  const [elementos, setElementos] = useState([]); 
  const [idActivo, setIdActivo] = useState(null); 
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  
  const contenedorRef = useRef(null);

  const agregarTexto = () => {
    const nuevo = { id: Date.now(), tipo: "texto", contenido: "Nuevo Texto", color: "#1f2937", tamano: 24, fuente: "Arial", x: 50, y: 40 };
    setElementos([...elementos, nuevo]);
    setIdActivo(nuevo.id);
  };

  const agregarImagen = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const nuevo = { id: Date.now(), tipo: "imagen", url: reader.result, x: 50, y: 40, tamano: 120 };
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

  const handleDrag = (e, id) => {
    if (!contenedorRef.current || e.buttons !== 1) return;
    setIdActivo(id);
    const rect = contenedorRef.current.getBoundingClientRect();
    let x = ((e.clientX - rect.left) / rect.width) * 100;
    let y = ((e.clientY - rect.top) / rect.height) * 100;
    x = Math.max(10, Math.min(90, x));
    y = Math.max(10, Math.min(90, y));
    actualizarElementoActivo({ x, y });
  };

  // --- NUEVO FLUJO: DIRECTO A BASE DE DATOS ---
  const handleSolicitarCotizacion = async () => {
    if (!user) {
      mostrarNotificacion("Inicia sesión para guardar tu diseño.", "advertencia");
      return navigate("/login");
    }
    if (elementos.length === 0) return mostrarNotificacion("Agrega al menos un elemento a tu diseño.", "advertencia");

    setEnviando(true);
    try {
      // 1. Creamos el pedido directamente
      const { data: nuevoPedido, error: errPedido } = await supabase
        .from("pedidos")
        .insert([{
          cliente_id: user.id,
          total: 0,
          estado: "esperando_pago", // Lo ponemos como esperando para que no se vea como pagado aún
          pago_estado: "revision_cotizacion",
          pago_metodo: "cotizacion"
        }])
        .select()
        .single();

      if (errPedido) throw errPedido;

      // 2. Guardamos el diseño en el item del pedido
      await supabase.from("pedido_items").insert([{
        pedido_id: nuevoPedido.id,
        titulo: "Playera Personalizada (Solicitud)",
        precio: 0,
        cantidad: 1,
        talla: "M",
        es_personalizado: true,
        configuracion: { colorPlayera, elementos }
      }]);

      recargarPedidos();
      setEnviado(true);
      mostrarNotificacion("Solicitud enviada. Revisa tu chat con el diseñador.", "exito");
    } catch (error) {
      mostrarNotificacion("Error al enviar tu diseño: " + error.message, "error");
    } finally {
      setEnviando(false);
    }
  };

  if (enviado) {
    return (
      <main style={{ maxWidth: "600px", margin: "4rem auto", padding: "2rem", textAlign: "center", background: "white", borderRadius: "24px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
        <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>🎨</div>
        <h1 style={{ fontSize: "2rem", marginBottom: "1rem", color: "#111827" }}>¡Diseño enviado!</h1>
        <p style={{ fontSize: "1.1rem", color: "#4b5563", lineHeight: "1.6", marginBottom: "2rem" }}>
          Tu diseño ha sido recibido. Un diseñador de PrintFlow está revisando tu arte. 
          Ve a "Mis Pedidos" para chatear con el diseñador y recibir tu cotización.
        </p>
        <button onClick={() => navigate("/mis-pedidos")} style={{ padding: "1rem 2rem", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", fontSize: "1rem", fontWeight: "bold", cursor: "pointer" }}>
          Ir a Mis Pedidos y Chatear
        </button>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "1rem", display: "grid", gridTemplateColumns: "300px 1fr", gap: "2rem", minHeight: "80vh" }}>
      
      <div style={{ background: "white", padding: "1.5rem", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.05)", display: "flex", flexDirection: "column", gap: "1rem", border: "1px solid #e5e7eb" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: "800", marginBottom: "0.5rem" }}>Herramientas</h2>
        <button onClick={agregarTexto} style={{ padding: "0.8rem", background: "#e0e7ff", color: "#4f46e5", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", fontSize: "0.9rem" }}>+ Agregar Texto</button>
        <label style={{ padding: "0.8rem", background: "#f3f4f6", color: "#374151", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", textAlign: "center", border: "2px dashed #d1d5db", fontSize: "0.9rem" }}>
          + Subir Imagen
          <input type="file" accept="image/png" onChange={agregarImagen} style={{ display: "none" }} />
        </label>

        {elementoActivo ? (
          <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: "1rem", marginTop: "0.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <h3 style={{ fontSize: "0.9rem", fontWeight: "bold" }}>Editar {elementoActivo.tipo}</h3>
              <button onClick={() => eliminarElemento(elementoActivo.id)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "0.8rem" }}>Eliminar</button>
            </div>
            {elementoActivo.tipo === "texto" && (
              <>
                <input type="text" value={elementoActivo.contenido} onChange={(e) => actualizarElementoActivo({ contenido: e.target.value })} style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem", border: "1px solid #ccc", borderRadius: "4px", fontSize: "0.9rem" }} />
                <select value={elementoActivo.fuente} onChange={(e) => actualizarElementoActivo({ fuente: e.target.value })} style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem", borderRadius: "4px", fontSize: "0.9rem" }}>
                  <option value="Arial">Arial (Clásica)</option>
                  <option value="Roboto">Roboto (Moderna)</option>
                  <option value="Montserrat">Montserrat (Elegante)</option>
                  <option value="Bangers">Bangers (Cómic)</option>
                  <option value="Pacifico">Pacifico (Manuscrita)</option>
                  <option value="Playfair Display">Playfair (Lujo)</option>
                  <option value="Courier New">Courier (Máquina)</option>
                </select>
                <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <input type="color" value={elementoActivo.color} onChange={(e) => actualizarElementoActivo({ color: e.target.value })} style={{ width: "30px", height: "30px", padding: 0, border: "none" }} />
                  <input type="range" min="12" max="60" value={elementoActivo.tamano} onChange={(e) => actualizarElementoActivo({ tamano: Number(e.target.value) })} style={{ width: "100%" }} />
                </div>
              </>
            )}
            {elementoActivo.tipo === "imagen" && <input type="range" min="50" max="250" value={elementoActivo.tamano} onChange={(e) => actualizarElementoActivo({ tamano: Number(e.target.value) })} style={{ width: "100%" }} />}
          </div>
        ) : (
          <p style={{ fontSize: "0.85rem", color: "#9ca3af", textAlign: "center", marginTop: "1rem" }}>Selecciona un elemento en la playera para editarlo</p>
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

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h2 style={{ fontSize: "1.3rem", fontWeight: "bold" }}>Lienzo de Diseño</h2>
          <button onClick={handleSolicitarCotizacion} disabled={enviando} style={{ padding: "0.6rem 1.5rem", background: enviando ? "#9ca3af" : "#4f46e5", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: enviando ? "not-allowed" : "pointer", fontSize: "0.9rem" }}>
            {enviando ? "Enviando..." : "Solicitar Cotización"}
          </button>
        </div>

        <div style={{ background: "#e5e7eb", flex: 1, borderRadius: "16px", display: "flex", justifyContent: "center", alignItems: "center", position: "relative", overflow: "hidden", padding: "2rem" }}>
           <div ref={contenedorRef} style={{ position: "relative", width: "100%", maxWidth: "380px", aspectRatio: "1" }}>
              <svg viewBox="0 0 24 24" style={{ position: "absolute", width: "100%", height: "100%", fill: colorPlayera, filter: "drop-shadow(0 20px 30px rgba(0,0,0,0.15))", transition: "fill 0.2s" }}>
                <path d="M20.38,6.29L16.5,4H7.5L3.62,6.29A1.5,1.5,0,0,0,3,7.59V11a1.5,1.5,0,0,0,1.5,1.5H6v8.5A1.5,1.5,0,0,0,7.5,22.5h9a1.5,1.5,0,0,0,1.5-1.5v-8.5h1.5A1.5,1.5,0,0,0,21,11V7.59A1.5,1.5,0,0,0,20.38,6.29ZM15,3a3,3,0,0,1-6,0Z" />
              </svg>
              {elementos.map((el) => (
                <div key={el.id} onMouseDown={(e) => handleDrag(e, el.id)} style={{ position: "absolute", left: `${el.x}%`, top: `${el.y}%`, transform: "translate(-50%, -50%)", cursor: "grab", border: idActivo === el.id ? "2px dashed #4f46e5" : "2px dashed transparent", padding: "4px", userSelect: "none" }}>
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