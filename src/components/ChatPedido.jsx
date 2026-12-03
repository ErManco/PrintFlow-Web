import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function ChatPedido({ pedidoId, bloqueado = false }) {
  const { user } = useAuth();
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [imagenAmpliada, setImagenAmpliada] = useState(null); 
  const finRef = useRef(null);

  useEffect(() => {
    let activo = true;

    const cargarMensajes = async () => {
      const { data, error } = await supabase
        .from("chat_mensajes")
        .select("*, emisor:profiles(nombre)")
        .eq("pedido_id", pedidoId)
        .order("created_at", { ascending: true });
        
      if (data && activo) setMensajes(data);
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
          
          const { data } = await supabase.from("profiles").select("nombre").eq("id", payload.new.emisor_id).single();
          const nombreEmisor = data?.nombre || "Usuario";

          setMensajes((prev) => {
            const existe = prev.find((m) => m.id === payload.new.id);
            if (existe) return prev;

            const sinTemporales = prev.filter(
              (m) => !(m.id > 1000000000 && m.emisor_id === payload.new.emisor_id && m.mensaje === payload.new.mensaje)
            );

            return [...sinTemporales, { ...payload.new, emisor: { nombre: nombreEmisor } }];
          });
        }
      )
      .subscribe();

    return () => {
      activo = false;
      supabase.removeChannel(canal);
    };
  }, [pedidoId]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes]);

  const handleEnviar = async (e, archivo = null) => {
    e?.preventDefault();
    
    // DOBLE CANDADO DE SEGURIDAD
    if (bloqueado) {
      alert("No puedes enviar mensajes en un pedido cancelado.");
      return;
    }
    
    if (!texto.trim() && !archivo) return;
    setSubiendo(true);

    let imagenUrl = null;
    if (archivo) {
      const ext = archivo.name.split('.').pop();
      const path = `chat/${pedidoId}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("chat_imagenes").upload(path, archivo);
      if (!upErr) {
        const { data } = supabase.storage.from("chat_imagenes").getPublicUrl(path);
        imagenUrl = data.publicUrl;
      }
    }

    const textoActual = texto;
    setTexto("");

    const mensajeTemporal = {
      id: Date.now(),
      emisor_id: user.id,
      mensaje: textoActual,
      imagen_url: imagenUrl,
      emisor: { nombre: user.name },
      created_at: new Date().toISOString()
    };
    setMensajes(prev => [...prev, mensajeTemporal]);

    const { error } = await supabase.from("chat_mensajes").insert({
      pedido_id: pedidoId,
      emisor_id: user.id,
      mensaje: textoActual,
      imagen_url: imagenUrl
    });

    if (error) {
      console.error("Error al enviar mensaje:", error);
      alert("No se pudo enviar el mensaje. El pedido puede estar cerrado.");
    }
    
    setSubiendo(false);
  };

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", height: "350px", background: "#f9fafb", borderRadius: "12px", border: "1px solid #e5e7eb", marginTop: "1rem" }}>
        <div style={{ padding: "1rem", borderBottom: "1px solid #e5e7eb", background: "white", borderTopLeftRadius: "12px", borderTopRightRadius: "12px" }}>
          <h3 style={{ margin: 0, fontSize: "1rem", color: "#374151" }}>💬 Comunicación del Pedido</h3>
        </div>

        <div style={{ flex: 1, padding: "1rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "1rem" }}>
          {mensajes.length === 0 && <p style={{ textAlign: "center", color: "#9ca3af", fontSize: "0.9rem", marginTop: "1rem" }}>Aún no hay mensajes.</p>}
          
          {mensajes.map(msg => {
            const esMio = msg.emisor_id === user.id;
            const esAviso = msg.mensaje?.includes("ha sido cancelado") || msg.mensaje?.includes("ha cancelado este pedido");

            if (esAviso) {
              return (
                <div key={msg.id} style={{ alignSelf: "center", maxWidth: "90%", background: "#fef3c7", color: "#92400e", padding: "0.75rem 1rem", borderRadius: "8px", fontSize: "0.85rem", textAlign: "center", border: "1px solid #fcd34d", margin: "0.5rem 0" }}>
                  {msg.mensaje}
                </div>
              );
            }

            return (
              <div key={msg.id} style={{ alignSelf: esMio ? "flex-end" : "flex-start", maxWidth: "80%" }}>
                <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block", textAlign: esMio ? "right" : "left", marginBottom: "2px" }}>
                  {esMio ? "Tú" : (msg.emisor?.nombre || "Usuario")}
                </span>
                <div style={{ background: esMio ? "#4f46e5" : "white", color: esMio ? "white" : "#111827", padding: "0.75rem", borderRadius: "12px", borderBottomRightRadius: esMio ? "2px" : "12px", borderBottomLeftRadius: esMio ? "12px" : "2px", border: esMio ? "none" : "1px solid #e5e7eb" }}>
                  {msg.imagen_url && (
                    <img src={msg.imagen_url} alt="Adjunto" onClick={() => setImagenAmpliada(msg.imagen_url)} style={{ maxWidth: "150px", maxHeight: "150px", objectFit: "cover", borderRadius: "8px", marginBottom: msg.mensaje ? "0.5rem" : 0, cursor: "pointer", display: "block" }} />
                  )}
                  {msg.mensaje && <p style={{ margin: 0, fontSize: "0.9rem" }}>{msg.mensaje}</p>}
                </div>
              </div>
            );
          })}
          <div ref={finRef} />
        </div>

        {/* AQUÍ ESTÁ LA MAGIA DEL BLOQUEO VISUAL */}
        {bloqueado ? (
          <div style={{ padding: "1rem", borderTop: "1px solid #e5e7eb", background: "#f3f4f6", borderBottomLeftRadius: "12px", borderBottomRightRadius: "12px", textAlign: "center", color: "#6b7280", fontSize: "0.9rem" }}>
            🔒 Chat cerrado. Este pedido fue cancelado.
          </div>
        ) : (
          <form onSubmit={handleEnviar} style={{ padding: "0.75rem", borderTop: "1px solid #e5e7eb", display: "flex", gap: "0.5rem", background: "white", borderBottomLeftRadius: "12px", borderBottomRightRadius: "12px" }}>
            <label style={{ cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", width: "40px", background: "#f3f4f6", borderRadius: "8px", border: "1px solid #d1d5db" }}>
              📎
              <input type="file" accept="image/*" onChange={(e) => handleEnviar(null, e.target.files[0])} style={{ display: "none" }} />
            </label>
            <input 
              type="text" 
              value={texto} 
              onChange={(e) => setTexto(e.target.value)} 
              placeholder="Escribe un mensaje..." 
              style={{ flex: 1, padding: "0.5rem", borderRadius: "8px", border: "1px solid #d1d5db", outline: "none" }}
            />
            <button type="submit" disabled={subiendo} style={{ background: "#4f46e5", color: "white", border: "none", padding: "0 1rem", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>
              Enviar
            </button>
          </form>
        )}
      </div>

      {imagenAmpliada && (
        <div onClick={() => setImagenAmpliada(null)} style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.85)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "zoom-out" }}>
          <img src={imagenAmpliada} alt="Imagen ampliada" style={{ maxWidth: "90%", maxHeight: "90%", objectFit: "contain", borderRadius: "8px" }} />
        </div>
      )}
    </>
  );
}

export default ChatPedido;