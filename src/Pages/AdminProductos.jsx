import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProductos } from "../context/ProductosContext";
import { useCategorias } from "../context/CategoriasContext";

function AdminProductos() {
  const { agregarProducto } = useProductos();
  const { categorias, agregarCategoria } = useCategorias();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ titulo: "", descripcion: "", categoria: "", precio: "299" });
  const [coloresData, setColoresData] = useState({});
  const [imagenGeneral, setImagenGeneral] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [nuevoColor, setNuevoColor] = useState("#4f46e5");
  const [vistaPrevia, setVistaPrevia] = useState(null);
  
  // NUEVO ESTADO PARA EL INVENTARIO
  const [stock, setStock] = useState({ S: 10, M: 10, L: 10, XL: 10 });

  const [modalCategoria, setModalCategoria] = useState(false);
  const [nuevaCat, setNuevaCat] = useState("");

  useEffect(() => {
    if (categorias.length > 0 && !formData.categoria) {
      setFormData((prev) => ({ ...prev, categoria: categorias[0].nombre }));
    }
  }, [categorias, formData.categoria]);

  const handleAgregarColor = () => {
    if (coloresData[nuevoColor] !== undefined) return alert("Ese color ya está en la lista.");
    setColoresData((prev) => ({ ...prev, [nuevoColor]: null }));
    setVistaPrevia({ tipo: 'color', hex: nuevoColor });
  };

  const handleEliminarColor = (hex) => {
    setColoresData((prev) => {
      const nuevos = { ...prev };
      delete nuevos[hex];
      return nuevos;
    });
    if (vistaPrevia?.hex === hex) setVistaPrevia(null);
  };

  const handleColorImage = (hex, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setColoresData((prev) => ({ ...prev, [hex]: reader.result }));
      setVistaPrevia({ tipo: 'color', hex });
    };
    reader.readAsDataURL(file);
  };

  const handleGeneralImage = (file) => {
    if (!file) return setImagenGeneral(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagenGeneral(reader.result);
      setVistaPrevia({ tipo: 'general' });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.categoria) return alert("Debes seleccionar una categoría.");
    const coloresKeys = Object.keys(coloresData);
    if (coloresKeys.length === 0 && !imagenGeneral) return alert("Debes subir una imagen general o al menos un color.");
    if (coloresKeys.some((hex) => !coloresData[hex])) return alert("Asegúrate de subir una imagen para cada color agregado.");

    try {
      setGuardando(true);
      await agregarProducto({
        ...formData,
        imagen: imagenGeneral || coloresData[coloresKeys[0]],
        colores: coloresData,
        stock: stock // <-- Enviamos el stock
      });
      alert("¡Playera agregada al catálogo!");
      navigate("/catalogo");
    } catch (error) {
      alert(`No se pudo guardar la playera: ${error.message}`);
    } finally {
      setGuardando(false);
    }
  };

  const opcionesVisor = [
    ...(imagenGeneral ? [{ tipo: 'general', label: 'General' }] : []),
    ...Object.keys(coloresData).map(hex => ({ tipo: 'color', hex, label: hex.toUpperCase() }))
  ];
  
  const indexActual = opcionesVisor.findIndex(op => 
    (op.tipo === 'general' && vistaPrevia?.tipo === 'general') || 
    (op.tipo === 'color' && op.hex === vistaPrevia?.hex)
  );

  const handleSiguiente = () => {
    if (opcionesVisor.length === 0) return;
    const nextIndex = (indexActual + 1) % opcionesVisor.length;
    setVistaPrevia(opcionesVisor[nextIndex]);
  };

  const handleAnterior = () => {
    if (opcionesVisor.length === 0) return;
    const prevIndex = (indexActual - 1 + opcionesVisor.length) % opcionesVisor.length;
    setVistaPrevia(opcionesVisor[prevIndex]);
  };

  let imagenMostrada = null;
  if (vistaPrevia?.tipo === 'general' && imagenGeneral) imagenMostrada = imagenGeneral;
  else if (vistaPrevia?.tipo === 'color' && coloresData[vistaPrevia.hex]) imagenMostrada = coloresData[vistaPrevia.hex];

  return (
    <main style={{ maxWidth: "1200px", margin: "2rem auto", padding: "0 1rem", minHeight: "80vh" }}>
      <div className="catalog-header">
        <span className="badge-collection">ADMIN</span>
        <h1>Agregar Nueva Plantilla</h1>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
        
        {/* COLUMNA IZQUIERDA: FORMULARIO */}
        <form onSubmit={handleSubmit} style={{ background: "white", padding: "2rem", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.05)", border: "1px solid #e5e7eb", display: "flex", flexDirection: "column", gap: "1.2rem" }}>
          
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="campo" style={{ gridColumn: "1 / -1", margin: 0 }}>
              <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151" }}>Nombre del diseño</label>
              <input type="text" required value={formData.titulo} onChange={(e) => setFormData({ ...formData, titulo: e.target.value })} placeholder="Ej. Sol rojo" style={{ padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px", width: "100%", marginTop: "0.3rem" }} />
            </div>
            <div className="campo" style={{ margin: 0 }}>
              <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151" }}>Precio (MXN)</label>
              <input type="number" required value={formData.precio} onChange={(e) => setFormData({ ...formData, precio: e.target.value })} style={{ padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px", width: "100%", marginTop: "0.3rem" }} />
            </div>
            <div className="campo" style={{ margin: 0 }}>
              <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151" }}>Categoría</label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <select value={formData.categoria} required onChange={(e) => setFormData({ ...formData, categoria: e.target.value })} style={{ flex: 1, padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px", background: "white", marginTop: "0.3rem" }}>
                  {categorias.map((c) => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
                </select>
                <button type="button" onClick={() => setModalCategoria(true)} style={{ marginTop: "0.3rem", width: "40px", background: "#e0e7ff", color: "#4f46e5", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer", fontSize: "1.2rem" }}>+</button>
              </div>
            </div>
            <div className="campo" style={{ gridColumn: "1 / -1", margin: 0 }}>
              <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151" }}>Descripción</label>
              <textarea rows="2" required value={formData.descripcion} onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })} placeholder="Describe el diseño..." style={{ padding: "0.6rem", border: "1px solid #d1d5db", borderRadius: "6px", width: "100%", marginTop: "0.3rem", resize: "none" }} />
            </div>
          </div>

          <hr style={{ border: "none", borderTop: "1px solid #eee", margin: "0.5rem 0" }} />

          {/* INVENTARIO */}
          <div>
            <label style={{ fontSize: "0.9rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.5rem" }}>Stock por Talla</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "0.5rem" }}>
              {["S", "M", "L", "XL"].map(talla => (
                <div key={talla}>
                  <label style={{ fontSize: "0.75rem", color: "#6b7280" }}>{talla}</label>
                  <input 
                    type="number" 
                    min="0" 
                    value={stock[talla] || 0} 
                    onChange={(e) => setStock({...stock, [talla]: Number(e.target.value)})}
                    style={{ width: "100%", padding: "0.4rem", border: "1px solid #d1d5db", borderRadius: "6px" }}
                  />
                </div>
              ))}
            </div>
          </div>

          <hr style={{ border: "none", borderTop: "1px solid #eee", margin: "0.5rem 0" }} />

          <div>
            <label style={{ fontSize: "0.9rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.5rem" }}>Añadir Color</label>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input type="color" value={nuevoColor} onChange={(e) => setNuevoColor(e.target.value)} style={{ width: "44px", height: "44px", padding: 0, border: "none", borderRadius: "6px", cursor: "pointer", background: "none" }} />
              <button type="button" onClick={handleAgregarColor} style={{ flex: 1, height: "44px", background: "#e0e7ff", color: "#4f46e5", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>+ Agregar Color</button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "0.75rem", maxHeight: "160px", overflowY: "auto", paddingRight: "0.5rem" }}>
            {Object.keys(coloresData).map((hex) => (
              <div key={hex} onClick={() => setVistaPrevia({ tipo: 'color', hex })} style={{ border: vistaPrevia?.hex === hex ? "2px solid #4f46e5" : "1px solid #e5e7eb", borderRadius: "8px", padding: "0.5rem", display: "flex", flexDirection: "column", alignItems: "center", cursor: "pointer", background: vistaPrevia?.hex === hex ? "#f5f3ff" : "white" }}>
                <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center", marginBottom: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    <span style={{ width: "16px", height: "16px", borderRadius: "50%", backgroundColor: hex, border: "1px solid #ccc" }}></span>
                    <span style={{ fontSize: "0.7rem", fontWeight: "bold", color: "#374151" }}>{hex.toUpperCase()}</span>
                  </div>
                  <button type="button" onClick={(e) => { e.stopPropagation(); handleEliminarColor(hex); }} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "1.2rem", padding: 0 }}>×</button>
                </div>
                <label onClick={(e) => e.stopPropagation()} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", padding: "0.4rem", background: coloresData[hex] ? "#dcfce7" : "#f3f4f6", color: coloresData[hex] ? "#166534" : "#4b5563", borderRadius: "4px", fontSize: "0.75rem", fontWeight: "bold", cursor: "pointer", border: "1px dashed", borderColor: coloresData[hex] ? "#86efac" : "#d1d5db" }}>
                  {coloresData[hex] ? "✓ Foto Lista" : "📁 Subir Foto"}
                  <input type="file" accept="image/*" onChange={(e) => handleColorImage(hex, e.target.files[0])} style={{ display: "none" }} />
                </label>
              </div>
            ))}
          </div>

          <div style={{ marginTop: "0.5rem" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#374151", display: "block", marginBottom: "0.5rem" }}>Imagen General (Opcional)</label>
            <label style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", padding: "0.8rem", background: imagenGeneral ? "#dcfce7" : "#f9fafb", color: imagenGeneral ? "#166534" : "#4b5563", borderRadius: "8px", fontSize: "0.9rem", fontWeight: "bold", cursor: "pointer", border: "2px dashed", borderColor: imagenGeneral ? "#86efac" : "#d1d5db" }}>
              {imagenGeneral ? "✓ Imagen General Cargada" : "📁 Seleccionar Imagen General"}
              <input type="file" accept="image/*" onChange={(e) => handleGeneralImage(e.target.files[0])} style={{ display: "none" }} />
            </label>
          </div>

          <button type="submit" className="btn-primary" style={{ width: "100%", padding: "1rem", fontSize: "1rem", borderRadius: "8px", marginTop: "auto" }} disabled={guardando}>
            {guardando ? "Guardando..." : "Guardar Playera"}
          </button>
        </form>

        {/* COLUMNA DERECHA: VISOR CON CARRUSEL */}
        <div style={{ background: "#e5e7eb", borderRadius: "16px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", position: "relative" }}>
          <div style={{ position: "absolute", top: "1.5rem", background: "white", padding: "0.5rem 1.5rem", borderRadius: "20px", boxShadow: "0 2px 5px rgba(0,0,0,0.1)", fontSize: "0.85rem", fontWeight: "bold", color: "#4f46e5", zIndex: 10 }}>
            {vistaPrevia?.tipo === 'general' ? "Imagen General" : vistaPrevia?.hex ? `Color: ${vistaPrevia.hex.toUpperCase()}` : "Vista Previa"}
          </div>

          <div style={{ width: "100%", height: "100%", minHeight: "400px", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
            {opcionesVisor.length > 1 && (
              <button type="button" onClick={handleAnterior} style={{ position: "absolute", left: 0, background: "white", border: "none", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 2px 10px rgba(0,0,0,0.1)", zIndex: 10, fontSize: "1.2rem", color: "#4f46e5" }}>←</button>
            )}

            {imagenMostrada ? (
              <img src={imagenMostrada} alt="Vista previa" style={{ maxWidth: "80%", maxHeight: "450px", objectFit: "contain", borderRadius: "12px", boxShadow: "0 10px 30px rgba(0,0,0,0.15)" }} />
            ) : (
              <div style={{ textAlign: "center", color: "#9ca3af" }}>
                <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📸</div>
                <p>Selecciona un color o sube una imagen general<br/>para ver la previsualización aquí.</p>
              </div>
            )}

            {opcionesVisor.length > 1 && (
              <button type="button" onClick={handleSiguiente} style={{ position: "absolute", right: 0, background: "white", border: "none", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 2px 10px rgba(0,0,0,0.1)", zIndex: 10, fontSize: "1.2rem", color: "#4f46e5" }}>→</button>
            )}
          </div>
        </div>
      </div>

      {modalCategoria && (
        <div className="modal-overlay" onClick={() => setModalCategoria(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "400px", textAlign: "center" }}>
            <h2 style={{ marginBottom: "1rem", color: "#111827" }}>Nueva Categoría</h2>
            <input type="text" value={nuevaCat} onChange={(e) => setNuevaCat(e.target.value)} placeholder="Ej. Anime, Retro..." style={{ width: "100%", padding: "0.8rem", border: "1px solid #d1d5db", borderRadius: "8px", marginBottom: "1rem", fontSize: "1rem" }} />
            <div style={{ display: "flex", gap: "1rem" }}>
              <button type="button" onClick={() => setModalCategoria(false)} style={{ flex: 1, padding: "0.8rem", background: "#f3f4f6", color: "#4b5563", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Cancelar</button>
              <button type="button" onClick={async () => {
                if (!nuevaCat.trim()) return;
                try {
                  await agregarCategoria(nuevaCat);
                  setNuevaCat("");
                  setModalCategoria(false);
                } catch (err) {
                  alert("Error al crear categoría: " + err.message);
                }
              }} style={{ flex: 1, padding: "0.8rem", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Guardar</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminProductos;