import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function InformeEvaluacion({
  informe,
  catalogos,
  onVolver,
  onRefrescarInforme,
  modoInformes = false,
  evaluacionesLista = [],
  onSeleccionar,
}) {
  const { evaluacion, detalle, lecturas = [], registros = [] } = informe;
  const [observaciones, setObservaciones] = useState(evaluacion.observaciones_generales || "");
  const [guardandoObs, setGuardandoObs] = useState(false);

  const [segEficacia, setSegEficacia] = useState({
    producto_id: "",
    variedad_marcada: "",
    identificador_unidad: "",
    momento: "DESPUES",
    dias_despues_aplicacion: 7,
    valor_evaluado: "",
    calificacion_eficacia: "",
    observacion: "",
  });

  const [segFito, setSegFito] = useState({
    producto_id: "",
    variedad_marcada: "",
    identificador_unidad: "",
    momento: "DESPUES",
    dias_despues_aplicacion: 3,
    hallazgo_sintoma: "",
    calificacion_fito: "",
    url_evidencia_foto: "",
    observacion: "",
  });

  const [segDiag, setSegDiag] = useState({
    producto_id: "",
    item_revisado: "",
    momento: "DESPUES",
    fecha_registro: new Date().toISOString().slice(0, 10),
    dias_seguimiento: 7,
    condicion_observada: "",
    hallazgo_detalle: "",
    url_foto_evidencia: "",
    retroalimentacion_equipo: "",
    recomendacion_decision: "",
  });

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setObservaciones(evaluacion.observaciones_generales || "");
    setMensaje("");
    setError("");
  }, [evaluacion.id, evaluacion.observaciones_generales]);

  async function guardarObservaciones(e) {
    e.preventDefault();
    setError("");
    setMensaje("");
    setGuardandoObs(true);
    try {
      await api.actualizarObservaciones(evaluacion.id, observaciones);
      setMensaje("Observaciones actualizadas.");
      await onRefrescarInforme(evaluacion.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardandoObs(false);
    }
  }

  async function guardarSeguimiento(e) {
    e.preventDefault();
    setError("");
    setMensaje("");
    try {
      if (evaluacion.tipo_protocolo === "PRUEBA_EFICACIA") {
        await api.agregarLecturas(evaluacion.id, { lecturas_eficacia: [segEficacia] });
      } else if (evaluacion.tipo_protocolo === "PRUEBA_FITO") {
        await api.agregarLecturas(evaluacion.id, { lecturas_fito: [segFito] });
      } else if (evaluacion.tipo_protocolo === "DIAGNOSTICO") {
        await api.agregarLecturas(evaluacion.id, { registros_diagnostico: [segDiag] });
      }
      setMensaje("Lectura de seguimiento registrada.");
      await onRefrescarInforme(evaluacion.id);
    } catch (err) {
      setError(err.message);
    }
  }

  const contenidoInforme = (
    <section className="panel">
      <div className="panel-head no-print">
        <button type="button" className="btn-outline" onClick={onVolver}>
          ← Volver
        </button>
        <button type="button" onClick={() => window.print()}>
          Imprimir / PDF
        </button>
      </div>

      <h2>
        Informe #{evaluacion.id} — {evaluacion.tipo_protocolo}
      </h2>

      {error && <div className="banner-msg error">{error}</div>}
      {mensaje && <div className="banner-msg ok">{mensaje}</div>}

      <div className="meta-grid">
        <div>
          <strong>Finca:</strong> {evaluacion.finca_nombre}
        </div>
        <div>
          <strong>Fecha:</strong> {String(evaluacion.fecha_evaluacion).slice(0, 10)}
        </div>
        <div>
          <strong>Cultivo:</strong> {evaluacion.cultivo}
        </div>
        <div>
          <strong>Blanco:</strong> {evaluacion.blanco_biologico}
        </div>
        <div>
          <strong>Bloque:</strong> {evaluacion.bloque_invernadero || "—"}
        </div>
        <div>
          <strong>Técnico:</strong> {evaluacion.representante_tecnico}
        </div>
        <div>
          <strong>Estado:</strong> {evaluacion.estado}
        </div>
      </div>

      {evaluacion.tipo_protocolo === "ASEGURAMIENTO_ASPERSION" && detalle && (
        <div className="section-block">
          <h3>Detalle de Aseguramiento de Aspersión</h3>
          <div className="grid-cols">
            <div>
              <strong>Producto:</strong> {detalle.producto_nombre || "—"}
            </div>
            <div>
              <strong>Dosis rec. / pesada:</strong> {detalle.dosis_recomendada || "—"} /{" "}
              {detalle.dosis_pesada || "—"}
            </div>
            <div>
              <strong>Orden mezcla OK:</strong> {detalle.orden_mezcla_ok ? "Sí" : "No"}
            </div>
            <div>
              <strong>Agua pH / Dureza:</strong> {detalle.agua_ph ?? "—"} /{" "}
              {detalle.agua_dureza_ppm ?? "—"} ppm
            </div>
            <div>
              <strong>Caldo pH / CE:</strong> {detalle.caldo_ph ?? "—"} /{" "}
              {detalle.caldo_ce ?? "—"}
            </div>
            <div>
              <strong>Bomba / Campo / Caída:</strong> {detalle.presion_bomba_psi ?? "—"} /{" "}
              {detalle.presion_campo_psi ?? "—"} / {detalle.caida_presion_psi ?? "—"} PSI
            </div>
            <div>
              <strong>Implemento / Boquilla:</strong> {detalle.implemento || "—"} /{" "}
              {detalle.tipo_boquilla || "—"}
            </div>
            <div>
              <strong>Técnica aplicación:</strong> {detalle.tecnica_aplicacion || "—"}
            </div>
            <div>
              <strong>Método cobertura:</strong> {detalle.metodo_cobertura || "—"}
            </div>
            <div>
              <strong>Patrón referencia:</strong> {detalle.patron_referencia || "—"}
            </div>
            <div>
              <strong>Calificación cobertura:</strong> {detalle.calificacion_cobertura || "—"}
            </div>
          </div>

          {detalle.url_evidencia_cobertura && (
            <div style={{ marginTop: 12 }}>
              <strong>Evidencia de cobertura:</strong>
              <div>
                <img
                  src={detalle.url_evidencia_cobertura}
                  alt="Evidencia cobertura"
                  className="evidence-preview"
                />
              </div>
            </div>
          )}

          <p style={{ marginTop: 12 }}>
            <strong>Diagnóstico técnico:</strong> {detalle.diagnostico_tecnico || "—"}
          </p>
          <p>
            <strong>Plan de acción:</strong> {detalle.plan_accion || "—"}
          </p>
        </div>
      )}

      {evaluacion.tipo_protocolo === "PRUEBA_EFICACIA" && (
        <div className="section-block">
          <h3>Lecturas de Eficacia ({lecturas.length})</h3>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Variedad</th>
                  <th>Unidad</th>
                  <th>Momento</th>
                  <th>DDA</th>
                  <th>Valor evaluado</th>
                  <th>Calificación</th>
                  <th>Observación</th>
                </tr>
              </thead>
              <tbody>
                {lecturas.map((l) => (
                  <tr key={l.id}>
                    <td>{l.producto_nombre || "—"}</td>
                    <td>{l.variedad_marcada}</td>
                    <td>{l.identificador_unidad || "—"}</td>
                    <td>{l.momento}</td>
                    <td>{l.dias_despues_aplicacion}</td>
                    <td>{l.valor_evaluado || "—"}</td>
                    <td>{l.calificacion_eficacia}</td>
                    <td>{l.observacion || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {evaluacion.tipo_protocolo === "PRUEBA_FITO" && (
        <div className="section-block">
          <h3>Lecturas de Fitotoxicidad ({lecturas.length})</h3>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Variedad</th>
                  <th>Unidad</th>
                  <th>Momento</th>
                  <th>DDA</th>
                  <th>Hallazgo / síntoma</th>
                  <th>Calificación fito</th>
                  <th>Evidencia</th>
                  <th>Observación</th>
                </tr>
              </thead>
              <tbody>
                {lecturas.map((l) => (
                  <tr key={l.id}>
                    <td>{l.producto_nombre || "—"}</td>
                    <td>{l.variedad_marcada}</td>
                    <td>{l.identificador_unidad || "—"}</td>
                    <td>{l.momento}</td>
                    <td>{l.dias_despues_aplicacion}</td>
                    <td>{l.hallazgo_sintoma || "—"}</td>
                    <td>{l.calificacion_fito}</td>
                    <td>{l.url_evidencia_foto || "—"}</td>
                    <td>{l.observacion || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {evaluacion.tipo_protocolo === "DIAGNOSTICO" && (
        <div className="section-block">
          <h3>Registros de Diagnóstico ({registros.length})</h3>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Ítem revisado</th>
                  <th>Momento</th>
                  <th>Fecha</th>
                  <th>Días seg.</th>
                  <th>Condición</th>
                  <th>Hallazgo detalle</th>
                  <th>Retroalimentación</th>
                  <th>Recomendación</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r) => (
                  <tr key={r.id}>
                    <td>{r.producto_nombre || "—"}</td>
                    <td>{r.item_revisado}</td>
                    <td>{r.momento}</td>
                    <td>{String(r.fecha_registro || "").slice(0, 10)}</td>
                    <td>{r.dias_seguimiento}</td>
                    <td>{r.condicion_observada || "—"}</td>
                    <td>{r.hallazgo_detalle || "—"}</td>
                    <td>{r.retroalimentacion_equipo || "—"}</td>
                    <td>{r.recomendacion_decision || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {evaluacion.tipo_protocolo !== "ASEGURAMIENTO_ASPERSION" && (
        <form onSubmit={guardarSeguimiento} className="section-block no-print">
          <h3>Agregar Lectura de Seguimiento</h3>

          {evaluacion.tipo_protocolo === "PRUEBA_EFICACIA" && (
            <div className="reading-card">
              <label>
                Producto
                <select
                  value={segEficacia.producto_id}
                  onChange={(e) => setSegEficacia({ ...segEficacia, producto_id: e.target.value })}
                >
                  <option value="">Sin producto</option>
                  {catalogos.productos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre_comercial}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Variedad marcada *
                <input
                  type="text"
                  required
                  value={segEficacia.variedad_marcada}
                  onChange={(e) =>
                    setSegEficacia({ ...segEficacia, variedad_marcada: e.target.value })
                  }
                />
              </label>
              <label>
                Momento *
                <input
                  type="text"
                  required
                  value={segEficacia.momento}
                  onChange={(e) => setSegEficacia({ ...segEficacia, momento: e.target.value })}
                />
              </label>
              <label>
                DDA
                <input
                  type="number"
                  value={segEficacia.dias_despues_aplicacion}
                  onChange={(e) =>
                    setSegEficacia({
                      ...segEficacia,
                      dias_despues_aplicacion: e.target.value,
                    })
                  }
                />
              </label>
              <label>
                Valor evaluado
                <input
                  type="text"
                  value={segEficacia.valor_evaluado}
                  onChange={(e) =>
                    setSegEficacia({ ...segEficacia, valor_evaluado: e.target.value })
                  }
                />
              </label>
              <label>
                Calificación eficacia *
                <input
                  type="text"
                  required
                  value={segEficacia.calificacion_eficacia}
                  onChange={(e) =>
                    setSegEficacia({ ...segEficacia, calificacion_eficacia: e.target.value })
                  }
                />
              </label>
              <button type="submit">Guardar Lectura</button>
            </div>
          )}

          {evaluacion.tipo_protocolo === "PRUEBA_FITO" && (
            <div className="reading-card">
              <label>
                Producto
                <select
                  value={segFito.producto_id}
                  onChange={(e) => setSegFito({ ...segFito, producto_id: e.target.value })}
                >
                  <option value="">Sin producto</option>
                  {catalogos.productos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre_comercial}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Variedad marcada *
                <input
                  type="text"
                  required
                  value={segFito.variedad_marcada}
                  onChange={(e) => setSegFito({ ...segFito, variedad_marcada: e.target.value })}
                />
              </label>
              <label>
                Momento *
                <input
                  type="text"
                  required
                  value={segFito.momento}
                  onChange={(e) => setSegFito({ ...segFito, momento: e.target.value })}
                />
              </label>
              <label>
                DDA
                <input
                  type="number"
                  value={segFito.dias_despues_aplicacion}
                  onChange={(e) =>
                    setSegFito({ ...segFito, dias_despues_aplicacion: e.target.value })
                  }
                />
              </label>
              <label>
                Hallazgo / síntoma
                <input
                  type="text"
                  value={segFito.hallazgo_sintoma}
                  onChange={(e) => setSegFito({ ...segFito, hallazgo_sintoma: e.target.value })}
                />
              </label>
              <label>
                Calificación fito *
                <input
                  type="text"
                  required
                  value={segFito.calificacion_fito}
                  onChange={(e) => setSegFito({ ...segFito, calificacion_fito: e.target.value })}
                />
              </label>
              <button type="submit">Guardar Lectura</button>
            </div>
          )}

          {evaluacion.tipo_protocolo === "DIAGNOSTICO" && (
            <div className="reading-card">
              <label>
                Ítem revisado *
                <input
                  type="text"
                  required
                  value={segDiag.item_revisado}
                  onChange={(e) => setSegDiag({ ...segDiag, item_revisado: e.target.value })}
                />
              </label>
              <label>
                Momento *
                <select
                  value={segDiag.momento}
                  onChange={(e) => setSegDiag({ ...segDiag, momento: e.target.value })}
                >
                  <option value="ANTES">ANTES</option>
                  <option value="DESPUES">DESPUES</option>
                </select>
              </label>
              <label>
                Días seguimiento
                <input
                  type="number"
                  value={segDiag.dias_seguimiento}
                  onChange={(e) => setSegDiag({ ...segDiag, dias_seguimiento: e.target.value })}
                />
              </label>
              <label>
                Hallazgo detalle
                <input
                  type="text"
                  value={segDiag.hallazgo_detalle}
                  onChange={(e) => setSegDiag({ ...segDiag, hallazgo_detalle: e.target.value })}
                />
              </label>
              <label>
                Recomendación / decisión
                <input
                  type="text"
                  value={segDiag.recomendacion_decision}
                  onChange={(e) =>
                    setSegDiag({ ...segDiag, recomendacion_decision: e.target.value })
                  }
                />
              </label>
              <button type="submit">Guardar Registro</button>
            </div>
          )}
        </form>
      )}

      <form onSubmit={guardarObservaciones} className="section-block no-print">
        <h3>Observaciones Generales</h3>
        <textarea
          rows="3"
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          style={{ marginBottom: 10 }}
        />
        <button type="submit" disabled={guardandoObs}>
          {guardandoObs ? "Guardando..." : "Guardar Observaciones"}
        </button>
      </form>
    </section>
  );

  if (!modoInformes) return contenidoInforme;

  return (
    <div className="reports-split">
      <aside className="panel no-print">
        <h3>Evaluaciones</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {evaluacionesLista.map((ev) => (
            <button
              key={ev.id}
              type="button"
              className={`report-pick ${ev.id === evaluacion.id ? "selected" : ""}`}
              onClick={() => onSeleccionar(ev.id)}
            >
              <div>
                <strong>#{ev.id}</strong> · {ev.finca_nombre}
                <div style={{ fontSize: "0.76rem", opacity: 0.8 }}>
                  {ev.tipo_protocolo} · {String(ev.fecha_evaluacion).slice(0, 10)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </aside>
      {contenidoInforme}
    </div>
  );
}