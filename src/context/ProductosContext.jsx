import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { supabase } from "../lib/supabase";

const ProductosContext = createContext();

function normalizarProducto(row) {
  let colores = row.colores || {};
  if (typeof colores === "string") {
    try {
      colores = JSON.parse(colores);
    } catch {
      colores = {};
    }
  }

  return {
    id: row.id,
    titulo: row.titulo,
    descripcion: row.descripcion,
    tipo_tela: row.tipo_tela,
    categoria: row.categoria?.nombre || row.categoria || "",
    categoria_id: row.categoria_id,
    precio: row.precio,
    imagen: row.imagen,
    colores,
    activo: row.activo,
    stock: row.stock || { S: 10, M: 10, L: 10, XL: 10 }, // Aseguramos que siempre haya stock
  };
}

export function ProductosProvider({ children }) {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from("productos")
      .select("*, categoria:categorias(nombre)")
      .eq("activo", true)
      .order("id", { ascending: true });

    if (error) {
      console.error("Error al cargar productos:", error);
      setProductos([]);
    } else {
      setProductos((data || []).map(normalizarProducto));
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const subirImagen = async (dataUrl, nombreArchivo) => {
    if (!dataUrl) return null;
    if (dataUrl.startsWith("http")) return dataUrl;

    const resp = await fetch(dataUrl);
    const blob = await resp.blob();
    const ext = (blob.type.split("/")[1] || "png").replace("jpeg", "jpg");
    const path = `${Date.now()}-${nombreArchivo || "img"}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from("productos")
      .upload(path, blob, { contentType: blob.type, upsert: false });

    if (upErr) throw new Error("Error al subir imagen: " + upErr.message);

    const { data } = supabase.storage.from("productos").getPublicUrl(path);
    return data.publicUrl;
  };

  const agregarProducto = async (nuevoProducto) => {
    let categoriaId = nuevoProducto.categoria_id;
    if (!categoriaId && nuevoProducto.categoria) {
      const { data: cat } = await supabase
        .from("categorias")
        .select("id")
        .eq("nombre", nuevoProducto.categoria)
        .maybeSingle();
      if (cat?.id) categoriaId = cat.id;
    }

    const imagenUrl = await subirImagen(nuevoProducto.imagen, "principal");

    const coloresFinales = {};
    if (nuevoProducto.colores) {
      for (const [hex, val] of Object.entries(nuevoProducto.colores)) {
        coloresFinales[hex] = val ? await subirImagen(val, `color-${hex.replace("#", "")}`) : null;
      }
    }

    const { data, error } = await supabase
      .from("productos")
      .insert({
        titulo: nuevoProducto.titulo,
        descripcion: nuevoProducto.descripcion,
        tipo_tela: nuevoProducto.tipo_tela?.trim() || null,
        categoria_id: categoriaId,
        precio: Number(nuevoProducto.precio) || 299,
        imagen: imagenUrl,
        colores: coloresFinales,
        activo: true,
        stock: nuevoProducto.stock || { S: 10, M: 10, L: 10, XL: 10 }
      })
      .select("*, categoria:categorias(nombre)")
      .single();

    if (error) throw new Error(error.message);

    const normalizado = normalizarProducto(data);
    setProductos((prev) => [...prev, normalizado]);
    return normalizado;
  };

  // NUEVA FUNCIÓN: Para actualizar solo el stock en memoria sin recargar todo
  const actualizarStockLocal = (id, nuevoStock) => {
    setProductos((prev) => 
      prev.map(p => p.id === id ? { ...p, stock: nuevoStock } : p)
    );
  };

  return (
    <ProductosContext.Provider
      value={{ productos, agregarProducto, recargar, cargando, actualizarStockLocal }}
    >
      {children}
    </ProductosContext.Provider>
  );
}

export const useProductos = () => useContext(ProductosContext);
