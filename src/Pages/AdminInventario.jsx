import { useState } from "react";
import { useProductos } from "../context/ProductosContext";
import { useNotificaciones } from "../context/NotificacionesContext"; // <-- NUEVO
import { supabase } from "../lib/supabase";

function AdminInventario() {
  const { productos, cargando, recargar, actualizarStockLocal } = useProductos();
  const { mostrarNotificacion } = useNotificaciones(); // <-- NUEVO
  const [productoEditando, setProductoEditando] = useState(null);
  const [stockTemp, setStockTemp] = useState({});
  const [guardando, setGuardando] = useState(false);

  const abrirEditor = (producto) => {
    setProductoEditando(producto);
    setStockTemp(producto.stock || { S: 0, M: 0, L: 0, XL: 0 });
  };

  const handleGuardarStock = async () => {
    setGuardando(true);
    try {
      const { error } = await supabase
        .from("productos")
        .update({ stock: stockTemp })
        .eq("id", productoEditando.id);

      if (error) throw error;

      actualizarStockLocal(productoEditando.id, stockTemp);
      
      mostrarNotificacion("Stock actualizado correctamente.", "exito"); // <-- CAMBIO
      setProductoEditando(null);
    } catch (error) {
      mostrarNotificacion("Error al actualizar: " + error.message, "error"); // <-- CAMBIO
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarProducto = async (idProducto) => {
    if (!window.confirm("⚠️ ¿Estás seguro de que deseas eliminar este producto del catálogo? Esta acción no se puede deshacer.")) return;
    
    try {
      const { error } = await supabase.from("productos").delete().eq("id", idProducto);
      if (error) throw error;
      mostrarNotificacion("Producto eliminado.", "exito"); // <-- CAMBIO
      recargar(); 
    } catch (error) {
      mostrarNotificacion("Error al eliminar: " + error.message, "error"); // <-- CAMBIO
    }
  };

  if (cargando) return <main style={{ textAlign: "center", marginTop: "4rem" }}>Cargando inventario...</main>;

  return (
    <main style={{ maxWidth: "1000px", margin: "2rem auto", padding: "0 1rem" }}>
      <div className="catalog-header">
        <span className="badge-collection">ADMINISTRACIÓN</span>
        <h1>Inventario de Productos</h1>
        <p>Revisa y actualiza el stock disponible de cada talla.</p>
      </div>

      <div className="table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock (S / M / L / XL)</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((prod) => {
              const stock = prod.stock || { S: 0, M: 0, L: 0, XL: 0 };
              const totalStock = (stock.S || 0) + (stock.M || 0) + (stock.L || 0) + (stock.XL || 0);
              
              return (
                <tr key={prod.id}>
                  <td style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    {prod.imagen && <img src={prod.imagen} alt={prod.titulo} style={{ width: "40px", height: "40px", objectFit: "cover", borderRadius: "6px" }} />}
                    <strong>{prod.titulo}</strong>
                  </td>
                  <td>{prod.categoria}</td>
                  <td>${prod.precio}</td>
                  <td>
                    <span style={{ fontWeight: "bold", color: totalStock > 0 ? "#10b981" : "#ef4444" }}>
                      {stock.S} / {stock.M} / {stock.L} / {stock.XL}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "#6b7280", display: "block" }}>
                      (Total: {totalStock})
                    </span>
                  </td>
                  <td style={{ display: "flex", gap: "0.5rem" }}>
                    <button 
                      onClick={() => abrirEditor(prod)}
                      style={{ background: "#e0e7ff", color: "#4f46e5", border: "none", padding: "0.4rem 0.8rem", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}
                    >
                      Editar Stock
                    </button>
                    <button 
                      onClick={() => handleEliminarProducto(prod.id)}
                      style={{ background: "#fef2f2", color: "#ef4444", border: "1px solid #fecaca", padding: "0.4rem 0.8rem", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {productoEditando && (
        <div className="modal-overlay" onClick={() => setProductoEditando(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: "400px" }}>
            <h2 style={{ marginBottom: "1rem", textAlign: "center", color: "#111827" }}>Editar Stock</h2>
            <p style={{ textAlign: "center", color: "#6b7280", marginBottom: "1.5rem" }}>{productoEditando.titulo}</p>
            
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
              {["S", "M", "L", "XL"].map(talla => (
                <div key={talla}>
                  <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.3rem" }}>Talla {talla}</label>
                  <input 
                    type="number" 
                    min="0"
                    value={stockTemp[talla] || 0} 
                    onChange={(e) => setStockTemp({ ...stockTemp, [talla]: Number(e.target.value) })}
                    style={{ width: "100%", padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px", fontSize: "1rem" }}
                  />
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: "1rem" }}>
              <button onClick={() => setProductoEditando(null)} style={{ flex: 1, padding: "0.8rem", background: "#f3f4f6", color: "#4b5563", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>
                Cancelar
              </button>
              <button onClick={handleGuardarStock} disabled={guardando} style={{ flex: 1, padding: "0.8rem", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>
                {guardando ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminInventario;