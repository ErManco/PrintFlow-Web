import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { supabase } from "../lib/supabase";

const CategoriasContext = createContext();

export function CategoriasProvider({ children }) {
  const [categorias, setCategorias] = useState([]);
  const [cargandoCategorias, setCargandoCategorias] = useState(true);

  // Función para cargar/recargar las categorías desde Supabase
  const recargarCategorias = useCallback(async () => {
    const { data, error } = await supabase
      .from("categorias")
      .select("id, nombre, slug")
      .order("nombre", { ascending: true });

    if (error) {
      console.error("Error al cargar categorías:", error);
      setCategorias([]);
    } else {
      // Normalizamos para mantener compatibilidad con Catalogo.jsx y AdminProductos.jsx
      setCategorias(
        (data || []).map((c) => ({
          ...c,
          id_categoria: c.id,
        }))
      );
    }
    setCargandoCategorias(false);
  }, []);

  useEffect(() => {
    recargarCategorias();
  }, [recargarCategorias]);

  // Función para agregar una nueva categoría desde el panel de admin
  const agregarCategoria = async (nombre) => {
    // Generamos un "slug" automático (ej. "Ropa Deportiva" -> "ropa-deportiva")
    const slug = nombre.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    
    const { error } = await supabase
      .from("categorias")
      .insert([{ nombre, slug }]);

    if (error) {
      throw new Error(error.message);
    }
    
    // Recargamos la lista para que aparezca la nueva categoría inmediatamente
    await recargarCategorias();
  };

  return (
    <CategoriasContext.Provider 
      value={{ 
        categorias, 
        cargandoCategorias, 
        agregarCategoria, 
        recargarCategorias 
      }}
    >
      {children}
    </CategoriasContext.Provider>
  );
}

export const useCategorias = () => useContext(CategoriasContext);