import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import "./Soporte.css";

const tabla = "soporte_mensajes";
const campos = "id, emisor_id, mensaje, created_at";
const pagina = 40;

function useSoporteRealtime(cargar, clienteId) {
  const id = useId();

  useEffect(() => {
    let activo = true;
    let version = 0;
    const abortar = new AbortController();

    async function refrescar() {
      const actual = ++version;
      const resultado = await cargar(abortar.signal);
      if (activo && actual === version) resultado();
    }

    const config = { event: "INSERT", schema: "public", table: tabla };
    if (clienteId) config.filter = `cliente_id=eq.${clienteId}`;
    const canal = supabase.channel(`soporte-${id}-${clienteId || "bandeja"}`)
      .on("postgres_changes", config, refrescar)
      .subscribe(estado => {
        if (activo && estado === "SUBSCRIBED") refrescar();
      });

    refrescar();
    const intervalo = window.setInterval(() => {
      if (!document.hidden) refrescar();
    }, 20000);
    window.addEventListener("focus", refrescar);

    return () => {
      activo = false;
      abortar.abort();
      window.clearInterval(intervalo);
      window.removeEventListener("focus", refrescar);
      supabase.removeChannel(canal);
    };
  }, [cargar, clienteId, id]);
}

function combinar(anteriores, nuevos) {
  const porId = new Map([...anteriores, ...nuevos].map(mensaje => [mensaje.id, mensaje]));
  return [...porId.values()].sort((a, b) => {
    if (a.created_at !== b.created_at) return a.created_at < b.created_at ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
}

export function ConversacionSoporte({ clienteId, usuarioId, esAdmin = false }) {
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState("");
  const [errorCarga, setErrorCarga] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [cargandoAnteriores, setCargandoAnteriores] = useState(false);
  const [errorAnteriores, setErrorAnteriores] = useState(false);
  const [hayAnteriores, setHayAnteriores] = useState(false);
  const [intento, setIntento] = useState(0);
  const envio = useRef(null);
  const lista = useRef(null);
  const yaCargo = useRef(false);
  const saltarAlFinal = useRef(true);
  const posicionAnterior = useRef(null);

  const consultar = useCallback(() => supabase.from(tabla).select(campos).eq("cliente_id", clienteId)
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(pagina + 1), [clienteId]);

  const cargar = useCallback(async signal => {
    const { data, error } = await consultar().abortSignal(signal);
    return () => {
      setCargando(false);
      setErrorCarga(Boolean(error));
      if (!error) {
        if (!yaCargo.current) {
          setHayAnteriores(data.length > pagina);
          yaCargo.current = true;
        }
        setMensajes(prev => combinar(prev, data.slice(0, pagina)));
      }
    };
  }, [consultar, intento]);
  useSoporteRealtime(cargar, clienteId);

  useEffect(() => {
    const area = lista.current;
    if (posicionAnterior.current) {
      const { altoAnterior, topAnterior } = posicionAnterior.current;
      area.scrollTop = topAnterior + area.scrollHeight - altoAnterior;
      posicionAnterior.current = null;
    } else if (saltarAlFinal.current) {
      area.scrollTop = area.scrollHeight;
    }
  }, [mensajes]);

  async function verAnteriores() {
    if (cargandoAnteriores || !mensajes.length) return;
    setCargandoAnteriores(true);
    setErrorAnteriores(false);
    const primero = mensajes[0];
    const { data, error } = await consultar().or(
      `created_at.lt.${primero.created_at},and(created_at.eq.${primero.created_at},id.lt.${primero.id})`
    );
    if (error) {
      setErrorAnteriores(true);
    } else {
      if (!lista.current) return;
      posicionAnterior.current = { altoAnterior: lista.current.scrollHeight, topAnterior: lista.current.scrollTop };
      setHayAnteriores(data.length > pagina);
      setMensajes(prev => combinar(prev, data.slice(0, pagina)));
    }
    setCargandoAnteriores(false);
  }

  async function enviar(event) {
    event.preventDefault();
    const mensaje = texto.trim();
    if (!mensaje || envio.current?.activo) return;
    const id = envio.current?.mensaje === mensaje ? envio.current.id : crypto.randomUUID();
    envio.current = { id, mensaje, activo: true };
    setEnviando(true);
    setErrorEnvio(false);

    let { data, error } = await supabase.from(tabla).insert({ id, cliente_id: clienteId, mensaje }).select(campos).single();
    if (error?.code === "23505") {
      ({ data, error } = await supabase.from(tabla).select(campos).eq("cliente_id", clienteId)
        .eq("emisor_id", usuarioId).eq("id", id).eq("mensaje", mensaje).single());
    }

    if (error) {
      envio.current.activo = false;
      setErrorEnvio(true);
    } else {
      envio.current = null;
      saltarAlFinal.current = true;
      setMensajes(prev => combinar(prev, [data]));
      setTexto("");
    }
    setEnviando(false);
  }

  return (
    <div className="pf-support-thread">
      <div className="pf-support-log" role="log" aria-label="Mensajes de soporte" ref={lista} onScroll={event => {
        const area = event.currentTarget;
        saltarAlFinal.current = area.scrollHeight - area.scrollTop - area.clientHeight < 45;
      }}>
        {cargando && <p role="status">Cargando mensajes…</p>}
        {errorCarga && <p role="alert">No se pudo cargar la conversación. <button type="button" onClick={() => setIntento(prev => prev + 1)}>Reintentar</button></p>}
        {hayAnteriores && <button className="pf-support-older" type="button" onClick={verAnteriores} disabled={cargandoAnteriores}>
          {cargandoAnteriores ? "Cargando…" : "Ver mensajes anteriores"}
        </button>}
        {errorAnteriores && <p role="alert">No se pudieron cargar los mensajes anteriores.</p>}
        {!cargando && !errorCarga && mensajes.length === 0 && <p>Cuéntanos en qué podemos ayudarte. El equipo podrá responder cuando esté disponible.</p>}
        {mensajes.map(mensaje => {
          const mio = mensaje.emisor_id === usuarioId;
          const autor = mio ? "Tú" : mensaje.emisor_id === clienteId ? "Cliente" : "Soporte";
          return (
            <article key={mensaje.id} className={mio ? "pf-support-message is-mine" : "pf-support-message"}>
              <small>{autor} · <time dateTime={mensaje.created_at}>{new Date(mensaje.created_at).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}</time></small>
              <p>{mensaje.mensaje}</p>
            </article>
          );
        })}
      </div>
      <form className="pf-support-compose" onSubmit={enviar}>
        <label>Mensaje
          <textarea value={texto} maxLength={2000} rows={2} disabled={enviando} onChange={event => setTexto(event.target.value)}
            placeholder={esAdmin ? "Escribe tu respuesta…" : "Escribe tu consulta…"} />
        </label>
        <button className="pf-button pf-primary" disabled={enviando || !texto.trim()}>{enviando ? "Enviando…" : "Enviar"}</button>
        {errorEnvio && <p role="alert">No se pudo enviar. Tu texto sigue aquí para que puedas reintentar.</p>}
      </form>
    </div>
  );
}

export function BandejaSoporte({ usuarioId }) {
  const [conversaciones, setConversaciones] = useState([]);
  const [seleccion, setSeleccion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const cargar = useCallback(async signal => {
    const resultado = await supabase.rpc("soporte_bandeja").abortSignal(signal);
    return () => {
      setCargando(false);
      setError(Boolean(resultado.error));
      if (!resultado.error) setConversaciones(resultado.data);
    };
  }, []);
  useSoporteRealtime(cargar);

  const abierta = conversaciones.find(conversacion => conversacion.cliente_id === seleccion);

  return (
    <div className="pf-support-inbox">
      <section className="pf-support-contacts" aria-label="Conversaciones">
        {cargando && <p role="status">Cargando conversaciones…</p>}
        {error && <p role="alert">No se pudo cargar la bandeja. Se volverá a intentar automáticamente.</p>}
        {!cargando && !error && !conversaciones.length && <p>Los mensajes de los clientes aparecerán aquí.</p>}
        {conversaciones.map(conversacion => (
          <button key={conversacion.cliente_id} type="button" aria-pressed={seleccion === conversacion.cliente_id}
            onClick={() => setSeleccion(conversacion.cliente_id)}>
            <strong>{conversacion.nombre}</strong>
            {conversacion.por_responder && <small>Por responder</small>}
            <span>{conversacion.mensaje}</span>
          </button>
        ))}
      </section>
      <section className="pf-support-detail" aria-label="Conversación seleccionada">
        {abierta ? (
          <>
            <h2>{abierta.nombre}</h2>
            <ConversacionSoporte key={abierta.cliente_id} clienteId={abierta.cliente_id} usuarioId={usuarioId} esAdmin />
          </>
        ) : <p>Selecciona una conversación para responder.</p>}
      </section>
    </div>
  );
}

export default function BurbujaSoporte() {
  const { user, cargando } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const { pathname } = useLocation();
  const boton = useRef(null);
  const cerrarBoton = useRef(null);
  const panel = useId();

  useEffect(() => {
    if (abierto) cerrarBoton.current?.focus();
  }, [abierto]);

  function cerrar() {
    setAbierto(false);
    boton.current?.focus();
  }

  if (user?.role === "admin") return null;

  return (
    <aside className="pf-support-widget" aria-label="Ayuda de PrintFlow">
      {abierto && (
        <section className="pf-support-panel" id={panel} aria-label="Chat de soporte" onKeyDown={event => {
          if (event.key === "Escape") cerrar();
        }}>
          <div className="pf-support-heading">
            <h2>Soporte PrintFlow</h2>
            <button ref={cerrarBoton} type="button" aria-label="Cerrar chat" onClick={cerrar}>×</button>
          </div>
          {cargando ? <p className="pf-support-intro" role="status">Comprobando tu sesión…</p> : user ? (
            <ConversacionSoporte key={user.id} clienteId={user.id} usuarioId={user.id} />
          ) : (
            <div className="pf-support-intro">
              <p>Inicia sesión para escribir al equipo y consultar su respuesta.</p>
              <Link className="pf-button pf-primary" to="/login" state={{ volverAlEditor: pathname === "/personalizar" }}>Iniciar sesión</Link>
            </div>
          )}
        </section>
      )}
      <button className="pf-support-launch" ref={boton} type="button" aria-expanded={abierto} aria-controls={abierto ? panel : undefined}
        onClick={() => abierto ? cerrar() : setAbierto(true)}>
        <span className="pf-support-icon" aria-hidden="true" />
        {abierto ? "Cerrar ayuda" : "¿Necesitas ayuda?"}
      </button>
    </aside>
  );
}
