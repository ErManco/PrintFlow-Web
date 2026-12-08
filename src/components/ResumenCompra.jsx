import { useRef } from "react";
import { modalidadesEntrega } from "./DestinoEnvio";

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const importe = valor => mxn.format(Number(String(valor).replace(/^\$/, "")));

export default function ResumenCompra({ items = [], total, subtotal, envio, servicio, modalidad, pedido }) {
  const resumen = useRef(null);

  function imprimir() {
    const contenido = resumen.current.cloneNode(true);
    const marco = document.createElement("iframe");
    marco.className = "pf-print-frame";
    marco.title = "Impresión de la factura de compra";
    marco.referrerPolicy = "no-referrer";
    marco.onload = () => {
      const ventana = marco.contentWindow;
      const documento = marco.contentDocument;
      documento.title = `PrintFlow - Factura ${pedido.id}`;
      const estilo = documento.createElement("style");
      estilo.textContent = `
        @page { margin: 15mm; }
        body { margin: 0; font: 13pt/1.5 system-ui, sans-serif; color: #202039; print-color-adjust: exact; }
        header { padding: 22pt 24pt; border-left: 5pt solid #4f46e5; background: #f0eeff; }
        header .pf-factura-marca { margin: 0 0 6pt; color: #3e36af; font-size: 15pt; font-weight: 750; }
        h2 { margin: 0; font-size: 26pt; line-height: 1.2; }
        header p { margin: 9pt 0 0; }
        table { width: 100%; margin-top: 28pt; border-collapse: collapse; }
        th, td { padding: 13pt 10pt; text-align: left; border-bottom: 1px solid #d9d9e4; vertical-align: top; }
        th { background: #f4f3fb; }
        th:nth-child(2), td:nth-child(2) { text-align: center; }
        th:last-child, td:last-child { text-align: right; white-space: nowrap; }
        tr { break-inside: avoid; }
        dl { margin: 22pt 0 0; break-inside: avoid; }
        dl div { display: flex; justify-content: space-between; gap: 1rem; padding: 8pt 10pt; }
        dl div:last-child { margin-top: 6pt; padding: 13pt 10pt; border-top: 2pt solid #4f46e5; font-size: 17pt; font-weight: 750; }
        dd { margin: 0; white-space: nowrap; }
        small { display: block; margin-top: 3pt; color: #55556d; font-size: 11pt; }
      `;
      documento.head.append(estilo);
      documento.body.append(contenido);
      ventana.addEventListener("afterprint", () => marco.remove(), { once: true });
      ventana.focus();
      ventana.print();
    };
    marco.src = "about:blank";
    document.body.append(marco);
  }

  return (
    <>
      <section className="pf-resumen-compra" ref={resumen}>
        {pedido ? (
          <header className="pf-factura-encabezado">
            <p className="pf-factura-marca">PrintFlow</p>
            <h2>Factura de compra</h2>
            <p>Pedido #{pedido.id} · {pedido.fecha}</p>
            {pedido.cliente && pedido.cliente !== "Cliente desconocido" && <p>Cliente · {pedido.cliente}</p>}
            {modalidad && envio == null && <p>Modalidad de entrega · {modalidadesEntrega[modalidad]}</p>}
          </header>
        ) : <h2>Resumen de compra</h2>}
        {items.length > 0 && <table>
          <thead><tr><th scope="col">Descripción</th><th scope="col">Cantidad</th><th scope="col">Importe</th></tr></thead>
          <tbody>{items.map((item, indice) => {
            const tela = item.configuracion?.tipoTela;
            const detalles = [item.talla && `Talla ${item.talla}`, item.color, tela && `Tela: ${tela}`].filter(Boolean);
            const totalLinea = items.length === 1 && (item.es_personalizado || item.esPersonalizado)
              ? subtotal ?? (envio == null ? total : Number(String(total).replace(/^\$/, "")) - Number(envio))
              : Number(item.precio) * Number(item.cantidad);
            return <tr key={indice}>
              <td>{item.titulo}{detalles.length > 0 && <small>{detalles.join(" · ")}</small>}</td>
              <td>{item.cantidad}</td><td>{importe(totalLinea)}</td>
            </tr>;
          })}</tbody>
        </table>}
        <dl className="pf-quote-breakdown">
          <div><dt>Subtotal de productos</dt><dd>{importe(subtotal ?? total)} MXN</dd></div>
          {envio != null && <div><dt>{modalidadesEntrega[modalidad] ?? "Envío"}{servicio && ` · ${servicio}`}</dt>
            <dd>{modalidad === "recoleccion" ? "Sin cargo" : `${importe(envio)} MXN`}</dd></div>}
          <div><dt>{pedido ? "Total pagado" : "Total a pagar"}</dt><dd><strong>{importe(total)} MXN</strong></dd></div>
        </dl>
      </section>
      {pedido && <button type="button" className="pf-button pf-primary" onClick={imprimir}>Imprimir o guardar factura en PDF</button>}
    </>
  );
}
