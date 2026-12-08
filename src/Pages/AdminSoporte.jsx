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
      if (controlador.signal.aborted) return;
      if (error?.code === "PGRST202" || error?.code === "42883") setEstado("sin-migracion");
      else setEstado(error ? "error" : data ? "permitido" : "denegado");
    });
    return () => controlador.abort();
  }, []);

  if (estado === "permitido") return <BandejaSoporte usuarioId={usuarioId} />;
  if (estado === "cargando") return <p role="status">Comprobando permisos…</p>;
  if (estado === "sin-migracion") return <p role="alert">La función de soporte no está disponible. Aplica la migración 20261207000000_soporte_en_vivo.sql en el proyecto Supabase que usa PrintFlow y vuelve a abrir esta página.</p>;
  if (estado === "error") return <p role="alert">No se pudo comprobar el acceso a la bandeja. Revisa la conexión con Supabase y recarga la página.</p>;
  return <p role="alert">La bandeja está instalada. Asigna el permiso de soporte a esta cuenta de administrador siguiendo la sección «Soporte en vivo» del README.</p>;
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
