import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import MapaCliente from "../components/MapaCliente";
import { useAuth } from "../context/AuthContext";
import { useNotificaciones } from "../context/NotificacionesContext";

function Registro() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const { registrar, login } = useAuth();
  const { mostrarNotificacion } = useNotificaciones();
  const navigate = useNavigate();
  const { state } = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    // Limpiamos el correo por si el usuario puso espacios en blanco o mayúsculas
    const correoLimpio = email.trim().toLowerCase();

    const result = await registrar(name, correoLimpio, password, telefono);

    if (!result.success) {
      setError(result.message);
      mostrarNotificacion(result.message, "error");
      setCargando(false);
      return;
    }

    if (result.requireConfirm) {
      mostrarNotificacion("Cuenta creada. Revisa tu correo para confirmarla.", "info");
      navigate("/login", { state });
      setCargando(false);
      return;
    }

    const loginResult = await login(correoLimpio, password);

    if (loginResult.success) {
      mostrarNotificacion("¡Bienvenido a PrintFlow!", "exito");
      navigate(state?.volverAlEditor ? "/personalizar" : "/catalogo");
    } else {
      setError("Tu cuenta fue creada, pero no se pudo iniciar sesión.");
      mostrarNotificacion("Error al iniciar sesión automáticamente.", "error");
    }
    setCargando(false);
  };

  return (
    <main className="pf-page" style={{ maxWidth: "510px" }}>
      <div className="catalog-header" style={{ textAlign: "center" }}>
        <h1>Crear Cuenta</h1>
      </div>
      <MapaCliente titulo="Empieza a usar PrintFlow" puntos={[
        { nombre: "Completa tus datos", detalle: "Usa un correo al que tengas acceso.", actual: true },
        { nombre: state?.volverAlEditor ? "Retoma tu diseño" : "Haz tu primer pedido",
          detalle: state?.volverAlEditor ? "Si vuelves al editor en esta pestaña, encontrarás tu borrador para continuar." : "Puedes comprar un diseño del catálogo o crear tu propia playera." },
      ]} />

      <form onSubmit={handleSubmit} className="login-form">
        {error && (
          <div className="error-msg" style={{ color: "#ef4444", background: "#fef2f2", padding: "0.75rem", borderRadius: "6px", marginBottom: "1rem", fontSize: "0.9rem", border: "1px solid #fecaca" }}>
            {error}
          </div>
        )}

        <div className="campo">
          <label>Nombre completo</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Ej. Juan Pérez" />
        </div>

        <div className="campo">
          <label>Correo electrónico</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="tu@email.com" />
        </div>

        <div className="campo">
          <label>Número de teléfono</label>
          <input type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} required placeholder="Ej. 5512345678" />
        </div>

        <div className="campo">
          <label>Contraseña</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength="6" placeholder="Crea una contraseña" />
        </div>

        <button type="submit" className="btn-primary btn-large" style={{ width: "100%" }} disabled={cargando}>
          {cargando ? "Registrando..." : "Registrarme"}
        </button>

        <p style={{ textAlign: "center", marginTop: "1rem", fontSize: "0.9rem", color: "#6b7280" }}>
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" state={state} style={{ color: "#4f46e5", fontWeight: "bold" }}>Inicia sesión aquí</Link>
        </p>
      </form>
    </main>
  );
}

export default Registro;
