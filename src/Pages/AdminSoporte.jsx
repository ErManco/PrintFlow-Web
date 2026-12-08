import { useEffect, useState } from "react";
import { BandejaSoporte } from "../components/Soporte";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import "./PrintFlow.css";

function AccesoSoporte({ usuarioId }) {
  const [estado, setEstado] = useState("cargando");

  useEffect(() => {
    const controlador = new AbortController();
    supabase.rpc("soporte_puede_administrar").abortSignal(controlador.signal).then(({ data, error }) => {
      if (!controlador.signal.aborted) setEstado(error ? "error" : data ? "permitido" : "denegado");
    });
    return () => controlador.abort();
  }, []);

  if (estado === "permitido") return <BandejaSoporte usuarioId={usuarioId} />;
  if (estado === "cargando") return <p role="status">Comprobando permisos…</p>;
  if (estado === "error") return <p role="alert">No se pudo abrir la bandeja. Comprueba que la migración de soporte esté aplicada en Supabase.</p>;
  return <p role="alert">Tu cuenta necesita el permiso de soporte en Supabase para abrir la bandeja.</p>;
}

export default function AdminSoporte() {
  const { user } = useAuth();

  return (
    <main className="pf-page">
      <div className="pf-page-heading">
        <h1>Soporte en vivo</h1>
        <p>Consulta y responde los mensajes de ayuda de tus clientes.</p>
      </div>
      <AccesoSoporte key={user.id} usuarioId={user.id} />
    </main>
  );
}
