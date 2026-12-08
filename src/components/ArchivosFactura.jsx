import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const bucket = "facturas_pedidos";
const formatos = { xml: "application/xml", pdf: "application/pdf" };

export default function ArchivosFactura({ pedidoId, administrar = false }) {
  const [archivos, setArchivos] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let vigente = true;
    supabase.storage.from(bucket).list(String(pedidoId)).then(({ data, error }) => {
      if (!vigente) return;
      if (error) setAviso("No se pudieron consultar los archivos de facturación.");
      else setArchivos(data.map(archivo => archivo.name));
    });
    return () => { vigente = false; };
  }, [pedidoId]);

  async function adjuntar(event, extension) {
    const archivo = event.target.files[0];
    event.target.value = "";
    if (!archivo) return;
    if (!archivo.name.toLowerCase().endsWith(`.${extension}`) || archivo.size === 0 || archivo.size > 10485760) {
      setAviso(`Selecciona un archivo ${extension.toUpperCase()} de hasta 10 MB.`);
      return;
    }
    setOcupado(true);
    const nombre = `factura.${extension}`;
    try {
      const { error } = await supabase.storage.from(bucket).upload(`${pedidoId}/${nombre}`, archivo, {
        contentType: formatos[extension], upsert: true,
      });
      if (error) throw error;
      setArchivos(prev => [...new Set([...(prev || []), nombre])]);
      setAviso(`Factura ${extension.toUpperCase()} disponible para descarga.`);
    } catch (error) {
      setAviso(`No se pudo adjuntar el archivo. ${error.message}`);
    } finally {
      setOcupado(false);
    }
  }

  async function descargar(extension) {
    setOcupado(true);
    setAviso("");
    try {
      const { data, error } = await supabase.storage.from(bucket).download(`${pedidoId}/factura.${extension}`);
      if (error) throw error;
      const url = URL.createObjectURL(data);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `PrintFlow-factura-${pedidoId}.${extension}`;
      document.body.append(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setAviso(`No se pudo descargar la factura. ${error.message}`);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="pf-archivos-factura">
      <h3>Factura fiscal</h3>
      {administrar ? <p>Confirma el cobro en la pasarela y adjunta el CFDI timbrado del pedido.</p>
        : archivos?.length === 0 && <p>La factura estará disponible cuando el equipo adjunte el CFDI.</p>}
      {Object.keys(formatos).map(extension => (
        <div key={extension} className="pf-actions">
          {administrar && <label className="pf-field">Adjuntar {extension.toUpperCase()}
            <input type="file" accept={`.${extension}`} disabled={ocupado || archivos === null}
              onChange={event => adjuntar(event, extension)} />
          </label>}
          {archivos?.includes(`factura.${extension}`) && <button type="button" className="pf-button"
            disabled={ocupado} onClick={() => descargar(extension)}>Descargar {extension.toUpperCase()}</button>}
        </div>
      ))}
      {aviso && <p role="status">{aviso}</p>}
    </section>
  );
}
