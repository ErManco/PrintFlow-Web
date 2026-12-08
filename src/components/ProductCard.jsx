import { Link } from "react-router-dom";
import "./ProductCard.css";

export default function ProductCard({ producto }) {
  const precio = Number(producto.precio || 299).toFixed(2);

  return (
    <Link to={`/producto/${producto.id}`} className="pf-product-link">
      <article className="pf-product-card">
        <div className="pf-product-image">
          {producto.imagen ? <img src={producto.imagen} alt="" loading="lazy" /> : <p>Sin imagen</p>}
          {producto.categoria && <span className="pf-product-category">{producto.categoria}</span>}
        </div>
        <div className="pf-product-info">
          <h3>{producto.titulo}</h3>
          {producto.tipo_tela && <p>Tela · {producto.tipo_tela}</p>}
          {producto.descripcion && <p>{producto.descripcion}</p>}
          <div className="pf-product-price">
            <strong>${precio} <small>MXN</small></strong>
            <span aria-hidden="true">↗</span>
          </div>
        </div>
      </article>
    </Link>
  );
}
