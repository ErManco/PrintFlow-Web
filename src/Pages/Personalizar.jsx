import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { usePedidos } from "../context/PedidosContext";
import { supabase } from "../lib/supabase";
import Playera from "../components/Playera";
import "./PrintFlow.css";

const claveBorrador = "printflow-borrador";
let borradorTemporal;

const recorrido = [
  ["color", "Color"], ["diseno", "Diseño"], ["vista", "Vista 3D"], ["cotizacion", "Cotización"],
];
const colores = [
  ["Blanco", "#ffffff"], ["Negro", "#222333"], ["Lavanda", "#b4a5ef"],
  ["Menta", "#a9d7bf"], ["Arena", "#e8caa3"],
];
const tallas = ["S", "M", "L", "XL"];

function leerBorrador() {
  if (borradorTemporal) return borradorTemporal;
  try {
    return JSON.parse(sessionStorage.getItem(claveBorrador)) || {};
  } catch {
    return {};
  }
}

export default function Personalizar() {
  const { user, cargando } = useAuth();
  const { mostrarNotificacion } = useNotificaciones();
  const { recargarPedidos } = usePedidos();
  const navigate = useNavigate();
  const [borrador] = useState(leerBorrador);
  const [colorPlayera, setColorPlayera] = useState(borrador.colorPlayera || "#ffffff");
  const [elementos, setElementos] = useState(borrador.elementos || []);
  const [cara, setCara] = useState(borrador.cara || "frente");
  const [talla, setTalla] = useState(borrador.talla || "M");
  const [cantidad, setCantidad] = useState(borrador.cantidad || 1);
  const [idActivo, setIdActivo] = useState(null);
  const [modo3D, setModo3D] = useState(false);
  const [revisado, setRevisado] = useState(false);
  const [pasoElegido, setPasoElegido] = useState(null);
  const colorRef = useRef(null);
  const disenoRef = useRef(null);
  const vistaRef = useRef(null);
  const cotizacionRef = useRef(null);
  const [leyendoImagen, setLeyendoImagen] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const pedidoPendiente = useRef(null);
  const solicitudActiva = useRef(false);
  const capas = elementos.filter(el => el.vista === cara);
  const activo = capas.find(el => el.id === idActivo);
  const tieneDiseno = elementos.some(el => el.tipo === "imagen" || el.contenido.trim());
  const pasoActivo = pasoElegido || (!tieneDiseno ? "color" : revisado ? "cotizacion" : "vista");

  useEffect(() => {
    if (enviado) return;
    borradorTemporal = { colorPlayera, elementos, talla, cantidad, cara };
    const temporizador = window.setTimeout(() => {
      try {
        sessionStorage.setItem(claveBorrador, JSON.stringify(borradorTemporal));
      } catch {
        // El editor conserva el borrador en memoria durante esta visita.
      }
    }, 400);
    return () => window.clearTimeout(temporizador);
  }, [colorPlayera, elementos, talla, cantidad, cara, enviado]);

  const guia = modo3D
    ? "Arrastra el maniquí o usa el control de giro. Puedes cambiar el color aquí y volver a editar el estampado cuando quieras."
    : !tieneDiseno
      ? "Elige un color y pulsa Agregar diseño para escribir un texto o subir tu imagen."
      : activo
        ? "Arrastra el elemento seleccionado o usa los controles de posición."
        : "Selecciona un elemento para editarlo o abre la vista 3D para revisar tu diseño.";

  function abrirVista() {
    setModo3D(true);
    if (tieneDiseno) setRevisado(true);
  }

  function irAPaso(paso) {
    const destino = { color: colorRef, diseno: disenoRef, vista: vistaRef, cotizacion: cotizacionRef }[paso].current;
    setPasoElegido(paso);
    if (paso === "vista") abrirVista();
    destino?.focus({ preventScroll: true });
    destino?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function agregarElemento(datos) {
    setPasoElegido(null);
    setRevisado(false);
    const id = crypto.randomUUID();
    setElementos(prev => [...prev, { id, vista: cara, x: 50, y: 40, ...datos }]);
    setIdActivo(id);
    setModo3D(false);
  }

  function agregarImagen(event) {
    const archivo = event.target.files[0];
    event.target.value = "";
    if (!archivo) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(archivo.type) || archivo.size > 2 * 1024 * 1024) {
      mostrarNotificacion("Elige una imagen PNG, JPG o WebP de hasta 2 MB.", "advertencia");
      return;
    }

    setLeyendoImagen(true);
    const lector = new FileReader();
    lector.onload = () => {
      const imagen = new Image();
      imagen.onload = () => {
        agregarElemento({ tipo: "imagen", url: lector.result, nombre: archivo.name, tamano: 120 });
        setLeyendoImagen(false);
      };
      imagen.onerror = () => {
        mostrarNotificacion("No se pudo abrir la imagen.", "error");
        setLeyendoImagen(false);
      };
      imagen.src = lector.result;
    };
    lector.onerror = () => {
      mostrarNotificacion("No se pudo leer la imagen.", "error");
      setLeyendoImagen(false);
    };
    lector.readAsDataURL(archivo);
  }

  function actualizarElemento(id, cambios) {
    setElementos(prev => prev.map(el => el.id === id ? { ...el, ...cambios } : el));
  }

  function mover(id, x, y) {
    actualizarElemento(id, { x: Math.max(30, Math.min(70, x)), y: Math.max(25, Math.min(84, y)) });
  }

  function elegirCara(lado) {
    if (cara !== lado) setIdActivo(null);
    setCara(lado);
    setModo3D(false);
  }

  async function solicitarCotizacion(event) {
    event.preventDefault();
    if (!tieneDiseno || cargando || leyendoImagen || solicitudActiva.current) return;
    const configuracion = { colorPlayera, elementos: elementos.filter(el => el.tipo === "imagen" || el.contenido.trim()) };
    if (!user) {
      try {
        sessionStorage.setItem(claveBorrador, JSON.stringify({ colorPlayera, elementos, talla, cantidad, cara }));
        navigate("/login", { state: { volverAlEditor: true } });
      } catch {
        mostrarNotificacion("El borrador supera el espacio disponible. Reduce el tamaño de las imágenes antes de iniciar sesión.", "advertencia");
      }
      return;
    }

    solicitudActiva.current = true;
    setEnviando(true);
    try {
      if (pedidoPendiente.current?.clienteId !== user.id) {
        const { data, error } = await supabase.from("pedidos").insert({
          cliente_id: user.id,
          total: 0,
          estado: "esperando_pago",
          pago_estado: "revision_cotizacion",
          pago_metodo: "cotizacion",
        }).select("id").single();

        if (error) throw error;
        pedidoPendiente.current = { id: data.id, clienteId: user.id };
      }

      const { error } = await supabase.from("pedido_items").insert({
        pedido_id: pedidoPendiente.current.id,
        titulo: "Playera Personalizada (Solicitud)",
        precio: 0,
        cantidad: Number(cantidad),
        talla,
        es_personalizado: true,
        configuracion,
      });
      if (error) throw error;

      pedidoPendiente.current = null;
      borradorTemporal = undefined;
      setEnviado(true);
      mostrarNotificacion("Solicitud enviada. Puedes seguirla en Mis pedidos.", "exito");
      try { sessionStorage.removeItem(claveBorrador); } catch { /* El pedido ya fue enviado. */ }
      recargarPedidos();
    } catch (error) {
      mostrarNotificacion("No se pudo enviar el diseño. " + error.message, "error");
    } finally {
      solicitudActiva.current = false;
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <main className="pf-page pf-success">
        <h1>¡Diseño enviado!</h1>
        <p>Tu diseñador revisará la solicitud. Abre Mis pedidos para conversar con él y consultar tu cotización.</p>
        <Link className="pf-button pf-primary" to="/mis-pedidos">Ir a Mis pedidos</Link>
      </main>
    );
  }

  return (
    <main className="pf-page">
      <div className="pf-page-heading pf-color-heading pf-ink-pattern">
        <Link className="pf-back" to="/catalogo">← Volver al catálogo</Link>
        <h1>Diseña tu playera</h1>
        <p>Usa el editor para crear tu estampado, pruébalo en el maniquí y pide una cotización cuando esté listo.</p>
      </div>
      <ol className="pf-editor-steps" aria-label="Pasos de personalización">
        {recorrido.map(([paso, nombre], indice) => (
          <li key={paso}>
            <button type="button" aria-current={pasoActivo === paso ? "step" : undefined} onClick={() => irAPaso(paso)}>
              <span className="pf-editor-step-number" aria-hidden="true">{indice + 1}</span>
              {nombre}
            </button>
          </li>
        ))}
      </ol>
      <div className="pf-studio">
        <section className="pf-workspace" aria-label="Vista previa de la playera">
          <div className="pf-workspace-bar">
            <div className="pf-segment" aria-label="Lado de la playera">
              {["frente", "espalda"].map(lado => (
                <button type="button" key={lado} aria-pressed={!modo3D && cara === lado} onClick={() => elegirCara(lado)}>
                  {lado === "frente" ? "Frente" : "Espalda"}
                </button>
              ))}
            </div>
            <button ref={vistaRef} type="button" className={modo3D ? "pf-edit-preview" : "pf-view-toggle"}
              data-sugerido={pasoActivo === "vista" && !modo3D} onClick={() => {
                setPasoElegido(null);
                if (modo3D) setModo3D(false);
                else abrirVista();
              }}>{modo3D ? "Volver a editar" : "Ver en 3D"}</button>
          </div>
          <Playera key={modo3D ? cara : "edicion"} color={colorPlayera} elementos={elementos} cara={cara}
            modo3D={modo3D} anguloInicial={cara === "espalda" ? 180 : 0} activo={idActivo} seleccionar={setIdActivo} mover={mover} />
          {!capas.length && !modo3D && (
            <button type="button" className="pf-print-marker" onClick={() => irAPaso("diseno")}>+ Agregar diseño</button>
          )}
          <div className="pf-tip" role="status">
            <span aria-hidden="true">✦</span>
            <p key={guia}>{guia}</p>
          </div>
        </section>
        <form className="pf-tools" onSubmit={solicitarCotizacion}>
          <fieldset ref={colorRef} tabIndex={-1} data-sugerido={pasoActivo === "color"} disabled={enviando}>
            <legend>1. Elige el color de la playera</legend>
            <div className="pf-swatches">
              {colores.map(([nombre, hex]) => (
                <button key={hex} type="button" title={nombre} aria-label={nombre} aria-pressed={colorPlayera === hex}
                  style={{ backgroundColor: hex }} onClick={() => { setColorPlayera(hex); setPasoElegido(tieneDiseno ? null : "diseno"); }} />
              ))}
              <label className="pf-custom-color" title="Color personalizado">
                <input aria-label="Color personalizado" type="color" value={colorPlayera} onChange={event => {
                  setColorPlayera(event.target.value);
                  setPasoElegido(tieneDiseno ? null : "diseno");
                }} />
              </label>
            </div>
          </fieldset>
          <fieldset ref={disenoRef} tabIndex={-1} data-sugerido={pasoActivo === "diseno"} disabled={enviando || leyendoImagen}>
            <legend>2. Personaliza el {cara === "frente" ? "frente" : "reverso"}</legend>
            <div className="pf-actions">
              <button type="button" className="pf-button pf-action-primary" onClick={() => agregarElemento({ tipo: "texto", contenido: "Tu texto", color: "#24243f", tamano: 32, fuente: "Arial" })}>Escribir texto</button>
              <label className="pf-button pf-upload pf-action-image">
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={agregarImagen} />
                {leyendoImagen ? "Abriendo imagen…" : "Subir imagen"}
              </label>
            </div>
            <small>PNG, JPG o WebP · Hasta 2 MB</small>
            {capas.length > 0 && (
              <label className="pf-field">Elemento del diseño
                <select value={idActivo || ""} onChange={event => { setIdActivo(event.target.value || null); setModo3D(false); }}>
                  <option value="">Elige un elemento</option>
                  {capas.map(el => <option key={el.id} value={el.id}>{el.tipo === "texto" ? el.contenido || "Texto vacío" : el.nombre || "Imagen"}</option>)}
                </select>
              </label>
            )}
            {activo && (
              <div className="pf-layer-controls">
                {activo.tipo === "texto" && (
                  <>
                    <label className="pf-field">Texto
                      <input value={activo.contenido} maxLength={100} onChange={event => actualizarElemento(activo.id, { contenido: event.target.value })} />
                    </label>
                    <div className="pf-actions">
                      <label className="pf-field">Tipografía
                        <select value={activo.fuente} onChange={event => actualizarElemento(activo.id, { fuente: event.target.value })}>
                          {["Arial", "Georgia", "Courier New"].map(fuente => <option key={fuente}>{fuente}</option>)}
                        </select>
                      </label>
                      <label className="pf-field">Color
                        <input type="color" value={activo.color} onChange={event => actualizarElemento(activo.id, { color: event.target.value })} />
                      </label>
                    </div>
                  </>
                )}
                <label className="pf-field">Tamaño
                  <input type="range" min={activo.tipo === "texto" ? 12 : 30} max={activo.tipo === "texto" ? 60 : 160}
                    value={activo.tamano} onChange={event => actualizarElemento(activo.id, { tamano: Number(event.target.value) })} />
                </label>
                <div className="pf-actions">
                  <label className="pf-field">Horizontal
                    <input type="range" min="30" max="70" value={Math.round(activo.x)} onChange={event => mover(activo.id, Number(event.target.value), activo.y)} />
                  </label>
                  <label className="pf-field">Vertical
                    <input type="range" min="25" max="84" value={Math.round(activo.y)} onChange={event => mover(activo.id, activo.x, Number(event.target.value))} />
                  </label>
                </div>
                <button className="pf-remove" type="button" onClick={() => {
                  setElementos(prev => prev.filter(el => el.id !== idActivo));
                  setIdActivo(null);
                }}>Eliminar elemento</button>
              </div>
            )}
          </fieldset>
          <fieldset ref={cotizacionRef} tabIndex={-1} data-sugerido={pasoActivo === "cotizacion"} disabled={enviando}>
            <legend>4. Solicita tu cotización</legend>
            <div className="pf-actions">
              <label className="pf-field">Talla
                <select value={talla} onChange={event => setTalla(event.target.value)}>
                  {tallas.map(opcion => <option key={opcion}>{opcion}</option>)}
                </select>
              </label>
              <label className="pf-field">Cantidad
                <input type="number" min="1" step="1" required value={cantidad} onChange={event => setCantidad(event.target.value)} />
              </label>
            </div>
            <button type="submit" className="pf-button pf-primary pf-submit" disabled={!tieneDiseno || enviando || cargando || leyendoImagen}>
              {enviando ? "Enviando diseño…" : user ? "Solicitar cotización" : "Iniciar sesión para cotizar"}
            </button>
            <small>{user ? "Recibirás la respuesta en Mis pedidos." : "Tu diseño se conserva al iniciar sesión en esta pestaña."}</small>
          </fieldset>
        </form>
      </div>
    </main>
  );
}
