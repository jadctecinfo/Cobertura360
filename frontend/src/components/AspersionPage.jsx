import { useState } from "react";
import { api } from "../services/api";

const HOY = new Date().toISOString().slice(0, 10);

const PAPEL_INICIAL = {
  colaborador_aplicador: "",
  area_aplicacion: "",
  cumple_patron: "CUMPLE",
  url_imagen_papel: "",
  observacion_papel: "",
};

const CABECERA_INICIAL = (catalogos) => ({
  finca_id: catalogos.fincas?.[0]?.id || "",
  representante_tecnico: "",
  bloque_invernadero: "",
  cultivo: "",
  blanco_biologico: "",
  tipo_protocolo: "ASEGURAMIENTO_ASPERSION",
  fecha_evaluacion: HOY,
  observaciones_generales: "",
});

const DETALLE_INICIAL = (catalogos) => ({
  producto_id: catalogos.productos?.[0]?.id || "",
  dosis_recomendada: "",
  dosis_pesada: "",
  orden_mezcla_ok: true,
  agua_ph: "",
  agua_dureza_ppm: "",
  caldo_ph: "",
  caldo_ce: "",
  presion_bomba_psi: "",
  presion_campo_psi: "",
  implemento: "",
  tipo_boquilla: "",
  tecnica_aplicacion: "",
  metodo_cobertura: "PAPEL_HIDROSENSIBLE",
  patron_referencia: "",
  calificacion_cobertura: "ALTA",
  url_evidencia_cobertura: "",
  diagnostico_tecnico: "",
  plan_accion: "",
});

const ESTILO_ETIQUETA = {
  display: "flex",
  flexDirection: "column",
  gap: 5,
  fontSize: "0.8rem",
  fontWeight: 600,
  color: "var(--ink-secondary)",
};

