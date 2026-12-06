import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cargando, setCargando] = useState(true);

  const cargarPerfil = useCallback(async (authUser) => {
    if (!authUser) {
      setUser(null);
      return null;
    }
    const { data: perfil, error } = await supabase
      .from("profiles")
      .select("id, nombre, email, telefono, role")
      .eq("id", authUser.id)
      .single();

    if (error || !perfil) {
      const fallback = {
        id: authUser.id,
        name: authUser.user_metadata?.nombre || authUser.email?.split("@")[0] || "Usuario",
        email: authUser.email,
        telefono: authUser.user_metadata?.telefono || "",
        role: "client",
      };
      setUser(fallback);
      return fallback;
    }

    const normalizado = {
      id: perfil.id,
      name: perfil.nombre,
      email: perfil.email,
      telefono: perfil.telefono,
      role: perfil.role,
    };
    setUser(normalizado);
    return normalizado;
  }, []);

  useEffect(() => {
    let activo = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!activo) return;
      await cargarPerfil(data.session?.user || null);
      setCargando(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!activo) return;
      await cargarPerfil(session?.user || null);
    });

    return () => {
      activo = false;
      sub.subscription.unsubscribe();
    };
  }, [cargarPerfil]);

  const login = async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { success: false, message: traducirError(error.message) };
      
      const perfil = await cargarPerfil(data.user);
      return { success: true, role: perfil?.role || "client" };
    } catch (e) {
      console.error("login:", e);
      return { success: false, message: "No se pudo conectar con Supabase" };
    }
  };

  const registrar = async (name, email, password, telefono) => {
    try {
      // 1. Validación extra: Verificar si el correo ya existe en la tabla de perfiles
      const { data: existe } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      if (existe) {
        return { success: false, message: "Este correo electrónico ya está registrado. Por favor, inicia sesión." };
      }

      // 2. Intentamos registrar en Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { 
            nombre: name, 
            telefono: telefono, 
            role: "client" 
          },
        },
      });
      
      if (error) {
        return { success: false, message: traducirError(error.message) };
      }
      
      if (!data.session) {
        return {
          success: true,
          message: "Revisa tu correo para confirmar la cuenta.",
          requireConfirm: true,
        };
      }
      return { success: true, message: "Cuenta creada" };
    } catch (e) {
      console.error("registro:", e);
      return { success: false, message: "No se pudo conectar con Supabase" };
    }
  };

  const logout = async () => {
    setCargando(true);
    await supabase.auth.signOut();
    setUser(null);
    setCargando(false);
  };

  return (
    <AuthContext.Provider value={{ user, cargando, login, registrar, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

function traducirError(msg) {
  const m = (msg || "").toLowerCase();
  
  if (m.includes("user already registered") || m.includes("already exists")) {
    return "Este correo electrónico ya está registrado. Por favor, inicia sesión.";
  }
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("password")) return "La contraseña debe tener al menos 6 caracteres.";
  if (m.includes("email")) return "Correo electrónico inválido.";
  
  return msg || "Error de autenticación.";
}

export const useAuth = () => useContext(AuthContext);