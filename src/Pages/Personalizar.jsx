import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { usePedidos } from "../context/PedidosContext";
import { supabase } from "../lib/supabase";
import Playera from "../components/Playera";
import DestinoEnvio, { ElegirEntrega, enlaceValido } from "../components/DestinoEnvio";
import LienzoEstampado from "../components/LienzoEstampado";
import { capaContinua, cortes } from "../components/superficies";
import Estampa from "../components/Estampa";
import { esPatronCompleto, figuras, nombreDeCapa, patrones } from "../components/estampados";
import "./PrintFlow.css";

const claveBorrador = "printflow-borrador";
let borradorTemporal;

const recorrido = [
  ["color", "Prenda"], ["diseno", "Diseño"], ["vista", "Vista 3D"], ["cotizacion", "Cotización"],
];
const colores = [
  ["Blanco", "#ffffff"], ["Negro", "#222333"], ["Lavanda", "#b4a5ef"],
  ["Menta", "#a9d7bf"], ["Arena", "#e8caa3"], ["Azul cielo", "#9fd6eb"],
];
const tallas = ["S", "M", "L", "XL"];
const telas = ["Algodón", "Poliéster", "Mezcla de algodón y poliéster"];
const coloresEstampa = { color: "#6335b9", colorSecundario: "#fff0b5" };
const bibliotecas = { figura: figuras, patron: patrones };

