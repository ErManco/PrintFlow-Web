import { useRef } from "react";

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const importe = valor => mxn.format(Number(String(valor).replace(/^\$/, "")));

export default function ResumenCompra({ items = [], total, subtotal, envio, servicio, pedido }) {
  const resumen = useRef(null);

  function imprimir() {
    const contenido = resumen.current.cloneNode(true);
    const marco = document.createElement("iframe");
    marco.className = "pf-print-frame";
    marco.title = "Impresión del comprobante de compra";
    marco.referrerPolicy = "no-referrer";
    marco.onload = () => {
      const ventana = marco.contentWindow;
      const documento = marco.contentDocument;
      documento.title = `PrintFlow - Comprobante ${pedido.id}`;
      const estilo = documento.createElement("style");
      estilo.textContent = `@page { margin: 18mm } body { font: 14px system-ui; color: #202039; } h2 { margin: 0 0 12px; }
        table { width: 100%; border-collapse: collapse; } th, td { padding: 8px; text-align: left; border-bottom: 1px solid #d9d9e4; }
        th:last-child, td:last-child { text-align: right; } tr { break-inside: avoid; }
        dl div { display: flex; justify-content: space-between; gap: 1rem; padding: 5px 8px; }
        dd { margin: 0; } small { display: block; } ul { padding-left: 1rem; }`;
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
        <h2>{pedido ? "Comprobante de compra · PrintFlow" : "Resumen de compra"}</h2>
        {pedido && <p>Pedido #{pedido.id} · {pedido.fecha} · Comprobante comercial sin validez fiscal</p>}
        {items.length > 0 && <table>
          <thead><tr><th scope="col">Descripción</th><th scope="col">Cantidad</th><th scope="col">Importe</th></tr></thead>
          <tbody>{items.map((item, indice) => {
            const detalles = [item.talla && `Talla ${item.talla}`, item.color].filter(Boolean);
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
          {envio != null && <div><dt>Envío{servicio && ` · ${servicio}`}</dt><dd>{importe(envio)} MXN</dd></div>}
          <div><dt>{pedido ? "Total pagado" : "Total a pagar"}</dt><dd><strong>{importe(total)} MXN</strong></dd></div>
        </dl>
      </section>
      {pedido && <button type="button" className="pf-button pf-primary" onClick={imprimir}>Imprimir o guardar comprobante en PDF</button>}
    </>
  );
}