export default function AspersionPage({ catalogos, onGuardada, onVolver }) {
  const [cabecera, setCabecera] = useState(() => CABECERA_INICIAL(catalogos));
  const [detalle, setDetalle] = useState(() => DETALLE_INICIAL(catalogos));
  const [papelesAplicadores, setPapelesAplicadores] = useState([{ ...PAPEL_INICIAL }]);
  const [protocoloCompletado, setProtocoloCompletado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensajeEstado, setMensajeEstado] = useState("");

  const pBomba = Number(detalle.presion_bomba_psi);
  const pCampo = Number(detalle.presion_campo_psi);
  const caidaPsi =
    detalle.presion_bomba_psi !== "" &&
    detalle.presion_campo_psi !== "" &&
    !Number.isNaN(pBomba) &&
    !Number.isNaN(pCampo)
      ? `${(pBomba - pCampo).toFixed(2)} PSI`
      : "—";

  function onCabecera(e) {
    const { name, value } = e.target;
    setCabecera((prev) => ({ ...prev, [name]: value }));
  }

  function onDetalle(e) {
    const { name, value, type, checked } = e.target;
    setDetalle((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function onPapel(idx, campo, valor) {
    setPapelesAplicadores((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [campo]: valor } : item))
    );
  }

  function agregarPapel() {
    setPapelesAplicadores((prev) => [...prev, { ...PAPEL_INICIAL }]);
  }

  function quitarPapel(idx) {
    setPapelesAplicadores((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
    );
  }

  function subirImagenPapel(idx, file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onPapel(idx, "url_imagen_papel", reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function generarNuevoProtocoloAspersion() {
    setCabecera(CABECERA_INICIAL(catalogos));
    setDetalle(DETALLE_INICIAL(catalogos));
    setPapelesAplicadores([{ ...PAPEL_INICIAL }]);
    setProtocoloCompletado(false);
    setError("");
    setMensajeEstado("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMensajeEstado("");
    setGuardando(true);

    try {
      const papelesValidos = papelesAplicadores.filter(
        (p) =>
          p.colaborador_aplicador.trim() ||
          p.area_aplicacion.trim() ||
          p.url_imagen_papel.trim() ||
          p.observacion_papel.trim()
      );

      const evidenciaPrincipal =
        detalle.url_evidencia_cobertura.trim() ||
        papelesValidos.find((p) => p.url_imagen_papel)?.url_imagen_papel ||
        null;

      const resumenPapeles =
        papelesValidos.length > 0
          ? papelesValidos
              .map(
                (p, i) =>
                  `[Papel #${i + 1} | Aplicador: ${p.colaborador_aplicador || "N/A"} | Área: ${
                    p.area_aplicacion || "N/A"
                  } | Patrón: ${p.cumple_patron}${
                    p.observacion_papel ? ` | Obs: ${p.observacion_papel}` : ""
                  }${p.url_imagen_papel ? ` | Imagen: ${p.url_imagen_papel}` : ""}]`
              )
              .join(" ")
          : "";

      const observacionesFinales = [
        cabecera.observaciones_generales?.trim(),
        resumenPapeles ? `Evidencias papeles hidrosensibles: ${resumenPapeles}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const payload = {
        ...cabecera,
        finca_id: Number(cabecera.finca_id),
        observaciones_generales: observacionesFinales || null,
        aseguramiento: {
          ...detalle,
          url_evidencia_cobertura: evidenciaPrincipal,
        },
      };

      const res = await api.crearEvaluacion(payload);
      setProtocoloCompletado(true);
      setMensajeEstado(
        res.mensaje ||
          "Protocolo de aseguramiento guardado. Ya puedes generar uno nuevo o volver al panel."
      );
      if (typeof onGuardada === "function") {
        onGuardada(res, { mantenerseEnPagina: true });
      }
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
          <span className="eng-tag eng-tag--asp" style={{ marginBottom: 6 }}>
            PROTOCOLO TÉCNICO
          </span>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>
            Aseguramiento de Aspersión
          </h2>
          <p className="eng-subtitle">
            Calibración, mezcla, presiones, papeles hidrosensibles por aplicador y comparación contra patrón
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {protocoloCompletado && (
            <button type="button" onClick={generarNuevoProtocoloAspersion}>
              + Nueva aspersión
            </button>
          )}
          <button type="button" className="btn-outline" onClick={onVolver}>
            Volver al panel
          </button>
        </div>
      </div>

      {error && <div className="eng-msg eng-msg--error">{error}</div>}
      {mensajeEstado && <div className="eng-msg eng-msg--ok">{mensajeEstado}</div>}

      <h3 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: 12 }}>
        1. Datos generales de la evaluación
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

      <h3
        style={{
          fontSize: "0.95rem",
          fontWeight: 700,
          paddingTop: 18,
          borderTop: "1px solid var(--border-soft)",
          marginBottom: 12,
        }}
      >
        2. Mezcla, calidad de agua/caldo, presiones y patrón de referencia
      </h3>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <label style={ESTILO_ETIQUETA}>
          Producto
          <select name="producto_id" value={detalle.producto_id} onChange={onDetalle}>
            <option value="">Sin producto</option>
            {catalogos.productos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre_comercial}
              </option>
            ))}
          </select>
        </label>

        <label style={ESTILO_ETIQUETA}>
          Dosis recomendada
          <input
            type="text"
            name="dosis_recomendada"
            value={detalle.dosis_recomendada}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Dosis pesada
          <input
            type="text"
            name="dosis_pesada"
            value={detalle.dosis_pesada}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Agua pH
          <input
            type="number"
            step="0.01"
            name="agua_ph"
            value={detalle.agua_ph}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Agua dureza (ppm)
          <input
            type="number"
            step="0.01"
            name="agua_dureza_ppm"
            value={detalle.agua_dureza_ppm}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Caldo pH
          <input
            type="number"
            step="0.01"
            name="caldo_ph"
            value={detalle.caldo_ph}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Caldo CE
          <input
            type="number"
            step="0.01"
            name="caldo_ce"
            value={detalle.caldo_ce}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Presión bomba (PSI)
          <input
            type="number"
            step="0.01"
            name="presion_bomba_psi"
            value={detalle.presion_bomba_psi}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Presión campo (PSI)
          <input
            type="number"
            step="0.01"
            name="presion_campo_psi"
            value={detalle.presion_campo_psi}
            onChange={onDetalle}
          />
        </label>

        <div>
          <span className="dash-kpi-mini__label">Caída de presión</span>
          <div
            className="eng-mono"
            style={{
              marginTop: 5,
              height: 36,
              display: "flex",
              alignItems: "center",
              padding: "0 11px",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent)",
              fontWeight: 700,
            }}
          >
            {caidaPsi}
          </div>
        </div>

        <label style={ESTILO_ETIQUETA}>
          Implemento
          <input
            type="text"
            name="implemento"
            value={detalle.implemento}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Tipo boquilla
          <input
            type="text"
            name="tipo_boquilla"
            value={detalle.tipo_boquilla}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Técnica aplicación
          <input
            type="text"
            name="tecnica_aplicacion"
            value={detalle.tecnica_aplicacion}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Patrón de referencia establecido *
          <input
            type="text"
            name="patron_referencia"
            placeholder="Ej: >= 40 gotas/cm², cobertura uniforme"
            value={detalle.patron_referencia}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Resultado vs. patrón establecido
          <select
            name="calificacion_cobertura"
            value={detalle.calificacion_cobertura}
            onChange={onDetalle}
          >
            <option value="ALTA">ALTA — Cumple patrón</option>
            <option value="MEDIA">MEDIA — Cumplimiento parcial</option>
            <option value="BAJA">BAJA — Por debajo del patrón</option>
          </select>
        </label>

        <label
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingTop: 22,
            fontSize: "0.84rem",
            fontWeight: 600,
            color: "var(--ink-primary)",
          }}
        >
          <input
            type="checkbox"
            name="orden_mezcla_ok"
            checked={Boolean(detalle.orden_mezcla_ok)}
            onChange={onDetalle}
            style={{ width: "auto", height: "auto" }}
          />
          Orden de mezcla OK
        </label>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          padding: 14,
          borderRadius: "var(--radius-sm)",
          backgroundColor: "var(--bg-subtle)",
          border: "1px solid var(--border-soft)",
          marginBottom: 22,
        }}
      >
        <div>
          <div className="dash-kpi-mini__label">Patrón establecido</div>
          <div style={{ marginTop: 4, fontWeight: 600 }}>
            {detalle.patron_referencia || "Sin definir"}
          </div>
        </div>
        <div>
          <div className="dash-kpi-mini__label">Comparación obtenida</div>
          <div style={{ marginTop: 4, fontWeight: 600 }}>
            {detalle.calificacion_cobertura || "—"}
          </div>
        </div>
        <div>
          <div className="dash-kpi-mini__label">Caída de presión</div>
          <div className="eng-mono" style={{ marginTop: 4, fontWeight: 700 }}>
            {caidaPsi}
          </div>
        </div>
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
          <h3 style={{ fontSize: "0.95rem", fontWeight: 700, margin: 0 }}>
            3. Papeles hidrosensibles por colaborador aplicador en el área
          </h3>
          <button type="button" className="btn-outline" onClick={agregarPapel}>
            + Agregar aplicador
          </button>
        </div>

        {papelesAplicadores.map((pap, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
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
              Colaborador aplicador
              <input
                type="text"
                placeholder="Nombre del aplicador"
                value={pap.colaborador_aplicador}
                onChange={(e) => onPapel(idx, "colaborador_aplicador", e.target.value)}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Área / cama / surco
              <input
                type="text"
                placeholder="Ej: Nave 2 - Camas 10-14"
                value={pap.area_aplicacion}
                onChange={(e) => onPapel(idx, "area_aplicacion", e.target.value)}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Frente al patrón
              <select
                value={pap.cumple_patron}
                onChange={(e) => onPapel(idx, "cumple_patron", e.target.value)}
              >
                <option value="CUMPLE">Cumple patrón</option>
                <option value="PARCIAL">Cumple parcial</option>
                <option value="NO_CUMPLE">No cumple patrón</option>
              </select>
            </label>

            <label style={ESTILO_ETIQUETA}>
              Subir imagen papel
              <input
                type="file"
                accept="image/*"
                onChange={(e) => subirImagenPapel(idx, e.target.files?.[0])}
                style={{ padding: "5px 8px" }}
              />
            </label>

            <label style={ESTILO_ETIQUETA}>
              Observación vs. patrón
              <input
                type="text"
                placeholder="Densidad o cobertura observada"
                value={pap.observacion_papel}
                onChange={(e) => onPapel(idx, "observacion_papel", e.target.value)}
              />
            </label>

            <button type="button" className="btn-outline" onClick={() => quitarPapel(idx)}>
              Quitar
            </button>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 12,
          paddingTop: 18,
          borderTop: "1px solid var(--border-soft)",
          marginBottom: 16,
        }}
      >
        <label style={ESTILO_ETIQUETA}>
          Diagnóstico técnico
          <textarea
            name="diagnostico_tecnico"
            rows="2"
            value={detalle.diagnostico_tecnico}
            onChange={onDetalle}
          />
        </label>

        <label style={ESTILO_ETIQUETA}>
          Plan de acción
          <textarea
            name="plan_accion"
            rows="2"
            value={detalle.plan_accion}
            onChange={onDetalle}
          />
        </label>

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

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar aseguramiento"}
        </button>
        {protocoloCompletado && (
          <button
            type="button"
            className="btn-outline"
            onClick={generarNuevoProtocoloAspersion}
          >
            + Nueva aspersión
          </button>
        )}
        <button type="button" className="btn-outline" onClick={onVolver}>
          Cancelar
        </button>
      </div>
    </form>
  );
}