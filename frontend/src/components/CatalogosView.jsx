import { useState } from "react";
import { api } from "../services/api";

export default function CatalogosView({ catalogos, onActualizado }) {
  const [fincaForm, setFincaForm] = useState({ id: null, nombre: "", ubicacion: "", contacto_tecnico: "" });
  const [productoForm, setProductoForm] = useState({
    id: null,
    nombre_comercial: "",
    ingrediente_activo: "",
    tipo_producto: "",
  });
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  async function guardarFinca(e) {
    e.preventDefault();
    setError("");
    setMensaje("");
    try {
      if (fincaForm.id) {
        await api.actualizarFinca(fincaForm.id, fincaForm);
        setMensaje("Finca actualizada.");
      } else {
        await api.crearFinca(fincaForm);
        setMensaje("Finca registrada.");
      }
      setFincaForm({ id: null, nombre: "", ubicacion: "", contacto_tecnico: "" });
      onActualizado();
    } catch (err) {
      setError(err.message);
    }
  }

  async function guardarProducto(e) {
    e.preventDefault();
    setError("");
    setMensaje("");
    try {
      if (productoForm.id) {
        await api.actualizarProducto(productoForm.id, productoForm);
        setMensaje("Producto actualizado.");
      } else {
        await api.crearProducto(productoForm);
        setMensaje("Producto agregado al catálogo.");
      }
      setProductoForm({ id: null, nombre_comercial: "", ingrediente_activo: "", tipo_producto: "" });
      onActualizado();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 20 }}>
      {error && (
        <div style={{ gridColumn: "1 / -1", background: "#fee2e2", color: "#991b1b", padding: 12, borderRadius: 8 }}>
          {error}
        </div>
      )}
      {mensaje && (
        <div style={{ gridColumn: "1 / -1", background: "#dcfce7", color: "#166534", padding: 12, borderRadius: 8 }}>
          {mensaje}
        </div>
      )}

      <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
        <h3>Fincas</h3>
        <form onSubmit={guardarFinca} style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          <input type="text" placeholder="Nombre de la finca *" value={fincaForm.nombre} required onChange={(e) => setFincaForm({ ...fincaForm, nombre: e.target.value })} />
          <input type="text" placeholder="Ubicación" value={fincaForm.ubicacion} onChange={(e) => setFincaForm({ ...fincaForm, ubicacion: e.target.value })} />
          <input type="text" placeholder="Contacto técnico" value={fincaForm.contacto_tecnico} onChange={(e) => setFincaForm({ ...fincaForm, contacto_tecnico: e.target.value })} />
          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit">{fincaForm.id ? "Actualizar Finca" : "Agregar Finca"}</button>
            {fincaForm.id && (
              <button type="button" onClick={() => setFincaForm({ id: null, nombre: "", ubicacion: "", contacto_tecnico: "" })}>
                Cancelar edición
              </button>
            )}
          </div>
        </form>

        <ul style={{ paddingLeft: 18 }}>
          {catalogos.fincas.map((f) => (
            <li key={f.id} style={{ marginBottom: 6 }}>
              <strong>{f.nombre}</strong> {f.ubicacion ? `— ${f.ubicacion}` : ""}{" "}
              <button type="button" onClick={() => setFincaForm({ id: f.id, nombre: f.nombre, ubicacion: f.ubicacion || "", contacto_tecnico: f.contacto_tecnico || "" })}>
                Editar
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
        <h3>Catálogo de Productos</h3>
        <form onSubmit={guardarProducto} style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          <input type="text" placeholder="Nombre comercial *" value={productoForm.nombre_comercial} required onChange={(e) => setProductoForm({ ...productoForm, nombre_comercial: e.target.value })} />
          <input type="text" placeholder="Ingrediente activo" value={productoForm.ingrediente_activo} onChange={(e) => setProductoForm({ ...productoForm, ingrediente_activo: e.target.value })} />
          <input type="text" placeholder="Tipo de producto" value={productoForm.tipo_producto} onChange={(e) => setProductoForm({ ...productoForm, tipo_producto: e.target.value })} />
          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit">{productoForm.id ? "Actualizar Producto" : "Agregar Producto"}</button>
            {productoForm.id && (
              <button type="button" onClick={() => setProductoForm({ id: null, nombre_comercial: "", ingrediente_activo: "", tipo_producto: "" })}>
                Cancelar edición
              </button>
            )}
          </div>
        </form>

        <ul style={{ paddingLeft: 18 }}>
          {catalogos.productos.map((p) => (
            <li key={p.id} style={{ marginBottom: 6 }}>
              <strong>{p.nombre_comercial}</strong> {p.ingrediente_activo ? `(${p.ingrediente_activo})` : ""}{" "}
              <button type="button" onClick={() => setProductoForm({ id: p.id, nombre_comercial: p.nombre_comercial, ingrediente_activo: p.ingrediente_activo || "", tipo_producto: p.tipo_producto || "" })}>
                Editar
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}