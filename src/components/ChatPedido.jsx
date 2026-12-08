import { useState, useEffect, useRef } from "react";
import { supabase, urlImagenChatPedido } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { usePedidos } from "../context/PedidosContext";

const AVISO_DISENO = "El cliente actualizó el diseño vigente de la cotización.";
const FORMATOS_PROPUESTA = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

function ChatPedido({ pedidoId, bloqueado = false, admitePropuestas, disenoVigente, visible = true }) {
  const { user } = useAuth();
  const { mostrarNotificacion } = useNotificaciones();
  const { recargarPedidos } = usePedidos();
  const esAdmin = user.role === "admin";
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [archivoPropuesta, setArchivoPropuesta] = useState(null);
  const [propuestaPorConfirmar, setPropuestaPorConfirmar] = useState(null);
  const [aceptando, setAceptando] = useState(false);
  const [errorChat, setErrorChat] = useState("");
  const [imagenAmpliada, setImagenAmpliada] = useState(null); 
  const mensajesRef = useRef(null);

  useEffect(() => {
    let activo = true;

    const cargarMensajes = async () => {
      const { data, error } = await supabase
        .from("chat_mensajes")
        .select("*, emisor:profiles(nombre)")
        .eq("pedido_id", pedidoId)
        .order("created_at", { ascending: true });
        
      if (data && activo) {
        const ids = new Set(data.map(m => m.id));
        setMensajes(prev => [...data, ...prev.filter(m => !ids.has(m.id))]);
      }
      if (error) console.error("Error al cargar chat:", error);
    };
    cargarMensajes();

    const canal = supabase
      .channel(`chat_pedido_${pedidoId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_mensajes", filter: `pedido_id=eq.${pedidoId}` },
        async (payload) => {
          if (!activo) return;
          
          if (payload.new.mensaje === AVISO_DISENO) void recargarPedidos();

          const { data } = await supabase.from("profiles").select("nombre").eq("id", payload.new.emisor_id).single();
          if (!activo) return;

          setMensajes((prev) => {
            const existe = prev.find((m) => m.id === payload.new.id);
            if (existe) return prev;

            return [...prev, { ...payload.new, emisor: data }];
          });
        }
      )
      .subscribe();

    return () => {
      activo = false;
      supabase.removeChannel(canal);
    };
  }, [pedidoId, recargarPedidos]);

  useEffect(() => {
    if (!visible || !mensajesRef.current) return;
    mensajesRef.current.scrollTop = mensajesRef.current.scrollHeight;
  }, [mensajes, visible]);

  const handleEnviar = async (e, archivo = null, esPropuesta = false) => {
    e?.preventDefault();
    if (bloqueado || subiendo || (esPropuesta && (!esAdmin || !admitePropuestas || !archivo))) return;
    if (!texto.trim() && !archivo) return;
    const extension = esPropuesta ? FORMATOS_PROPUESTA[archivo.type] : archivo?.name.split(".").pop();
    if (esPropuesta && !extension) {
      setErrorChat("Selecciona una imagen PNG, JPG o WebP.");
      return;
    }

    setSubiendo(true);
    setErrorChat("");

    try {
      let path = null;
      if (archivo) {
        path = `chat/${pedidoId}/${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from("chat_imagenes").upload(path, archivo);
        if (error) throw error;
      }

      const { data, error } = await supabase.from("chat_mensajes").insert({
        pedido_id: pedidoId,
        emisor_id: user.id,
        mensaje: texto.trim(),
        imagen_url: path && !esPropuesta ? urlImagenChatPedido(path) : null,
        ...(esPropuesta ? { propuesta_diseno_path: path } : {}),
      }).select().single();

      if (error) throw error;
      setMensajes(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data]);
      setTexto("");
      if (esPropuesta) setArchivoPropuesta(null);
    } catch (error) {
      console.error("Error al enviar al chat:", error);
      setErrorChat(esPropuesta ? "No se pudo enviar la propuesta de diseño." : "No se pudo enviar el mensaje.");
    } finally {
      setSubiendo(false);
    }
  };

  const aceptarPropuesta = async () => {
    if (aceptando || !propuestaPorConfirmar || bloqueado || !admitePropuestas) return;
    setAceptando(true);
    try {
      const { error } = await supabase.rpc("aceptar_propuesta_diseno", {
        p_pedido_id: pedidoId,
        p_mensaje_id: propuestaPorConfirmar,
      });
      if (error) throw error;
      setPropuestaPorConfirmar(null);
      mostrarNotificacion("Has actualizado el diseño de tu cotización.", "exito");
      await recargarPedidos();
    } catch (error) {
      console.error("Error al aceptar la propuesta:", error);
      mostrarNotificacion("No se pudo actualizar el diseño. Revisa si la cotización sigue abierta.", "error");
    } finally {
      setAceptando(false);
    }
  };

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", height: "350px", background: "#f9fafb", borderRadius: "12px", border: "1px solid #e5e7eb", marginTop: "1rem" }}>
        <div style={{ padding: "1rem", borderBottom: "1px solid #e5e7eb", background: "white", borderTopLeftRadius: "12px", borderTopRightRadius: "12px" }}>
          <h3 style={{ margin: 0, fontSize: "1rem", color: "#374151" }}>💬 Comunicación del Pedido</h3>
        </div>

        <div ref={mensajesRef} style={{ flex: 1, padding: "1rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "1rem" }}>
          {mensajes.length === 0 && <p style={{ textAlign: "center", color: "#9ca3af", fontSize: "0.9rem", marginTop: "1rem" }}>Aún no hay mensajes.</p>}
          
          {mensajes.map(msg => {
            const esMio = msg.emisor_id === user.id;
            const propuesta = msg.propuesta_diseno_path;
            const vigente = propuesta && propuesta === disenoVigente;
            const imagen = propuesta ? urlImagenChatPedido(propuesta) : msg.imagen_url;
            const avisoDiseno = !propuesta && msg.mensaje === AVISO_DISENO;
            const esAviso = !propuesta && (avisoDiseno || msg.mensaje?.includes("ha sido cancelado") || msg.mensaje?.includes("ha cancelado este pedido") || msg.mensaje?.includes("ha rechazado la cotización"));

            if (esAviso) {
              return (
                <div key={msg.id} style={{ alignSelf: "center", maxWidth: "90%", background: "#fef3c7", color: "#92400e", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.85rem", textAlign: "center", border: "1px solid #fcd34d", margin: "0.5rem 0" }}>
                  {avisoDiseno && esMio ? "Has actualizado el diseño de tu cotización." : msg.mensaje}
                </div>
              );
            }

            return (
              <div key={msg.id} style={{ alignSelf: esMio ? "flex-end" : "flex-start", maxWidth: "80%" }}>
                <span style={{ fontSize: "0.75rem", color: "#4b5563", display: "block", textAlign: esMio ? "right" : "left", marginBottom: "2px" }}>
                  {esMio ? "Tú" : esAdmin ? (msg.emisor?.nombre || "Cliente") : "Administrador"}
                </span>
                <div style={{ background: esMio ? "#4f46e5" : "white", color: esMio ? "white" : "#111827", padding: "0.75rem", borderRadius: "12px", borderBottomRightRadius: esMio ? "2px" : "12px", borderBottomLeftRadius: esMio ? "12px" : "2px", border: esMio ? "none" : "1px solid #e5e7eb" }}>
                  {propuesta && <strong>{vigente ? "Diseño vigente" : "Propuesta de diseño"}</strong>}
                  {imagen && (
                    <button type="button" aria-label={propuesta ? "Ampliar propuesta de diseño" : "Ampliar adjunto"} onClick={() => setImagenAmpliada(imagen)} style={{ padding: 0, border: 0, background: "none", cursor: "zoom-in", display: "block" }}>
                      <img src={imagen} alt={propuesta ? "Propuesta de diseño" : "Adjunto"} style={{ maxWidth: "150px", maxHeight: "150px", objectFit: "contain", borderRadius: "8px", display: "block" }} />
                    </button>
                  )}
                  {msg.mensaje && <p style={{ margin: 0, fontSize: "0.9rem" }}>{msg.mensaje}</p>}
                  {propuesta && !vigente && !esAdmin && admitePropuestas && !bloqueado && (
                    <button type="button" className="btn-ver-detalle" disabled={aceptando} onClick={() => setPropuestaPorConfirmar(msg.id)}>
                      Usar este diseño
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {bloqueado ? (
          <div style={{ padding: "1rem", borderTop: "1px solid #e5e7eb", background: "#f3f4f6", borderBottomLeftRadius: "12px", borderBottomRightRadius: "12px", textAlign: "center", color: "#6b7280", fontSize: "0.9rem" }}>
            🔒 Chat cerrado. Este pedido fue cancelado.
          </div>
        ) : (
          <form onSubmit={handleEnviar} style={{ padding: "0.75rem", borderTop: "1px solid #e5e7eb", display: "flex", gap: "0.5rem", background: "white", borderBottomLeftRadius: "12px", borderBottomRightRadius: "12px" }}>
            <label style={{ cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", width: "40px", background: "#f3f4f6", borderRadius: "8px", border: "1px solid #d1d5db" }}>
              📎
              <input aria-label="Adjuntar imagen" type="file" accept="image/*" disabled={subiendo || Boolean(archivoPropuesta)} onChange={(e) => {
                if (e.target.files[0]) void handleEnviar(null, e.target.files[0]);
                e.target.value = "";
              }} style={{ display: "none" }} />
            </label>
            <input 
              type="text" 
              value={texto} 
              disabled={subiendo}
              onChange={(e) => setTexto(e.target.value)} 
              placeholder="Escribe un mensaje..." 
              style={{ flex: 1, minWidth: 0, padding: "0.5rem", borderRadius: "8px", border: "1px solid #d1d5db", outline: "none" }}
            />
            <button type="submit" disabled={subiendo || Boolean(archivoPropuesta)} style={{ background: "#4f46e5", color: "white", border: "none", padding: "0 1rem", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>
              {subiendo ? "Enviando…" : "Enviar"}
            </button>
          </form>
        )}
      </div>

      {propuestaPorConfirmar && admitePropuestas && !bloqueado && (
        <div role="group" aria-label="Confirmar cambio de diseño" style={{ marginTop: "0.5rem", padding: "0.75rem", background: "#f5f3ff", border: "1px solid #c4b5fd", borderRadius: "8px" }}>
          <p role="status" style={{ margin: "0 0 0.5rem" }}>¿Usar esta propuesta como diseño vigente de tu cotización?</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <button type="button" className="btn-ver-detalle" disabled={aceptando} onClick={aceptarPropuesta}>
              {aceptando ? "Guardando…" : "Confirmar diseño"}
            </button>
            <button type="button" className="btn-ver-detalle" disabled={aceptando} onClick={() => setPropuestaPorConfirmar(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {esAdmin && admitePropuestas && !bloqueado && (
        <form onSubmit={(e) => handleEnviar(e, archivoPropuesta, true)} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", padding: "0.75rem 0" }}>
          <label className="btn-ver-detalle">
            Subir propuesta de diseño
            <input type="file" accept="image/png,image/jpeg,image/webp" disabled={subiendo} onChange={(e) => {
              setArchivoPropuesta(e.target.files[0] || null);
              setErrorChat("");
              e.target.value = "";
            }} style={{ maxWidth: "100%", display: "block" }} />
          </label>
          {archivoPropuesta && (
            <>
              <span style={{ overflowWrap: "anywhere" }}>{archivoPropuesta.name}</span>
              <button type="submit" className="btn-ver-detalle" disabled={subiendo}>Enviar propuesta</button>
              <button type="button" className="btn-ver-detalle" disabled={subiendo} onClick={() => setArchivoPropuesta(null)}>Quitar archivo</button>
            </>
          )}
        </form>
      )}
      {errorChat && <p role="alert" style={{ color: "#b91c1c" }}>{errorChat}</p>}

      {imagenAmpliada && (
        <div onClick={() => setImagenAmpliada(null)} style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.85)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "zoom-out" }}>
          <img src={imagenAmpliada} alt="Imagen ampliada" style={{ maxWidth: "90%", maxHeight: "90%", objectFit: "contain", borderRadius: "8px" }} />
        </div>
      )}
    </>
  );
}

export default ChatPedido;
