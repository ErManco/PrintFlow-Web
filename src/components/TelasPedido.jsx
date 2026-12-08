export default function TelasPedido({ items = [] }) {
  const prendas = items.filter(item => item.configuracion?.tipoTela);
  if (!prendas.length) return null;

  return (
    <dl className="pf-quote-breakdown">
      {prendas.map(item => (
        <div key={item.id}>
          <dt>{item.titulo}</dt>
          <dd>Tela · {item.configuracion.tipoTela}</dd>
        </div>
      ))}
    </dl>
  );
}
