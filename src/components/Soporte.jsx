import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { temasAyuda } from "../data/ayudaPrintFlow";
import { supabase } from "../lib/supabase";
import { useInsertRealtime } from "../lib/useInsertRealtime";
import "./Soporte.css";

const tabla = "soporte_mensajes";
const campos = "id, emisor_id, mensaje, created_at";
const pagina = 40;

function mensajeDeEnvio(error) {
  const codigo = error?.code;
  const referencia = /^[A-Z0-9]{5,8}$/.test(codigo || "") ? ` (código ${codigo})` : "";
  if (codigo === "PGRST301" || codigo === "PGRST303") return "Tu sesión necesita renovarse. Vuelve a iniciar sesión para enviar mensajes.";
  if (codigo === "42501") return "Supabase rechazó el envío por permisos (código 42501).";
  if (codigo === "42P17") return "La política de envío de soporte necesita la reparación de Supabase (código 42P17).";
  return `No se pudo enviar${referencia}.`;
}

function combinar(anteriores, nuevos) {
  const porId = new Map([...anteriores, ...nuevos].map(mensaje => [mensaje.id, mensaje]));
  return [...porId.values()].sort((a, b) => {
    if (a.created_at !== b.created_at) return a.created_at < b.created_at ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
}

export function ConversacionSoporte({ clienteId, usuarioId, esAdmin = false, preguntaAyuda, visible = true }) {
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
  const mostroHistorial = useRef(false);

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
  useInsertRealtime(tabla, cargar, `cliente_id=eq.${clienteId}`);

  useEffect(() => {
    if (!visible) return;
    const area = lista.current;
    if (posicionAnterior.current) {
      const { altoAnterior, topAnterior } = posicionAnterior.current;
      area.scrollTo({ top: topAnterior + area.scrollHeight - altoAnterior, behavior: "instant" });
      posicionAnterior.current = null;
    } else if (saltarAlFinal.current) {
      const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      area.scrollTo({ top: area.scrollHeight, behavior: mostroHistorial.current && !reducirMovimiento ? "smooth" : "instant" });
    }
    if (mensajes.length) mostroHistorial.current = true;
  }, [mensajes, visible]);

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
    setErrorEnvio(null);

    let { data, error } = await supabase.from(tabla).insert({ id, cliente_id: clienteId, mensaje }, { defaultToNull: false }).select(campos).single();
    if (error?.code === "23505") {
      ({ data, error } = await supabase.from(tabla).select(campos).eq("cliente_id", clienteId)
        .eq("emisor_id", usuarioId).eq("id", id).eq("mensaje", mensaje).single());
    }

    if (error) {
      envio.current.activo = false;
      setErrorEnvio(mensajeDeEnvio(error));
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
        {preguntaAyuda && !texto.trim() && (
          <button className="pf-support-add-topic" type="button" onClick={() => setTexto(`Necesito ayuda con esta pregunta: ${preguntaAyuda}`)}>
            Añadir la pregunta al mensaje
          </button>
        )}
        {errorEnvio && <p role="alert">{errorEnvio} Tu texto sigue aquí para que puedas reintentar.</p>}
      </form>
    </div>
  );
}

export function BandejaSoporte({ usuarioId }) {
  const [conversaciones, setConversaciones] = useState([]);
  const [parametros, setParametros] = useSearchParams();
  const seleccion = parametros.get("cliente");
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
  useInsertRealtime(tabla, cargar);

  const abierta = conversaciones.find(conversacion => conversacion.cliente_id === seleccion);

  return (
    <div className="pf-support-inbox">
      <section className="pf-support-contacts" aria-label="Conversaciones">
        {cargando && <p role="status">Cargando conversaciones…</p>}
        {error && <p role="alert">No se pudo cargar la bandeja. Se volverá a intentar automáticamente.</p>}
        {!cargando && !error && !conversaciones.length && <p>Los mensajes de los clientes aparecerán aquí.</p>}
        {conversaciones.map(conversacion => (
          <button key={conversacion.cliente_id} type="button" aria-pressed={seleccion === conversacion.cliente_id}
            onClick={() => setParametros({ cliente: conversacion.cliente_id }, { replace: true })}>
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
  const [tema, setTema] = useState(null);
  const [pregunta, setPregunta] = useState(null);
  const [enVivo, setEnVivo] = useState(false);
  const [chatVisitado, setChatVisitado] = useState(false);
  const [retrocediendo, setRetrocediendo] = useState(false);
  const { pathname } = useLocation();
  const boton = useRef(null);
  const tituloVista = useRef(null);
  const panel = useId();

  useEffect(() => {
    if (!abierto) return;
    const titulo = tituloVista.current;
    titulo?.closest(".pf-support-panel")?.scrollTo({ top: 0, behavior: "instant" });
    titulo?.focus({ preventScroll: true });
  }, [abierto, enVivo, tema, pregunta]);

  function cerrar() {
    setAbierto(false);
    boton.current?.focus();
  }

  if (user?.role === "admin") return null;

  return (
    <aside className="pf-support-widget" aria-label="Ayuda de PrintFlow">
      <section className={`pf-support-panel${abierto ? " is-open" : ""}${retrocediendo ? " is-backward" : ""}`}
        id={panel} inert={abierto ? undefined : ""} aria-hidden={!abierto} aria-label="Ayuda de PrintFlow" onKeyDown={event => {
        if (event.key === "Escape") cerrar();
      }}>
        <div className="pf-support-heading">
          <h2>{enVivo ? "Soporte en vivo" : "Asistente de ayuda"}</h2>
          <button type="button" aria-label="Cerrar ayuda" onClick={cerrar}>×</button>
        </div>
        <h3 ref={tituloVista} className="pf-support-view-title" tabIndex={-1}>
          {enVivo ? "Habla con el equipo de PrintFlow" : pregunta?.titulo || tema?.titulo || "¿En qué podemos ayudarte?"}
        </h3>
        {!enVivo && (
          <div className="pf-support-guide pf-support-scene" key={pregunta?.titulo || tema?.titulo || "temas"}>
            {tema && <button className="pf-support-back" type="button" onClick={() => {
              setRetrocediendo(true);
              if (pregunta) setPregunta(null);
              else setTema(null);
            }}>{pregunta ? "Volver a las preguntas" : "Volver a los temas"}</button>}
            {pregunta ? (
              <>
                <ol>{pregunta.pasos.map(paso => <li key={paso}>{paso}</li>)}</ol>
                <Link className="pf-button" to={pregunta.enlace[0]} onClick={cerrar}>{pregunta.enlace[1]}</Link>
              </>
            ) : (
              <div className="pf-support-options">
                {(tema?.preguntas || temasAyuda).map(opcion => (
                  <button key={opcion.titulo} className="pf-button" type="button"
                    onClick={() => {
                      setRetrocediendo(false);
                      if (tema) setPregunta(opcion);
                      else setTema(opcion);
                    }}>
                    {opcion.titulo}
                  </button>
                ))}
              </div>
            )}
            <div className="pf-support-escalate">
              {pregunta && <p>¿Tu duda sigue sin resolverse?</p>}
              <button className="pf-button pf-primary" type="button" onClick={() => {
                setRetrocediendo(false);
                setChatVisitado(true);
                setEnVivo(true);
              }}>Hablar con soporte en vivo</button>
            </div>
          </div>
        )}
        {chatVisitado && (
          <div className="pf-support-scene" hidden={!enVivo}>
            <button className="pf-support-back pf-support-back-guide" type="button"
              onClick={() => {
                setRetrocediendo(true);
                setEnVivo(false);
              }}>Volver a la guía</button>
            {cargando ? <p className="pf-support-intro" role="status">Comprobando tu sesión…</p> : user ? (
              <ConversacionSoporte key={user.id} clienteId={user.id} usuarioId={user.id}
                preguntaAyuda={pregunta?.titulo} visible={abierto && enVivo} />
            ) : (
              <div className="pf-support-intro">
                <p>Inicia sesión para escribir al equipo y consultar su respuesta.</p>
                <Link className="pf-button pf-primary" to="/login" onClick={cerrar}
                  state={{ volverAlEditor: pathname === "/personalizar" }}>Iniciar sesión</Link>
                <Link className="pf-button" to="/contacto" onClick={cerrar}>Ir a Contacto</Link>
              </div>
            )}
          </div>
        )}
      </section>
      <button className="pf-support-launch" ref={boton} type="button" aria-expanded={abierto} aria-controls={panel}
        onClick={() => abierto ? cerrar() : setAbierto(true)}>
        <span className="pf-support-icon" aria-hidden="true" />
        {abierto ? "Cerrar ayuda" : "¿Necesitas ayuda?"}
      </button>
    </aside>
  );
}
