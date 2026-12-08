import { useEffect, useId, useRef } from "react";
import { supabase } from "./supabase";

export function useInsertRealtime(tabla, cargar, filtro) {
  const id = useId();
  const actualizar = useRef(null);
  const suscripcion = useRef(0);

  useEffect(() => {
    const abortar = new AbortController();
    let version = 0;
    async function refrescar() {
      const actual = ++version;
      const aplicar = await cargar(abortar.signal);
      if (!abortar.signal.aborted && actual === version) aplicar();
    }
    actualizar.current = refrescar;
    const config = { event: "INSERT", schema: "public", table: tabla };
    if (filtro) config.filter = filtro;
    const canal = supabase.channel(`${tabla}-${id}-${++suscripcion.current}`)
      .on("postgres_changes", config, refrescar)
      .subscribe(estado => {
        if (!abortar.signal.aborted && estado === "SUBSCRIBED") refrescar();
      });
    refrescar();
    const intervalo = window.setInterval(() => {
      if (!document.hidden) refrescar();
    }, 20000);
    window.addEventListener("focus", refrescar);
    return () => {
      actualizar.current = null;
      abortar.abort();
      window.clearInterval(intervalo);
      window.removeEventListener("focus", refrescar);
      supabase.removeChannel(canal);
    };
  }, [cargar, filtro, id, tabla]);

  return actualizar;
}
