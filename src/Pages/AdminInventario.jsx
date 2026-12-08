import { useState } from "react";
import { useProductos } from "../context/ProductosContext";
import { useCategorias } from "../context/CategoriasContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { supabase } from "../lib/supabase";

function AdminInventario() {
  const { productos, cargando, recargar, actualizarStockLocal } = useProductos();
  const { categorias } = useCategorias();
  const { mostrarNotificacion } = useNotificaciones();
  const [productoEditando, setProductoEditando] = useState(null);
  const [formData, setFormData] = useState({ titulo: "", descripcion: "", tipo_tela: "", categoria: "", precio: "", stock: {} });
  const [guardando, setGuardando] = useState(false);

  const abrirEditor = (producto) => {
    setProductoEditando(producto);
    setFormData({
      titulo: producto.titulo,
      descripcion: producto.descripcion || "",
      tipo_tela: producto.tipo_tela || "",
      categoria: producto.categoria,
      precio: producto.precio,
      stock: producto.stock || { S: 0, M: 0, L: 0, XL: 0 }
    });
  };

  const handleGuardar = async () => {
    setGuardando(true);
    try {
      // 1. Buscamos el ID de la categoría nueva si cambió
      let categoriaId = null;
      if (formData.categoria) {
        const cat = categorias.find(c => c.nombre === formData.categoria);
        if (cat) categoriaId = cat.id;
      }

      // 2. Actualizamos todo en la base de datos
      const { error } = await supabase
        .from("productos")
        .update({ 
          titulo: formData.titulo,
          descripcion: formData.descripcion,
          tipo_tela: formData.tipo_tela.trim() || null,
          precio: Number(formData.precio),
          categoria_id: categoriaId,
          stock: formData.stock 
        })
        .eq("id", productoEditando.id);

      if (error) throw error;

      // 3. Actualizamos el estado local para no recargar la página
      actualizarStockLocal(productoEditando.id, formData.stock);
      
      mostrarNotificacion("Producto actualizado correctamente.", "exito");
      setProductoEditando(null);
      recargar(); // Recargamos para que el título y precio también se actualicen en la lista
    } catch (error) {
      mostrarNotificacion("Error al actualizar: " + error.message, "error");
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarProducto = async (idProducto) => {
    if (!window.confirm("⚠️ ¿Estás seguro de que deseas eliminar este producto del catálogo? Esta acción no se puede deshacer.")) return;
    try {
      const { error } = await supabase.from("productos").delete().eq("id", idProducto);
      if (error) throw error;
      mostrarNotificacion("Producto eliminado.", "exito");
      recargar(); 
    } catch (error) {
      mostrarNotificacion("Error al eliminar: " + error.message, "error");
    }
  };

  if (cargando) return <main role="status">Cargando inventario…</main>;

  return (
    <main>
      <div className="catalog-header">
        <h1>Inventario de Productos</h1>
        <p>Revisa y actualiza el stock, precio, descripción y categoría.</p>
      </div>

      <div className="table-container" role="region" aria-label="Inventario de productos" tabIndex={0}>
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
                  <td>{prod.categoria}{prod.tipo_tela && <small style={{ display: "block" }}>{prod.tipo_tela}</small>}</td>
                  <td>${prod.precio}</td>
                  <td>
                    <span style={{ fontWeight: "bold", color: totalStock > 0 ? "#10b981" : "#ef4444" }}>{stock.S} / {stock.M} / {stock.L} / {stock.XL}</span>
                    <span style={{ fontSize: "0.75rem", color: "#6b7280", display: "block" }}>(Total: {totalStock})</span>
                  </td>
                  <td style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => abrirEditor(prod)} style={{ background: "#e0e7ff", color: "#4f46e5", border: "none", padding: "0.4rem 0.8rem", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>Editar</button>
                    <button onClick={() => handleEliminarProducto(prod.id)} style={{ background: "#fef2f2", color: "#ef4444", border: "1px solid #fecaca", padding: "0.4rem 0.8rem", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>Eliminar</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL DE EDICIÓN COMPLETO */}
      {productoEditando && (
        <div className="modal-overlay" onClick={() => setProductoEditando(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: "500px" }}>
            <h2 style={{ marginBottom: "1rem", textAlign: "center", color: "#111827" }}>Editar Producto</h2>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
              <div className="campo">
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151" }}>Nombre</label>
                <input type="text" value={formData.titulo} onChange={(e) => setFormData({ ...formData, titulo: e.target.value })} style={{ width: "100%", padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px" }} />
              </div>
              <div className="campo">
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151" }}>Descripción</label>
                <textarea rows="2" value={formData.descripcion} onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })} style={{ width: "100%", padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px", resize: "none" }} />
              </div>
              <label className="pf-field">Tipo de tela
                <input type="text" value={formData.tipo_tela} onChange={e => setFormData({ ...formData, tipo_tela: e.target.value })} placeholder="Ej. 100 % algodón" />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div className="campo">
                  <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151" }}>Precio (MXN)</label>
                  <input type="number" value={formData.precio} onChange={(e) => setFormData({ ...formData, precio: e.target.value })} style={{ width: "100%", padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px" }} />
                </div>
                <div className="campo">
                  <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151" }}>Categoría</label>
                  <select value={formData.categoria} onChange={(e) => setFormData({ ...formData, categoria: e.target.value })} style={{ width: "100%", padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px", background: "white" }}>
                    {categorias.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: "0.5rem" }}>
                <label style={{ fontSize: "0.9rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.5rem" }}>Stock por Talla</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "0.5rem" }}>
                  {["S", "M", "L", "XL"].map(talla => (
                    <div key={talla}>
                      <label style={{ fontSize: "0.75rem", color: "#6b7280" }}>{talla}</label>
                      <input type="number" min="0" value={formData.stock[talla] || 0} onChange={(e) => setFormData({ ...formData, stock: { ...formData.stock, [talla]: Number(e.target.value) } })} style={{ width: "100%", padding: "0.4rem", border: "1px solid #d1d5db", borderRadius: "6px" }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "1rem" }}>
              <button onClick={() => setProductoEditando(null)} style={{ flex: 1, padding: "0.8rem", background: "#f3f4f6", color: "#4b5563", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Cancelar</button>
              <button onClick={handleGuardar} disabled={guardando} style={{ flex: 1, padding: "0.8rem", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>{guardando ? "Guardando..." : "Guardar Cambios"}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminInventario;
