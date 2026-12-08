import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { usePedidos } from "../context/PedidosContext";
import { supabase } from "../lib/supabase";
import Playera from "../components/Playera";
import Estampa from "../components/Estampa";
import { figuras, nombreDeCapa, patrones } from "../components/estampados";
import "./PrintFlow.css";

const claveBorrador = "printflow-borrador";
let borradorTemporal;

const recorrido = [
  ["color", "Color"], ["diseno", "Diseño"], ["vista", "Vista 3D"], ["cotizacion", "Cotización"],
];
const colores = [
  ["Blanco", "#ffffff"], ["Negro", "#222333"], ["Lavanda", "#b4a5ef"],
  ["Menta", "#a9d7bf"], ["Arena", "#e8caa3"], ["Azul cielo", "#9fd6eb"],
];
const tallas = ["S", "M", "L", "XL"];
const coloresEstampa = { color: "#6335b9", colorSecundario: "#fff0b5" };
const bibliotecas = { figura: figuras, patron: patrones };

function anguloDelLado(lado) {
  return lado === "espalda" ? 180 : 0;
}

function colorInicialDeTexto(colorPlayera) {
  const hex = /^#[0-9a-f]{6}$/i.test(colorPlayera) ? Number.parseInt(colorPlayera.slice(1), 16) : 0xffffff;
  const brillo = (hex >> 16) * .299 + ((hex >> 8) & 255) * .587 + (hex & 255) * .114;
  return brillo > 135 ? "#24243f" : "#ffffff";
}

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
  const [angulo, setAngulo] = useState(() => anguloDelLado(borrador.cara));
  const [vistaPlana, setVistaPlana] = useState(false);
  const [biblioteca, setBiblioteca] = useState(null);
  const [pasoActivo, setPasoActivo] = useState(() => borrador.elementos?.length ? "diseno" : "color");
  const colorRef = useRef(null);
  const disenoRef = useRef(null);
  const vistaRef = useRef(null);
  const cotizacionRef = useRef(null);
  const [leyendoImagen, setLeyendoImagen] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const pedidoPendiente = useRef(null);
  const solicitudActiva = useRef(false);
  const capas = elementos.filter(el => (el.vista || "frente") === cara);
  const activo = capas.find(el => el.id === idActivo);
  const conContenido = el => el.tipo !== "texto" || Boolean(el.contenido.trim());
  const tieneDiseno = elementos.some(conContenido);
  const nivelActivo = capas.indexOf(activo);
  const nombreColor = colores.find(([, hex]) => hex === colorPlayera)?.[0] || colorPlayera.toUpperCase();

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

  const guia = {
    color: "Elige una muestra o usa el selector de color. La playera se actualiza al instante.",
    diseno: activo
      ? vistaPlana ? "Arrastra la capa en el lienzo o muévela con las flechas del teclado." : "Ajusta la capa desde el panel. Para arrastrarla con precisión, abre el lienzo 2D."
      : "Elige Frente o Espalda y añade texto, imágenes, figuras o estampados.",
    vista: "Arrastra la playera o usa el deslizador para girarla. Acércate para revisar el estampado y usa Centrar para volver al lado elegido.",
    cotizacion: "Elige la talla y la cantidad para solicitar tu cotización.",
  }[pasoActivo];

  function irAPaso(paso) {
    const destino = { color: colorRef, diseno: disenoRef, vista: vistaRef, cotizacion: cotizacionRef }[paso].current;
    setPasoActivo(paso);
    if (paso === "diseno") setAngulo(anguloDelLado(cara));
    if (paso === "vista") setVistaPlana(false);
    destino?.focus({ preventScroll: true });
    destino?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function enfocarEstampado() {
    setPasoActivo("diseno");
    const objetivo = anguloDelLado(cara);
    setAngulo(actual => Math.abs(((actual - objetivo + 540) % 360) - 180) <= 45 ? actual : objetivo);
  }

  function seleccionarElemento(id) {
    setIdActivo(id);
    enfocarEstampado();
  }

  function cambiarColor(color) {
    setColorPlayera(color);
    setPasoActivo("color");
  }

  function agregarElemento(datos) {
    const id = crypto.randomUUID();
    setElementos(prev => [...prev, { id, vista: cara, x: 50, y: 40, ...datos }]);
    setCara(cara);
    seleccionarElemento(id);
  }

  function duplicarCapa() {
    const { id, ...copia } = activo;
    agregarElemento({ ...copia, x: Math.min(70, copia.x + 4), y: Math.min(84, copia.y + 4) });
  }

  function moverCapa(pasos) {
    const destino = capas[nivelActivo + pasos];
    if (!destino) return;
    setElementos(prev => {
      const siguiente = [...prev];
      const origen = prev.findIndex(el => el.id === activo.id);
      const objetivo = prev.findIndex(el => el.id === destino.id);
      [siguiente[origen], siguiente[objetivo]] = [siguiente[objetivo], siguiente[origen]];
      return siguiente;
    });
    enfocarEstampado();
  }

  function agregarImagen(archivo) {
    if (!archivo || leyendoImagen || enviando) return;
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
    enfocarEstampado();
  }

  function mover(id, x, y) {
    actualizarElemento(id, { x: Math.max(30, Math.min(70, x)), y: Math.max(25, Math.min(84, y)) });
  }

  function elegirCara(lado) {
    if (cara !== lado) setIdActivo(null);
    setCara(lado);
    setAngulo(anguloDelLado(lado));
  }

  async function solicitarCotizacion(event) {
    event.preventDefault();
    if (!tieneDiseno || cargando || leyendoImagen || solicitudActiva.current) return;
    const configuracion = { colorPlayera, elementos: elementos.filter(conContenido) };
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
      <div className="pf-page-heading pf-color-heading">
        <Link className="pf-back" to="/catalogo">← Volver al catálogo</Link>
        <h1>Diseña tu playera</h1>
        <p>Elige el color, personaliza frente y espalda y revisa el resultado en 3D antes de cotizar.</p>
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
        <section className="pf-workspace" ref={vistaRef} tabIndex={-1} data-sugerido={pasoActivo === "vista"} aria-label="Vista previa de la playera">
          <div className="pf-workspace-bar">
            <div className="pf-segment" role="group" aria-label="Lado para editar">
              {["frente", "espalda"].map(lado => (
                <button type="button" key={lado} aria-pressed={cara === lado} onClick={() => elegirCara(lado)}>
                  {lado === "frente" ? "Frente" : "Espalda"}
                </button>
              ))}
            </div>
            <div className="pf-segment pf-view-switch" role="group" aria-label="Tipo de vista">
              <button type="button" aria-pressed={!vistaPlana} onClick={() => setVistaPlana(false)}>Playera 3D</button>
              <button type="button" aria-pressed={vistaPlana} onClick={() => { setVistaPlana(true); setPasoActivo("diseno"); }}>Lienzo 2D</button>
            </div>
            <button type="button" className="pf-edit-preview" onClick={() => irAPaso(
              pasoActivo === "vista" && tieneDiseno ? "cotizacion" : "diseno"
            )}>{pasoActivo === "vista" && tieneDiseno ? "Continuar a cotización" : "Editar estampado"}</button>
          </div>
          <Playera color={colorPlayera} elementos={elementos} cara={cara} modo3D={!vistaPlana} angulo={angulo}
            cambiarAngulo={setAngulo} activo={idActivo} seleccionar={seleccionarElemento} mover={mover} controles />
          <div className="pf-tip" role="status">
            <span aria-hidden="true">✦</span>
            <p key={guia}>{guia}</p>
          </div>
        </section>
        <form className="pf-tools" onSubmit={solicitarCotizacion}>
          <fieldset ref={colorRef} tabIndex={-1} data-sugerido={pasoActivo === "color"} disabled={enviando}>
            <legend>1. Elige el color de la playera</legend>
            <p className="pf-swatch-caption">Color actual <strong>{nombreColor}</strong></p>
            <div className="pf-swatches">
              {colores.map(([nombre, hex]) => (
                <button key={hex} type="button" title={nombre} aria-label={nombre} aria-pressed={colorPlayera === hex}
                  style={{ backgroundColor: hex }} onClick={() => cambiarColor(hex)} />
              ))}
              <label className="pf-custom-color" title="Color personalizado">
                <input aria-label="Color personalizado" type="color" value={colorPlayera} onChange={event => cambiarColor(event.target.value)} />
              </label>
            </div>
            <button type="button" className="pf-button pf-next-step" onClick={() => irAPaso("diseno")}>Continuar al diseño →</button>
          </fieldset>
          <fieldset ref={disenoRef} tabIndex={-1} data-sugerido={pasoActivo === "diseno"} disabled={enviando || leyendoImagen}>
            <legend>2. Personaliza el {cara === "frente" ? "frente" : "reverso"}</legend>
            <div className="pf-actions">
              <button type="button" className="pf-button pf-action-primary" onClick={() => agregarElemento({
                tipo: "texto", contenido: "Tu texto", color: colorInicialDeTexto(colorPlayera), tamano: 32, fuente: "Arial",
              })}>Escribir texto</button>
              <button type="button" className="pf-button pf-library-toggle" aria-expanded={biblioteca === "figura"}
                onClick={() => { setBiblioteca(biblioteca === "figura" ? null : "figura"); setPasoActivo("diseno"); }}>Figuras</button>
              <button type="button" className="pf-button pf-library-toggle" aria-expanded={biblioteca === "patron"}
                onClick={() => { setBiblioteca(biblioteca === "patron" ? null : "patron"); setPasoActivo("diseno"); }}>Estampados</button>
            </div>
            <label className="pf-upload pf-dropzone"
              onDragOver={event => event.preventDefault()}
              onDrop={event => {
                event.preventDefault();
                agregarImagen(event.dataTransfer.files[0]);
              }}>
              <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Subir imagen para estampar"
                onChange={event => {
                  const archivo = event.target.files[0];
                  event.target.value = "";
                  agregarImagen(archivo);
                }} />
              <strong>{leyendoImagen ? "Abriendo imagen…" : "Subir o arrastrar una imagen"}</strong>
              <small>PNG, JPG o WebP · Hasta 2 MB</small>
            </label>
            {biblioteca && (
              <div className="pf-art-library" role="group" aria-label={biblioteca === "figura" ? "Figuras disponibles" : "Estampados disponibles"}>
                {bibliotecas[biblioteca].map(([estilo, nombre]) => (
                  <button className="pf-library-item" key={estilo} type="button" onClick={() => agregarElemento({
                    tipo: biblioteca, estilo, tamano: biblioteca === "figura" ? 65 : 118, ...coloresEstampa,
                  })}>
                    <Estampa elemento={{ tipo: biblioteca, estilo, ...coloresEstampa }} />
                    {nombre}
                  </button>
                ))}
              </div>
            )}
            {capas.length > 0 && (
              <section className="pf-layers" aria-label={`Capas del ${cara === "frente" ? "frente" : "reverso"}`}>
                <h2>Capas <span>{capas.length}</span></h2>
                <ul>
                  {[...capas].reverse().map(el => (
                    <li key={el.id}><button type="button" aria-pressed={el.id === idActivo} onClick={() => seleccionarElemento(el.id)}>
                      <span aria-hidden="true">{{ texto: "T", imagen: "▧", figura: "◈", patron: "▦" }[el.tipo]}</span>
                      {nombreDeCapa(el)}
                    </button></li>
                  ))}
                </ul>
              </section>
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
                {(activo.tipo === "figura" || activo.tipo === "patron") && (
                  <div className="pf-actions">
                    <label className="pf-field">Color principal
                      <input type="color" value={activo.color} onChange={event => actualizarElemento(activo.id, { color: event.target.value })} />
                    </label>
                    {activo.tipo === "patron" && (
                      <label className="pf-field">Color secundario
                        <input type="color" value={activo.colorSecundario} onChange={event => actualizarElemento(activo.id, { colorSecundario: event.target.value })} />
                      </label>
                    )}
                  </div>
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
                <div className="pf-actions">
                  <label className="pf-field">Rotación · {activo.rotacion || 0}°
                    <input type="range" min="-180" max="180" value={activo.rotacion || 0}
                      onChange={event => actualizarElemento(activo.id, { rotacion: Number(event.target.value) })} />
                  </label>
                  <label className="pf-field">Opacidad · {activo.opacidad ?? 100}%
                    <input type="range" min="10" max="100" value={activo.opacidad ?? 100}
                      onChange={event => actualizarElemento(activo.id, { opacidad: Number(event.target.value) })} />
                  </label>
                </div>
                <div className="pf-actions pf-layer-actions">
                  <button type="button" className="pf-button" onClick={duplicarCapa}>Duplicar</button>
                  <button type="button" className="pf-button" disabled={nivelActivo === capas.length - 1} onClick={() => moverCapa(1)}>Subir capa</button>
                  <button type="button" className="pf-button" disabled={nivelActivo === 0} onClick={() => moverCapa(-1)}>Bajar capa</button>
                </div>
                <button className="pf-remove" type="button" onClick={() => {
                  setElementos(prev => prev.filter(el => el.id !== idActivo));
                  seleccionarElemento(null);
                }}>Eliminar elemento</button>
              </div>
            )}
            {tieneDiseno && <button type="button" className="pf-button pf-next-step" onClick={() => irAPaso("vista")}>Revisar diseño en 3D →</button>}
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
