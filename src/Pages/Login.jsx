import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import MapaCliente from "../components/MapaCliente";
import { useAuth } from "../context/AuthContext";
import { useNotificaciones } from "../context/NotificacionesContext";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const { login } = useAuth();
  const { mostrarNotificacion } = useNotificaciones();
  const navigate = useNavigate();
  const { state } = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    const result = await login(email, password);

    if (result.success) {
      mostrarNotificacion(`¡Bienvenido de nuevo!`, "exito");
      if (result.role === "admin") {
        navigate("/pedidos");
      } else {
        navigate(state?.volverAlEditor ? "/personalizar" : "/catalogo");
      }
    } else {
      setError(result.message);
      mostrarNotificacion(result.message, "error");
    }

    setCargando(false);
  };

  return (
    <main className="pf-page" style={{ maxWidth: "510px" }}>
      <div className="catalog-header" style={{ textAlign: "center" }}>
        <h1>Iniciar Sesión</h1>
      </div>
      <MapaCliente titulo={state?.volverAlEditor ? "Retoma tu diseño" : "Entra a tu cuenta"} puntos={[
        { nombre: "Usa tu correo y contraseña", detalle: "Si es tu primera visita, puedes crear una cuenta debajo del formulario.", actual: true },
        { nombre: state?.volverAlEditor ? "Vuelve al editor" : "Continúa en PrintFlow",
          detalle: state?.volverAlEditor ? "Tu borrador se conserva en esta pestaña para que puedas cotizarlo." : "Desde tu cuenta puedes comprar y consultar tus pedidos." },
      ]} />

      <form onSubmit={handleSubmit} className="login-form">
        {error && <div className="error-msg">{error}</div>}

        <div className="campo">
          <label>Correo electrónico</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="tu@email.com" />
        </div>

        <div className="campo">
          <label>Contraseña</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
        </div>

        <button type="submit" className="btn-primary btn-large" style={{ width: "100%" }} disabled={cargando}>
          {cargando ? "Ingresando..." : "Entrar"}
        </button>

        <p style={{ textAlign: "center", marginTop: "1rem", fontSize: "0.9rem", color: "#6b7280" }}>
          ¿No tienes cuenta?{" "}
          <Link to="/registro" state={state} style={{ color: "#4f46e5", fontWeight: "bold" }}>Regístrate aquí</Link>
        </p>
      </form>
    </main>
  );
}

export default Login;
