import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import AlertasAdmin from "./AlertasAdmin";
import logoIcono from "../assets/LogoPrintFlow3.png";
import logoTexto from "../assets/LogoPrintFlow2.png";

function Header() {
  const { user, logout } = useAuth();
  const { carrito, vaciarCarrito } = useCarrito();
  const { mostrarNotificacion } = useNotificaciones();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const enPanel = pathname.startsWith("/admin/") || ["/pedidos", "/clientes"].includes(pathname);

  const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);

  const handleLogout = () => {
    vaciarCarrito();
    logout();
    mostrarNotificacion("Sesión cerrada correctamente.", "info");
    navigate("/");
  };

  const handleCarrito = (e) => {
    if (!user) {
      e.preventDefault();
      mostrarNotificacion("Inicia sesión para acceder al carrito.", "advertencia");
      navigate("/login");
    }
  };

  return (
    <header className="pf-site-header">
      <div className="header-left">
        <Link to="/" className="logo">
          <img src={logoIcono} alt="" className="logo-img-icono" />
          <img src={logoTexto} alt="PrintFlow" className="logo-img-texto" />
        </Link>

        <nav aria-label="Navegación principal">
          <ul>
            <li><NavLink to="/" end>Inicio</NavLink></li>
            <li><NavLink to="/catalogo">Catálogo</NavLink></li>
            <li><NavLink to="/personalizar">Personalizar</NavLink></li>

            {user?.role === "client" && (
              <li><NavLink to="/mis-pedidos">Mis pedidos</NavLink></li>
            )}

            {user?.role === "admin" && (
              <li><Link to="/pedidos" className={enPanel ? "active" : undefined}>Administración</Link></li>
            )}

            <li><NavLink to="/contacto">Contacto</NavLink></li>
          </ul>
        </nav>
      </div>

      <div className="header-right">
        {user?.role === "admin" && <AlertasAdmin key={user.id} />}
        {user?.role !== "admin" && (
          <Link to="/carrito" onClick={handleCarrito} className="cart-icon-link" title="Ver carrito">
            🛒
            {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
          </Link>
        )}

        {user ? (
          <div className="user-info">
            <span>Hola, <strong>{user.name}</strong></span>
            <button className="btn-logout" onClick={handleLogout}>Cerrar sesión</button>
          </div>
        ) : (
          <>
            <Link to="/registro" className="header-link" style={{ marginRight: "1rem" }}>Registrarse</Link>
            <Link to="/login" className="btn-primary">Iniciar sesión</Link>
          </>
        )}
      </div>
    </header>
  );
}

export default Header;
