import { useState } from "react";
import { api } from "../services/api";

const HOY = new Date().toISOString().slice(0, 10);

const LECTURA_EFICACIA_INICIAL = {
  producto_id: "",
  variedad_marcada: "",
  identificador_unidad: "",
  momento: "ANTES",
  dias_despues_aplicacion: 0,
  valor_evaluado: "",
  calificacion_eficacia: "ALTA",
  observacion: "",
};

export default function EficaciaPage({ catalogos, onGuardada, onVolver }) {
  const [cabecera, setCabecera] = useState({
    finca_id: catalogos.fincas?.[0]?.id || "",
    representante_tecnico: "",
    bloque_invernadero: "",
    cultivo: "",
    blanco_biologico: "",
    tipo_protocolo: "PRUEBA_EFICACIA",
    fecha_evaluacion: HOY,
    observaciones_generales: "",
  });

  const [lecturas, setLecturas] = useState([{ ...LECTURA_EFICACIA_INICIAL }]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  function onCabecera(e) {
    const { name, value } = e.target;
    setCabecera((prev) => ({ ...prev, [name]: value }));
  }

  function onLectura(idx, campo, valor) {
    setLecturas((prev) =>
      prev.map((fila, i) => (i === idx ? { ...fila, [campo]: valor } : fila))
    );
  }

  function agregarLectura() {
    setLecturas((prev) => [...prev, { ...LECTURA_EFICACIA_INICIAL }]);
  }

  function quitarLectura(idx) {
    setLecturas((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setGuardando(true);

    try {
      const payload = {
        ...cabecera,
        finca_id: Number(cabecera.finca_id),
        lecturas_eficacia: lecturas.map((item) => ({
          ...item,
          producto_id: item.producto_id ? Number(item.producto_id) : null,
          dias_despues_aplicacion: Number(item.dias_despues_aplicacion ?? 0),
        })),
      };

      const res = await api.crearEvaluacion(payload);
      onGuardada(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  const etiquetaCampo = {
    display: "flex",
    flexDirection: "column",
    gap: 5,
    fontSize: "0.8rem",
    fontWeight: 600,
    color: "var(--ink-secondary)",
  };

  return (
    <form onSubmit={handleSubmit} className="eng-card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          paddingBottom: 16,
          marginBottom: 20,
          borderBottom: "1px solid var(--border-hairline)",
        }}
      >
        <div>
          <span className="eng-tag eng-tag--efi" style={{ marginBottom: 6 }}>
            PROTOCOLO TÉCNICO
          </span>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>
            Prueba de Eficacia
          </h2>
          <p className="eng-subtitle">
            Evaluación de control biológico o sanitario por variedad marcada, unidad, momento y DDA
          </p>
        </div>

        <button type="button" className="btn-outline" onClick={onVolver}>
          Volver al panel
        </button>
      </div>

      {error && <div className="eng-msg eng-msg--error">{error}</div>}

      <h3 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: 12 }}>
        1. Datos generales de la prueba
      </h3>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
          marginBottom: 22,
        }}
      >
        <label style={etiquetaCampo}>
          Finca *
          <select name="finca_id" value={cabecera.finca_id} onChange={onCabecera} required>
            <option value="">Selecciona una finca</option>
            {catalogos.fincas.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </select>
        </label>

        <label style={etiquetaCampo}>
          Fecha evaluación *
          <input
            type="date"
            name="fecha_evaluacion"
            value={cabecera.fecha_evaluacion}
            onChange={onCabecera}
            required
          />
        </label>

        <label style={etiquetaCampo}>
          Representante técnico *
          <input
            type="text"
            name="representante_tecnico"
            value={cabecera.representante_tecnico}
            onChange={onCabecera}
            required
          />
        </label>

        <label style={etiquetaCampo}>
          Bloque / Invernadero
          <input
            type="text"
            name="bloque_invernadero"
            value={cabecera.bloque_invernadero}
            onChange={onCabecera}
          />
        </label>

        <label style={etiquetaCampo}>
          Cultivo *
          <input
            type="text"
            name="cultivo"
            value={cabecera.cultivo}
            onChange={onCabecera}
            required
          />
        </label>

        <label style={etiquetaCampo}>
          Blanco biológico *
          <input
            type="text"
            name="blanco_biologico"
            value={cabecera.blanco_biologico}
            onChange={onCabecera}
            required
          />
        </label>
      </div>

      <div
        style={{
          paddingTop: 18,
          borderTop: "1px solid var(--border-hairline)",
          marginBottom: 22,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          <div>
            <h3 style={{ fontSize: "0.95rem", fontWeight: 700, margin: 0 }}>
              2. Lecturas de eficacia por unidad y momento
            </h3>
            <p className="eng-subtitle">
              Registra evaluaciones ANTES y DESPUÉS de aplicación con días de seguimiento (DDA)
            </p>
          </div>

          <button type="button" className="btn-outline" onClick={agregarLectura}>
            + Agregar lectura
          </button>
        </div>

        {lecturas.map((item, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))",
              gap: 10,
              alignItems: "end",
              padding: 12,
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border-hairline)",
              marginBottom: 10,
            }}
          >
            <label style={etiquetaCampo}>
              Producto evaluado
              <select
                value={item.producto_id}
                onChange={(e) => onLectura(idx, "producto_id", e.target.value)}
              >
                <option value="">Sin producto</option>
                {catalogos.productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre_comercial}
                  </option>
                ))}
              </select>
            </label>

            <label style={etiquetaCampo}>
              Variedad marcada *
              <input
                type="text"
                placeholder="Ej: Freedom / Mondial"
                value={item.variedad_marcada}
                required
                onChange={(e) => onLectura(idx, "variedad_marcada", e.target.value)}
              />
            </label>

            <label style={etiquetaCampo}>
              Identificador unidad
              <input
                type="text"
                placeholder="Ej: Tallo/Planta #1"
                value={item.identificador_unidad}
                onChange={(e) => onLectura(idx, "identificador_unidad", e.target.value)}
              />
            </label>

            <label style={etiquetaCampo}>
              Momento *
              <select
                value={item.momento}
                required
                onChange={(e) => onLectura(idx, "momento", e.target.value)}
              >
                <option value="ANTES">ANTES</option>
                <option value="DESPUES">DESPUES</option>
              </select>
            </label>

            <label style={etiquetaCampo}>
              Días después aplicación (DDA)
              <input
                type="number"
                min="0"
                value={item.dias_despues_aplicacion}
                onChange={(e) => onLectura(idx, "dias_despues_aplicacion", e.target.value)}
              />
            </label>

            <label style={etiquetaCampo}>
              Valor evaluado
              <input
                type="text"
                placeholder="Ej: 85% control / 2 indiv."
                value={item.valor_evaluado}
                onChange={(e) => onLectura(idx, "valor_evaluado", e.target.value)}
              />
            </label>

            <label style={etiquetaCampo}>
              Calificación eficacia *
              <select
                value={item.calificacion_eficacia}
                required
                onChange={(e) => onLectura(idx, "calificacion_eficacia", e.target.value)}
              >
                <option value="ALTA">ALTA</option>
                <option value="MEDIA">MEDIA</option>
                <option value="BAJA">BAJA</option>
              </select>
            </label>

            <label style={etiquetaCampo}>
              Observación
              <input
                type="text"
                placeholder="Detalle de la lectura"
                value={item.observacion}
                onChange={(e) => onLectura(idx, "observacion", e.target.value)}
              />
            </label>

            <button type="button" className="btn-outline" onClick={() => quitarLectura(idx)}>
              Quitar
            </button>
          </div>
        ))}
      </div>

      <div
        style={{
          paddingTop: 18,
          borderTop: "1px solid var(--border-hairline)",
          marginBottom: 16,
        }}
      >
        <label style={etiquetaCampo}>
          Observaciones generales
          <textarea
            name="observaciones_generales"
            rows="2"
            value={cabecera.observaciones_generales}
            onChange={onCabecera}
          />
        </label>
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar prueba de eficacia"}
        </button>
        <button type="button" className="btn-outline" onClick={onVolver}>
          Cancelar
        </button>
      </div>
    </form>
  );
}