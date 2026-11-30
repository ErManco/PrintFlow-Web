import { createContext, useState, useEffect, useContext, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const PedidosContext = createContext();

export function PedidosProvider({ children }) {
  const [pedidos, setPedidos] = useState([]);
  const [cargandoPedidos, setCargandoPedidos] = useState(true);
  const { user } = useAuth();

  const recargarPedidos = useCallback(async () => {
    if (!user) {
      setPedidos([]);
      setCargandoPedidos(false);
      return;
    }

    setCargandoPedidos(true);
    const { data, error } = await supabase
      .from("pedidos")
      .select(`
        *,
        cliente:profiles(nombre, email),
        items:pedido_items(*)
      `)
      .order("fecha", { ascending: false });

    if (error) {
      console.error("Error al cargar pedidos:", error);
    } else {
      const formateados = (data || []).map(p => ({
        ...p,
        cliente: p.cliente?.nombre || "Cliente desconocido",
        fecha: new Date(p.fecha).toLocaleDateString("es-MX"),
        total: `$${Number(p.total).toFixed(2)}`,
      }));
      setPedidos(formateados);
    }
    setCargandoPedidos(false);
  }, [user]);

  useEffect(() => {
    recargarPedidos();
  }, [recargarPedidos]);

  const actualizarEstadoPedido = async (idPedido, nuevoEstado) => {
    setPedidos((prev) =>
      prev.map((p) => (p.id === idPedido ? { ...p, estado: nuevoEstado } : p))
    );
    const { error } = await supabase
      .from("pedidos")
      .update({ estado: nuevoEstado })
      .eq("id", idPedido);

    if (error) {
      console.error("Error al actualizar estado:", error);
      recargarPedidos();
    }
  };

  const agregarPedido = async (pedidoData) => {
    const { items, ...pedidoBase } = pedidoData;
    
    const { data: nuevoPedido, error: errPedido } = await supabase
      .from("pedidos")
      .insert([pedidoBase])
      .select()
      .single();

    if (errPedido) throw new Error(errPedido.message);

    if (items && items.length > 0) {
      const itemsConId = items.map(item => ({
        ...item,
        pedido_id: nuevoPedido.id
      }));
      const { error: errItems } = await supabase
        .from("pedido_items")
        .insert(itemsConId);
        
      if (errItems) console.error("Error al insertar items:", errItems);
    }

    recargarPedidos();
    return nuevoPedido;
  };

  return (
    <PedidosContext.Provider
      value={{ pedidos, cargandoPedidos, actualizarEstadoPedido, agregarPedido, recargarPedidos }}
    >
      {children}
    </PedidosContext.Provider>
  );
}

// ESTO ES LO QUE ESTABA FALLANDO. DEBE IR FUERA DEL PROVIDER.
export const usePedidos = () => useContext(PedidosContext);