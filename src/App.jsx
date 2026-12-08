import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import Header from "./components/Header";
import Footer from "./components/Footer";
import AdminLayout from "./components/AdminLayout";

import Inicio from "./Pages/Inicio";
import Catalogo from "./Pages/Catalogo";
import ProductoDetalle from "./Pages/ProductoDetalle";
import Clientes from "./Pages/Clientes";
import Pedidos from "./Pages/Pedidos";
import MisPedidos from "./Pages/MisPedidos";
import Login from "./Pages/Login";
import Registro from "./Pages/Registro";
import Pago from "./Pages/Pago";
import Carrito from "./Pages/Carrito";
import Contacto from "./Pages/Contacto";
import AdminProductos from "./Pages/AdminProductos";
import Personalizar from "./Pages/Personalizar";
import AdminMensajes from "./Pages/AdminMensajes";
import AdminInventario from "./Pages/AdminInventario"; // <-- NUEVA IMPORTACIÓN

const AdminSoporte = lazy(() => import("./Pages/AdminSoporte"));
const BurbujaSoporte = lazy(() => import("./components/Soporte"));

function RutaUsuario({ children }) {
  const { user, cargando } = useAuth();
  if (cargando) return <p style={{ textAlign: "center", marginTop: "4rem" }}>Cargando...</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RutaAdmin({ children }) {
  const { user, cargando } = useAuth();
  if (cargando) return <p style={{ textAlign: "center", marginTop: "4rem" }}>Cargando...</p>;
  if (!user || user.role !== "admin") return <Navigate to="/login" replace />;
  return children;
}

function App() {
  return (
    <>
      <Header />
      <Routes>
        {/* Rutas públicas */}
        <Route path="/" element={<Inicio />} />
        <Route path="/catalogo" element={<Catalogo />} />
        <Route path="/producto/:id" element={<ProductoDetalle />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/contacto" element={<Contacto />} />

        {/* Cliente */}
        <Route path="/carrito" element={<RutaUsuario><Carrito /></RutaUsuario>} />
        <Route path="/pago" element={<RutaUsuario><Pago /></RutaUsuario>} />
        <Route path="/mis-pedidos" element={<RutaUsuario><MisPedidos /></RutaUsuario>} />
        <Route path="/personalizar" element={<Personalizar />} />

        {/* Administrador */}
        <Route element={<RutaAdmin><AdminLayout /></RutaAdmin>}>
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/pedidos" element={<Pedidos />} />
          <Route path="/admin/productos" element={<AdminProductos />} />
          <Route path="/admin/mensajes" element={<AdminMensajes />} />
          <Route path="/admin/inventario" element={<AdminInventario />} />
          <Route path="/admin/soporte" element={<Suspense fallback={<main role="status">Cargando soporte…</main>}><AdminSoporte /></Suspense>} />
        </Route>

        {/* 404 */}
        <Route path="*" element={
          <div style={{ textAlign: "center", padding: "4rem" }}>
            <h1>404 - Página no encontrada</h1>
          </div>
        } />
      </Routes>
      <Footer />
      <Suspense fallback={null}><BurbujaSoporte /></Suspense>
    </>
  );
}

export default App;