function anguloDeZona(zona, x = 50) {
  if (zona === "manga-izquierda") return 90;
  if (zona === "manga-derecha") return 270;
  return ((x - 50) * 3.6 + 360) % 360;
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
  const [elementos, setElementos] = useState(() => (borrador.elementos || []).map(capaContinua));
  const [corte, setCorte] = useState(() =>
    cortes.find(([id]) => id === borrador.corte)?.[0] ?? cortes[0][0]
  );
  const [zona, setZona] = useState("cuerpo");
  const [tipoTela, setTipoTela] = useState(() => telas.includes(borrador.tipoTela) ? borrador.tipoTela : "");
  const [talla, setTalla] = useState(borrador.talla || "M");
  const [cantidad, setCantidad] = useState(borrador.cantidad || 1);
  const [codigoPostal, setCodigoPostal] = useState(borrador.codigoPostal || "");
  const [ubicacion, setUbicacion] = useState(borrador.ubicacion || "");
  const [direccion, setDireccion] = useState(borrador.direccion || "");
  const [entrega, setEntrega] = useState(borrador.entrega || "");
  const [idActivo, setIdActivo] = useState(null);
  const [angulo, setAngulo] = useState(0);
  const [vistaPlana, setVistaPlana] = useState(false);
  const [biblioteca, setBiblioteca] = useState(null);
  const [coberturaNueva, setCoberturaNueva] = useState("prenda");
  const [pasoActivo, setPasoActivo] = useState(() => borrador.elementos?.length ? "diseno" : "color");
  const colorRef = useRef(null);
  const disenoRef = useRef(null);
  const vistaRef = useRef(null);
  const cotizacionRef = useRef(null);
  const textoRef = useRef(null);
  const enfocarTexto = useRef(false);
  const [leyendoImagen, setLeyendoImagen] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const pedidoPendiente = useRef(null);
  const solicitudActiva = useRef(false);
  const capas = corte === "sin-mangas" ? elementos.filter(el => el.superficie === "cuerpo") : elementos;
  const activo = capas.find(el => el.id === idActivo);
  const patronCompleto = esPatronCompleto(activo);
  const conContenido = el => el.tipo !== "texto" || Boolean(el.contenido.trim());
  const tieneDiseno = capas.some(conContenido);
  const nivelActivo = capas.indexOf(activo);
  const nombreColor = colores.find(([, hex]) => hex === colorPlayera)?.[0] || colorPlayera.toUpperCase();

  useEffect(() => {
    if (enviado) return;
    borradorTemporal = { colorPlayera, elementos, talla, cantidad, corte, tipoTela, codigoPostal, ubicacion, direccion, entrega };
    const temporizador = window.setTimeout(() => {
      try {
        sessionStorage.setItem(claveBorrador, JSON.stringify(borradorTemporal));
      } catch {
        // El editor conserva el borrador en memoria durante esta visita.
      }
    }, 400);
    return () => window.clearTimeout(temporizador);
  }, [colorPlayera, elementos, talla, cantidad, corte, tipoTela, codigoPostal, ubicacion, direccion, entrega, enviado]);

  useEffect(() => {
    if (!enfocarTexto.current || !textoRef.current) return;
    enfocarTexto.current = false;
    textoRef.current.focus();
    textoRef.current.select();
  }, [idActivo]);

  function irAPaso(paso) {
    const destino = { color: colorRef, diseno: disenoRef, vista: vistaRef, cotizacion: cotizacionRef }[paso].current;
    setPasoActivo(paso);
    if (paso === "vista") setVistaPlana(false);
    destino?.focus({ preventScroll: true });
    destino?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function enfocarEstampado(superficie = zona, x) {
    setPasoActivo("diseno");
    setZona(superficie);
    setAngulo(anguloDeZona(superficie, x));
  }

  function seleccionarElemento(id) {
    setIdActivo(id);
    const capa = capas.find(el => el.id === id);
    if (capa) enfocarEstampado(capa.superficie, capa.x);
  }

  function cambiarColor(color) {
    setColorPlayera(color);
    setPasoActivo("color");
  }

  function agregarElemento(datos) {
    const id = crypto.randomUUID();
    const capa = { id, superficie: zona, x: zona === "cuerpo" ? ((angulo + 180) % 360) / 3.6 : 50, y: 37, ...datos };
    setElementos(prev => esPatronCompleto(capa) ? [capa, ...prev.filter(el => !esPatronCompleto(el))] : [...prev, capa]);
    setIdActivo(id);
    if (esPatronCompleto(capa)) {
      setPasoActivo("diseno");
    } else enfocarEstampado(capa.superficie, capa.x);
  }

  function agregarTexto() {
    enfocarTexto.current = true;
    agregarElemento({ tipo: "texto", contenido: "", color: colorInicialDeTexto(colorPlayera), tamano: 32, fuente: "Arial" });
  }

  function cambiarCobertura(cobertura) {
    const capa = { ...activo, cobertura };
    setElementos(prev => cobertura === "prenda"
      ? [{ ...capa, superficie: "cuerpo" }, ...prev.filter(el => el.id !== capa.id && !esPatronCompleto(el))]
      : prev.map(el => el.id === capa.id ? capa : el));
    setPasoActivo("diseno");
  }

  function duplicarCapa() {
    const { id, ...copia } = activo;
    agregarElemento({ ...copia, x: (copia.x + 4) % 100, y: Math.min(100, copia.y + 4) });
  }

  function moverCapa(pasos) {
    const destino = capas[nivelActivo + pasos];
    if (!destino || esPatronCompleto(destino)) return;
    setElementos(prev => {
      const siguiente = [...prev];
      const origen = prev.findIndex(el => el.id === activo.id);
      const objetivo = prev.findIndex(el => el.id === destino.id);
      [siguiente[origen], siguiente[objetivo]] = [siguiente[objetivo], siguiente[origen]];
      return siguiente;
    });
    setPasoActivo("diseno");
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
    setPasoActivo("diseno");
  }

  function mover(id, x, y) {
    colocar(capas.find(el => el.id === id)?.superficie || zona, x, y, id);
  }

  function colocar(superficie, x, y, id = activo?.id, ajustarVista = true) {
    if (!id || esPatronCompleto(capas.find(el => el.id === id))) {
      setZona(superficie);
      return;
    }
    const posicion = ((x % 100) + 100) % 100;
    actualizarElemento(id, { superficie, x: posicion, y: Math.max(0, Math.min(100, y)) });
    setZona(superficie);
    if (ajustarVista) enfocarEstampado(superficie, posicion);
  }

  function cambiarCorte(nuevo) {
    setCorte(nuevo);
    if (nuevo === "sin-mangas") {
      setZona("cuerpo");
      if (activo?.superficie !== "cuerpo") setIdActivo(null);
    }
    setPasoActivo("color");
  }

  async function solicitarCotizacion(event) {
    event.preventDefault();
    if (!tieneDiseno || cargando || leyendoImagen || solicitudActiva.current) return;
    if (!entrega || !telas.includes(tipoTela)) return;
    const enlace = entrega === "envio" && ubicacion ? enlaceValido(ubicacion) : null;
    if (entrega === "envio" && ubicacion && !enlace) {
      mostrarNotificacion("Pega un enlace válido de Google Maps o deja vacío el enlace de entrega.", "advertencia");
      return;
    }
    const configuracion = { colorPlayera, corte, tipoTela, elementos: capas.filter(conContenido), modalidadEntrega: entrega,
      ...(entrega === "envio" && { codigoPostalEnvio: codigoPostal, ubicacionEnvio: enlace || undefined, direccionEnvio: direccion.trim() || undefined }) };
    if (!user) {
      try {
        sessionStorage.setItem(claveBorrador, JSON.stringify({ colorPlayera, elementos, talla, cantidad, corte, tipoTela, codigoPostal, ubicacion, direccion, entrega }));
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

  const mapa = <LienzoEstampado corte={corte} color={colorPlayera} elementos={capas} zona={zona} activo={idActivo}
    cambiarZona={setZona} seleccionar={seleccionarElemento} mover={mover} colocar={colocar} />;

  if (enviado) {
    return (
      <main className="pf-page pf-success">
        <h1>¡Diseño enviado!</h1>
        <p>En Mis pedidos puedes consultar tu cotización y acordar por chat si prefieres envío, entrega local o recolección.</p>
        <Link className="pf-button pf-primary" to="/mis-pedidos">Ir a Mis pedidos</Link>
      </main>
    );
  }

  return (
    <main className="pf-page">
      <div className="pf-page-heading pf-color-heading">
        <Link className="pf-back" to="/catalogo">← Volver al catálogo</Link>
        <h1 className="pf-editor-title">Diseña <em>tu playera.</em></h1>
        <p>Elige el corte, coloca tu estampado donde quieras y revisa el resultado en 3D antes de cotizar.</p>
      </div>
      <ol className="pf-editor-steps" aria-label="Pasos de personalización">
        {recorrido.map(([paso, nombre], indice) => (
          <li key={paso} data-paso={paso}>
            <button type="button" aria-current={pasoActivo === paso ? "step" : undefined} onClick={() => irAPaso(paso)}>
              <span className="pf-editor-step-number" aria-hidden="true">{indice + 1}</span>
              <span><strong>{nombre}</strong><small>{{
                color: "Escoge modelo, tela y color", diseno: "Añade texto, imágenes o patrones",
                vista: "Gira y revisa el resultado", cotizacion: "Indica talla, cantidad y destino",
              }[paso]}</small></span>
            </button>
          </li>
        ))}
      </ol>
      <div className="pf-studio">
        <section className="pf-workspace" ref={vistaRef} tabIndex={-1} data-sugerido={pasoActivo === "vista"} aria-label="Vista previa de la playera">
          <div className="pf-workspace-bar">
            <div className="pf-segment pf-view-switch" role="group" aria-label="Tipo de vista">
              <button type="button" aria-pressed={!vistaPlana} onClick={() => setVistaPlana(false)}>Playera 3D</button>
              <button type="button" aria-pressed={vistaPlana} onClick={() => { setVistaPlana(true); setPasoActivo("diseno"); }}>Mapa de impresión</button>
            </div>
            <button type="button" className="pf-edit-preview" onClick={() => irAPaso(
              pasoActivo === "vista" && tieneDiseno ? "cotizacion" : "diseno"
            )}>{pasoActivo === "vista" && tieneDiseno ? "Continuar a cotización" : "Editar estampado"}</button>
          </div>
          {vistaPlana ? mapa : <Playera color={colorPlayera} elementos={capas} corte={corte} modo3D angulo={angulo}
            seleccionarEnPrenda={(id, superficie) => { setIdActivo(id); setZona(superficie); setPasoActivo("diseno"); }}
            moverEnPrenda={(id, superficie, x, y) => colocar(superficie, x, y, id, false)}
            cambiarAngulo={setAngulo} alternativa={mapa} controles />}
          <div className="pf-edit-map">
            <p className="pf-edit-map-root" role="status">
              {activo ? <>Capa activa <strong>{nombreDeCapa(activo)}</strong></> : "Coloca tu diseño"}
            </p>
            <ul className="pf-edit-map-branches">
              <li><strong>Elige</strong><span>Haz clic en un elemento o selecciónalo en Capas.</span></li>
              <li><strong>Mueve</strong><span>{patronCompleto ? "El fondo cubre toda la prenda." :
                vistaPlana ? "Arrastra la capa o elige un punto del mapa." : "Arrastra el elemento sobre la tela."}</span></li>
              <li><strong>{vistaPlana ? "Revisa en 3D" : "Gira"}</strong><span>{vistaPlana ?
                "Abre Playera 3D para revisar el resultado." : "Usa la barra debajo de la playera."}</span></li>
            </ul>
          </div>
        </section>
        <form className="pf-tools" onSubmit={solicitarCotizacion}>
          <fieldset ref={colorRef} tabIndex={-1} data-sugerido={pasoActivo === "color"} disabled={enviando}>
            <legend>1. Modelo, tela y color</legend>
            <div className="pf-actions pf-cut-options" role="group" aria-label="Modelo de camiseta">
              {cortes.map(([id, texto]) => (
                <button className="pf-button" key={id} type="button" aria-pressed={id === corte} onClick={() => cambiarCorte(id)}>{texto}</button>
              ))}
            </div>
            {corte === "sin-mangas" && elementos.length > capas.length && <small>Las capas de manga se guardan en el borrador para cuando vuelvas a manga corta.</small>}
            <label className="pf-field">Tipo de tela
              <select required value={tipoTela} onChange={event => setTipoTela(event.target.value)}>
                <option value="" disabled>Selecciona una tela</option>
                {telas.map(tela => <option key={tela}>{tela}</option>)}
              </select>
            </label>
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
            <legend>2. Personaliza la prenda</legend>
            <div className="pf-actions">
              <button type="button" className="pf-button pf-action-primary" onClick={agregarTexto}>+ Agregar texto</button>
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
            {biblioteca === "patron" && (
              <div className="pf-pattern-mode">
                <strong>¿Dónde se aplica el patrón?</strong>
                <div className="pf-actions" role="group" aria-label="Cobertura del nuevo estampado">
                  <button type="button" className="pf-button" aria-pressed={coberturaNueva === "prenda"} onClick={() => setCoberturaNueva("prenda")}>Toda la playera</button>
                  <button type="button" className="pf-button" aria-pressed={coberturaNueva === "parche"} onClick={() => setCoberturaNueva("parche")}>Parche movible</button>
                </div>
                <small>{coberturaNueva === "prenda" ? "El patrón se repite en toda la tela y queda debajo de las otras capas. Elegir otro patrón reemplaza el fondo." : "Coloca un recuadro estampado y muévelo como una imagen."}</small>
              </div>
            )}
            {biblioteca && (
              <div className="pf-art-library" role="group" aria-label={biblioteca === "figura" ? "Figuras disponibles" : "Estampados disponibles"}>
                {bibliotecas[biblioteca].map(([estilo, nombre]) => (
                  <button className="pf-library-item" key={estilo} type="button" onClick={() => agregarElemento({
                    tipo: biblioteca, estilo, tamano: biblioteca === "figura" ? 65 : 118, ...coloresEstampa,
                    ...(biblioteca === "patron" && coberturaNueva === "prenda" ? { superficie: "cuerpo", cobertura: "prenda" } : {}),
                  })}>
                    <Estampa elemento={{ tipo: biblioteca, estilo, ...coloresEstampa }} />
                    {nombre}
                  </button>
                ))}
              </div>
            )}
            {capas.length > 0 && (
              <section className="pf-layers" aria-label="Capas de la prenda">
                <h2>Capas <span>{capas.length}</span></h2>
                <button type="button" onClick={agregarTexto}>+ Agregar otro texto</button>
                <ul>
                  {[...capas].reverse().map(el => (
                    <li key={el.id}><button type="button" aria-pressed={el.id === idActivo} onClick={() => seleccionarElemento(el.id)}>
                      <span aria-hidden="true">{{ texto: "T", imagen: "▧", figura: "◈", patron: "▦" }[el.tipo]}</span>
                      {nombreDeCapa(el)}
                      {esPatronCompleto(el) && " · Fondo completo"}
                    </button></li>
                  ))}
                </ul>
              </section>
            )}
            {activo && (
              <div className="pf-layer-controls">
                {activo.tipo === "patron" && (
                  <label className="pf-field">Cobertura del estampado
                    <select value={patronCompleto ? "prenda" : "parche"} onChange={event => cambiarCobertura(event.target.value)}>
                      <option value="prenda">Toda la playera</option>
                      <option value="parche">Parche movible</option>
                    </select>
                  </label>
                )}
                {activo.tipo === "texto" && (
                  <>
                    <label className="pf-field">Texto
                      <input ref={textoRef} value={activo.contenido} placeholder="Escribe el texto de esta capa" maxLength={100}
                        onChange={event => actualizarElemento(activo.id, { contenido: event.target.value })} />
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
                <label className="pf-field">{patronCompleto ? "Escala de repetición" : "Tamaño"}
                  <input type="range" min={patronCompleto ? 40 : activo.tipo === "texto" ? 12 : 30} max={patronCompleto ? 300 : activo.tipo === "texto" ? 60 : 160}
                    value={activo.tamano} onChange={event => actualizarElemento(activo.id, { tamano: Number(event.target.value) })} />
                </label>
                <div className="pf-actions">
                  {!patronCompleto && <label className="pf-field">Rotación · {activo.rotacion || 0}°
                    <input type="range" min="-180" max="180" value={activo.rotacion || 0}
                      onChange={event => actualizarElemento(activo.id, { rotacion: Number(event.target.value) })} />
                  </label>}
                  <label className="pf-field">Opacidad · {activo.opacidad ?? 100}%
                    <input type="range" min="10" max="100" value={activo.opacidad ?? 100}
                      onChange={event => actualizarElemento(activo.id, { opacidad: Number(event.target.value) })} />
                  </label>
                </div>
                {!patronCompleto && <div className="pf-actions pf-layer-actions">
                  <button type="button" className="pf-button" onClick={duplicarCapa}>Duplicar</button>
                  <button type="button" className="pf-button" disabled={nivelActivo === capas.length - 1} onClick={() => moverCapa(1)}>Subir capa</button>
                  <button type="button" className="pf-button" disabled={nivelActivo === 0 || esPatronCompleto(capas[nivelActivo - 1])} onClick={() => moverCapa(-1)}>Bajar capa</button>
                </div>}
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
            {tipoTela && <p>Tela solicitada · {tipoTela}</p>}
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
            <ElegirEntrega valor={entrega} cambiar={setEntrega} />
            {entrega === "envio" && <DestinoEnvio codigoPostal={codigoPostal} cambiarPostal={setCodigoPostal}
              ubicacion={ubicacion} cambiarUbicacion={setUbicacion} direccion={direccion} cambiarDireccion={setDireccion} />}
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
