import { NavLink, Outlet } from "react-router-dom";
import "./AdminLayout.css";

const secciones = [
  {
    nombre: "Operación",
    enlaces: [["/pedidos", "Pedidos"], ["/clientes", "Clientes"], ["/admin/inventario", "Inventario"], ["/admin/productos", "Nueva plantilla"]],
  },
  {
    nombre: "Atención",
    enlaces: [["/admin/mensajes", "Mensajes"], ["/admin/soporte", "Soporte en vivo"]],
  },
];

export default function AdminLayout() {
  return (
    <div className="pf-admin-layout">
      <aside className="pf-admin-sidebar">
        <p className="pf-admin-brand">Panel administrativo</p>
        <nav aria-label="Administración">
          {secciones.map(({ nombre, enlaces }) => (
            <div className="pf-admin-group" key={nombre}>
              <p>{nombre}</p>
              <ul>
                {enlaces.map(([ruta, etiqueta]) => (
                  <li key={ruta}><NavLink to={ruta} end>{etiqueta}</NavLink></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      <Outlet />
    </div>
  );
}
