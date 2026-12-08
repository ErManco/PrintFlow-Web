import { useCallback, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useNotificaciones } from "../context/NotificacionesContext";
import { usePedidos } from "../context/PedidosContext";
import { supabase } from "../lib/supabase";
import { useInsertRealtime } from "../lib/useInsertRealtime";
import "./AlertasAdmin.css";

const etiquetas = { cotizacion: "Nueva solicitud de cotización", soporte: "Nuevo mensaje de soporte" };
const fecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "short", timeStyle: "short" });

export default function AlertasAdmin() {
  const { mostrarNotificacion } = useNotificaciones();
  const { recargarPedidos } = usePedidos();
  const { key: pagina } = useLocation();
  const panelId = useId();
  const boton = useRef(null);
  const vistas = useRef(null);
  const [estado, setEstado] = useState(null);
  const [error, setError] = useState(null);
  const [marcando, setMarcando] = useState(false);
  const [paginaAbierta, setPaginaAbierta] = useState(null);
  const abierto = pagina === paginaAbierta;
  const pendientes = estado?.alertas.filter(alerta => !alerta.leida) ?? [];
  const total = estado?.sin_leer ?? 0;

  const cargar = useCallback(async signal => {
    const { data, error } = await supabase.rpc("alertas_admin_bandeja").abortSignal(signal);
    return () => {
      setError(error?.code === "PGRST202" || error?.code === "42883" ? "migracion" : error ? "conexion" : null);
      if (error) return;
      const nuevas = vistas.current && data.alertas.filter(alerta => !alerta.leida && !vistas.current.has(alerta.id));
      if (nuevas?.length) {
        mostrarNotificacion(nuevas.length === 1 ? etiquetas[nuevas[0].tipo] : `Tienes ${nuevas.length} alertas nuevas`);
      }
      vistas.current = new Set(data.alertas.map(alerta => alerta.id));
      setEstado(data);
    };
  }, [mostrarNotificacion]);
  const refrescar = useInsertRealtime("alertas_admin", cargar);

  async function marcar(ids) {
    if (!ids.length || marcando) return;
    setMarcando(true);
    try {
      const { error } = await supabase.rpc("alertas_admin_marcar", { ids });
      if (error) {
        mostrarNotificacion("No se pudieron marcar las alertas. Puedes reintentar.", "error");
        return;
      }
      await refrescar.current?.();
    } finally {
      setMarcando(false);
    }
  }

  return (
    <div className="pf-admin-alertas" onKeyDown={event => {
      if (event.key === "Escape" && abierto) {
        setPaginaAbierta(null);
        boton.current?.focus();
      }
    }}>
      <button type="button" className="pf-admin-alertas-trigger" ref={boton} aria-expanded={abierto}
        aria-controls={abierto ? panelId : undefined} aria-label={`Alertas, ${total} sin leer`}
        onClick={() => {
          setPaginaAbierta(abierto ? null : pagina);
          if (!abierto) refrescar.current?.();
        }}>
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" />
        </svg>
        Alertas {total > 0 && <span className="pf-admin-alertas-count" aria-hidden="true">{total > 99 ? "99+" : total}</span>}
      </button>
      {abierto && (
        <section id={panelId} className="pf-admin-alertas-panel" aria-label="Bandeja de alertas">
          <div className="pf-admin-alertas-title">
            <h2>Alertas de administración</h2>
            {pendientes.length > 0 && <button type="button" disabled={marcando} onClick={() => marcar(pendientes.map(alerta => alerta.id))}>
              Marcar visibles como leídas
            </button>}
          </div>
          <div className="pf-admin-alertas-status" role="status">
            {error === "migracion" ? "Aplica la migración de alertas administrativas en Supabase."
              : error ? "No se pudo actualizar la bandeja. Se volverá a intentar automáticamente."
                : !estado ? "Cargando alertas…"
                  : !estado.habilitada ? "Esta cuenta necesita el permiso de soporte de PrintFlow para recibir alertas."
                    : !estado.alertas.length ? "Las nuevas cotizaciones y mensajes aparecerán aquí."
                      : `${total} sin leer`}
          </div>
          {estado?.alertas.length > 0 && (
            <ul>
              {estado.alertas.map(alerta => {
                const cotizacion = alerta.tipo === "cotizacion";
                const destino = cotizacion ? `/pedidos?pedido=${encodeURIComponent(alerta.destino)}`
                  : `/admin/soporte?cliente=${encodeURIComponent(alerta.destino)}`;
                return (
                  <li key={alerta.id} data-leida={alerta.leida}>
                    <Link to={destino} onClick={() => {
                      setPaginaAbierta(null);
                      if (cotizacion) recargarPedidos();
                      if (!alerta.leida) marcar([alerta.id]);
                    }}>
                      <strong>{etiquetas[alerta.tipo]}{!alerta.leida && <span className="pf-alerta-nueva">Sin leer</span>}</strong>
                      <time dateTime={alerta.created_at}>{fecha.format(new Date(alerta.created_at))}</time>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
