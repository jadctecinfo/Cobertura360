import { useState } from "react";
import { api } from "../services/api";

const HOY = new Date().toISOString().slice(0, 10);

const REGISTRO_DIAGNOSTICO_INICIAL = {
  producto_id: "",
  item_revisado: "",
  momento: "ANTES",
  fecha_registro: HOY,
  dias_seguimiento: 0,
  condicion_observada: "",
  hallazgo_detalle: "",
  url_foto_evidencia: "",
  retroalimentacion_equipo: "",
  recomendacion_decision: "",
};

const ESTILO_ETIQUETA = {
  display: "flex",
  flexDirection: "column",
  gap: 5,
  fontSize: "0.8rem",
  fontWeight: 600,
  color: "var(--ink-secondary)",
};

export default function DiagnosticoPage({ catalogos, onGuardada, onVolver }) {
  const [cabecera, setCabecera] = useState({
    finca_id: catalogos.fincas?.[0]?.id || "",
    representante_tecnico: "",
    bloque_invernadero: "",
    cultivo: "",
    blanco_biologico: "",
    tipo_protocolo: "DIAGNOSTICO",
    fecha_evaluacion: HOY,
    observaciones_generales: "",
  });

  const [registros, setRegistros] = useState([{ ...REGISTRO_DIAGNOSTICO_INICIAL }]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  function onCabecera(e) {
    const { name, value } = e.target;
    setCabecera((prev) => ({ ...prev, [name]: value }));
  }

  function onRegistro(idx, campo, valor) {
    setRegistros((prev) =>
      prev.map((fila, i) => (i === idx ? { ...fila, [campo]: valor } : fila))
    );
  }

  function agregarRegistro() {
    setRegistros((prev) => [...prev, { ...REGISTRO_DIAGNOSTICO_INICIAL }]);
  }

  function quitarRegistro(idx) {
    setRegistros((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  }

  function subirFotoDiagnostico(idx, file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onRegistro(idx, "url_foto_evidencia", reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setGuardando(true);

    try {
      const payload = {
        ...cabecera,
        finca_id: Number(cabecera.finca_id),
        registros_diagnostico: registros.map((item) => ({
          ...item,
          producto_id: item.producto_id ? Number(item.producto_id) : null,
          dias_seguimiento: Number(item.dias_seguimiento ?? 0),
          fecha_registro: item.fecha_registro || cabecera.fecha_evaluacion,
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
          borderBottom: "1px solid var(--border-soft)",
        }}
      >
        <div>
          <span className="eng-tag eng-tag--dia" style={{ marginBottom: 6 }}>
            PROTOCOLO TÉCNICO
          </span>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>
            Diagnóstico en Campo
          </h2>
          <p className="eng-subtitle">
            Inspección técnica ANTES y DESPUÉS por ítem revisado, hallazgo, retroalimentación y decisión
          </p>
        </div>

        <button type="button" className="btn-outline" onClick={onVolver}>
          Volver al panel
        </button>
      </div>

      {error && <div className="eng-msg eng-msg--error">{error}</div>}

      <h3 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: 12 }}>
        1. Datos generales de la inspección
      </h3>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
          marginBottom: 22,
        }}
      >
        <label style={ESTILO_ETIQUETA}>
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

        <label style={ESTILO_ETIQUETA}>
          Fecha evaluación *
          <input
            type="date"
            name="fecha_evaluacion"
            value={cabecera.fecha_evaluacion}
            onChange={onCabecera}
            required
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Representante técnico *
          <input
            type="text"
            name="representante_tecnico"
            value={cabecera.representante_tecnico}
            onChange={onCabecera}
            required
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Bloque / Invernadero
          <input
            type="text"
            name="bloque_invernadero"
            value={cabecera.bloque_invernadero}
            onChange={onCabecera}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Cultivo *
          <input
            type="text"
            name="cultivo"
            value={cabecera.cultivo}
            onChange={onCabecera}
            required
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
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
          borderTop: "1px solid var(--border-soft)",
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
              2. Registros de diagnóstico por ítem revisado
            </h3>
            <p className="eng-subtitle">
              Documenta condición observada, hallazgos, evidencia fotográfica y recomendación técnica
            </p>
          </div>

          <button type="button" className="btn-outline" onClick={agregarRegistro}>
            + Agregar ítem
          </button>
        </div>

        {registros.map((item, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: 10,
              alignItems: "end",
              padding: 12,
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border-soft)",
              marginBottom: 10,
            }}
          >
            <label style={ESTILO_ETIQUETA}>
              Producto asociado
              <select
                value={item.producto_id}
                onChange={(e) => onRegistro(idx, "producto_id", e.target.value)}
              >
                <option value="">Sin producto</option>
                {catalogos.productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre_comercial}
                  </option>
                ))}
              </select>
            </label>

            <label style={ESTILO_ETIQUETA}>
              Ítem revisado *
              <input
                type="text"
                placeholder="Ej: Equipo aspersión, tercio medio"
                value={item.item_revisado}
                required
                onChange={(e) => onRegistro(idx, "item_revisado", e.target.value)}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Momento *
              <select
                value={item.momento}
                required
                onChange={(e) => onRegistro(idx, "momento", e.target.value)}
              >
                <option value="ANTES">ANTES</option>
                <option value="DESPUES">DESPUES</option>
              </select>
            </label>

            <label style={ESTILO_ETIQUETA}>
              Fecha registro
              <input
                type="date"
                value={item.fecha_registro}
                onChange={(e) => onRegistro(idx, "fecha_registro", e.target.value)}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Días seguimiento
              <input
                type="number"
                min="0"
                value={item.dias_seguimiento}
                onChange={(e) => onRegistro(idx, "dias_seguimiento", e.target.value)}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Condición observada
              <input
                type="text"
                placeholder="Ej: Presión inestable, humedad alta"
                value={item.condicion_observada}
                onChange={(e) => onRegistro(idx, "condicion_observada", e.target.value)}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Detalle del hallazgo
              <input
                type="text"
                placeholder="Descripción técnica del hallazgo"
                value={item.hallazgo_detalle}
                onChange={(e) => onRegistro(idx, "hallazgo_detalle", e.target.value)}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              URL foto evidencia
              <input
                type="text"
                placeholder="https://... o carga archivo"
                value={item.url_foto_evidencia}
                onChange={(e) => onRegistro(idx, "url_foto_evidencia", e.target.value)}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Subir foto hallazgo
              <input
                type="file"
                accept="image/*"
                onChange={(e) => subirFotoDiagnostico(idx, e.target.files?.[0])}
                style={{ padding: "5px 8px" }}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Retroalimentación equipo
              <input
                type="text"
                placeholder="Puntos trabajados con operarios/técnicos"
                value={item.retroalimentacion_equipo}
                onChange={(e) =>
                  onRegistro(idx, "retroalimentacion_equipo", e.target.value)
                }
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Recomendación / decisión
              <input
                type="text"
                placeholder="Acción o decisión recomendada"
                value={item.recomendacion_decision}
                onChange={(e) =>
                  onRegistro(idx, "recomendacion_decision", e.target.value)
                }
              />
            </label>

            <button type="button" className="btn-outline" onClick={() => quitarRegistro(idx)}>
              Quitar
            </button>
          </div>
        ))}
      </div>

      <div
        style={{
          paddingTop: 18,
          borderTop: "1px solid var(--border-soft)",
          marginBottom: 16,
        }}
      >
        <label style={ESTILO_ETIQUETA}>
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
          {guardando ? "Guardando..." : "Guardar diagnóstico"}
        </button>
        <button type="button" className="btn-outline" onClick={onVolver}>
          Cancelar
        </button>
      </div>
    </form>
  );
}