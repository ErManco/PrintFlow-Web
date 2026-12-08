import { modalidadesEntrega } from "./DestinoEnvio";

const moneda = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export default function DesgloseCotizacion({ pedido }) {
  const destino = pedido.destino_envio ?? pedido.items?.find(item => item.es_personalizado)?.configuracion;
  const postal = destino?.codigoPostalEnvio;
  const tieneEnvio = pedido.costo_envio != null && pedido.subtotal_cotizacion != null;
  if (!postal && !tieneEnvio) return null;

  return (
    <dl className="pf-quote-breakdown">
      {postal && <div><dt>Destino</dt><dd>C. P. {postal}, México</dd></div>}
      {tieneEnvio && (
        <>
          <div><dt>Subtotal de prendas</dt><dd>{moneda.format(pedido.subtotal_cotizacion)} MXN</dd></div>
          <div><dt>{modalidadesEntrega[pedido.modalidad_entrega] ?? "Envío"}{pedido.servicio_envio && ` · ${pedido.servicio_envio}`}</dt>
            <dd>{pedido.modalidad_entrega === "recoleccion" ? "Sin cargo" : `${moneda.format(pedido.costo_envio)} MXN`}</dd></div>
          <div><dt>Total</dt><dd><strong>{pedido.total} MXN</strong></dd></div>
        </>
      )}
    </dl>
  );
}
