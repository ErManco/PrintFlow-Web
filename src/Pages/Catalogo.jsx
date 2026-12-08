import { useState } from "react";
import { Link } from "react-router-dom";
import MapaCliente from "../components/MapaCliente";
import ProductCard from "../components/ProductCard";
import { useProductos } from "../context/ProductosContext";
import { useCategorias } from "../context/CategoriasContext";
import "./PrintFlow.css";

function normalizar(valor) {
  return String(valor ?? "").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

export default function Catalogo() {
  const { productos, cargando } = useProductos();
  const { categorias, cargandoCategorias } = useCategorias();
  const [categoria, setCategoria] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const termino = normalizar(busqueda.trim());
  const filtrados = productos.filter(producto =>
    (!categoria || producto.categoria === categoria) &&
    normalizar([producto.titulo, producto.nombre, producto.descripcion, producto.categoria].join(" ")).includes(termino)
  );

  return (
    <main className="pf-page">
      <div className="pf-page-heading pf-catalog-heading pf-color-heading">
        <div><h1>Catálogo de playeras</h1><p>Busca por nombre o categoría y abre un diseño para ver sus detalles.</p></div>
        <Link className="pf-button pf-primary" to="/personalizar">Crear mi playera →</Link>
      </div>
      <MapaCliente titulo="Encuentra tu próxima playera" puntos={[
        { nombre: "Filtra el catálogo", detalle: "Busca por nombre o elige una categoría.", ruta: "#filtros-catalogo", accion: "Ir a los filtros" },
        { nombre: "Abre un diseño", detalle: "En su ficha puedes escoger talla y ver los colores disponibles." },
        { nombre: "Crea el tuyo", detalle: "Si tienes una idea propia, arma tu playera desde cero.", ruta: "/personalizar", accion: "Abrir el editor" },
      ]} />
      <div className="pf-catalog-filters" id="filtros-catalogo" tabIndex={-1}>
        <label className="pf-field">Buscar diseños
          <input type="search" value={busqueda} onChange={event => setBusqueda(event.target.value)} placeholder="Nombre, categoría o descripción" />
        </label>
        <label className="pf-field">Categoría
          <select value={categoria} onChange={event => setCategoria(event.target.value)}>
            <option value="">Todas</option>
            {categorias.map(item => <option key={item.id_categoria} value={item.nombre}>{item.nombre}</option>)}
          </select>
        </label>
        {(categoria || busqueda) && <button className="pf-button" type="button" onClick={() => { setBusqueda(""); setCategoria(""); }}>Limpiar filtros</button>}
      </div>
      <p className="pf-catalog-count" role="status">
        {cargando || cargandoCategorias ? "Cargando catálogo…" : `${filtrados.length} ${filtrados.length === 1 ? "diseño" : "diseños"}`}
      </p>
      {!cargando && !cargandoCategorias && (
        filtrados.length ? (
          <div className="product-grid">{filtrados.map(producto => <ProductCard key={producto.id} producto={producto} />)}</div>
        ) : (
          <div className="empty-state">
            <h2 className="empty-title">{categoria || termino ? "No encontramos diseños con esos filtros" : "Aún no hay diseños en el catálogo"}</h2>
            <p className="empty-text">{categoria || termino ? "Cambia la búsqueda o elige otra categoría." : "Puedes empezar con tu propio diseño."}</p>
            {!categoria && !termino && <Link className="pf-button" to="/personalizar">Abrir el editor</Link>}
          </div>
        )
      )}
    </main>
  );
}
