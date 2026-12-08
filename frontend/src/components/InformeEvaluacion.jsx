import { useState } from "react";
import { api } from "../services/api";

export default function InformeEvaluacion({ informe, catalogos, onVolver, onRefrescarInforme }) {
  const { evaluacion, detalle, lecturas = [], registros = [] } = informe;
  const [observaciones, setObservaciones] = useState(evaluacion.observaciones_generales || "");
  const [guardandoObs, setGuardandoObs] = useState(false);

  const [nuevaLectura, setNuevaLectura] = useState({
    producto_id: "",
    variedad_marcada: "",
    identificador_unidad: "",
    momento: "DESPUES",
    dias_despues_aplicacion: 7,
    valor_evaluado: "",
    calificacion_eficacia: "ALTA",
    hallazgo_sintoma: "",
    calificacion_fito: "SIN_DANO",
    url_evidencia_foto: "",
    item_revisado: "",
    dias_seguimiento: 7,
    condicion_observada: "",
    hallazgo_detalle: "",
    recomendacion_decision: "",
    observacion: "",
  });

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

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
      const payload = {};
      if (evaluacion.tipo_protocolo === "PRUEBA_EFICACIA") {
        payload.lecturas_eficacia = [nuevaLectura];
      } else if (evaluacion.tipo_protocolo === "PRUEBA_FITO") {
        payload.lecturas_fito = [nuevaLectura];
      } else if (evaluacion.tipo_protocolo === "DIAGNOSTICO") {
        payload.registros_diagnostico = [nuevaLectura];
      }

      await api.agregarLecturas(evaluacion.id, payload);
      setMensaje("Lectura de seguimiento agregada.");
      await onRefrescarInforme(evaluacion.id);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 20 }}>
      <button type="button" onClick={onVolver} style={{ marginBottom: 14 }}>
        ← Volver al listado
      </button>

      <h2 style={{ marginTop: 0 }}>
        Informe Técnico #{evaluacion.id} — {evaluacion.tipo_protocolo}
      </h2>

      {error && (
        <div style={{ background: "#fee2e2", color: "#991b1b", padding: 12, borderRadius: 8, marginBottom: 12 }}>
          {error}
        </div>
      )}
      {mensaje && (
        <div style={{ background: "#dcfce7", color: "#166534", padding: 12, borderRadius: 8, marginBottom: 12 }}>
          {mensaje}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, background: "#f9fafb", padding: 12, borderRadius: 8, marginBottom: 18 }}>
        <div><strong>Finca:</strong> {evaluacion.finca_nombre}</div>
        <div><strong>Fecha:</strong> {String(evaluacion.fecha_evaluacion).slice(0, 10)}</div>
        <div><strong>Cultivo:</strong> {evaluacion.cultivo}</div>
        <div><strong>Blanco:</strong> {evaluacion.blanco_biologico}</div>
        <div><strong>Bloque:</strong> {evaluacion.bloque_invernadero || "—"}</div>
        <div><strong>Técnico:</strong> {evaluacion.representante_tecnico}</div>
      </div>

      {evaluacion.tipo_protocolo === "ASEGURAMIENTO_ASPERSION" && detalle && (
        <div style={{ marginBottom: 20 }}>
          <h3>Detalle de Aseguramiento de Aspersión</h3>
          <p><strong>Producto:</strong> {detalle.producto_nombre || "—"}</p>
          <p><strong>Presiones:</strong> Bomba {detalle.presion_bomba_psi ?? "—"} PSI | Campo {detalle.presion_campo_psi ?? "—"} PSI | Caída {detalle.caida_presion_psi ?? "—"} PSI</p>
          <p><strong>Agua / Caldo:</strong> pH agua {detalle.agua_ph ?? "—"}, Dureza {detalle.agua_dureza_ppm ?? "—"} ppm, pH caldo {detalle.caldo_ph ?? "—"}, CE {detalle.caldo_ce ?? "—"}</p>
          <p><strong>Cobertura:</strong> {detalle.metodo_cobertura} — {detalle.calificacion_cobertura || "—"}</p>
          <p><strong>Diagnóstico técnico:</strong> {detalle.diagnostico_tecnico || "—"}</p>
          <p><strong>Plan de acción:</strong> {detalle.plan_accion || "—"}</p>
        </div>
      )}

      {evaluacion.tipo_protocolo === "PRUEBA_EFICACIA" && (
        <div style={{ marginBottom: 20 }}>
          <h3>Lecturas de Eficacia ({lecturas.length})</h3>
          <pre style={{ background: "#f4f4f5", padding: 12, borderRadius: 8, overflowX: "auto" }}>
            {JSON.stringify(lecturas, null, 2)}
          </pre>
        </div>
      )}

      {evaluacion.tipo_protocolo === "PRUEBA_FITO" && (
        <div style={{ marginBottom: 20 }}>
          <h3>Lecturas de Fitotoxicidad ({lecturas.length})</h3>
          <pre style={{ background: "#f4f4f5", padding: 12, borderRadius: 8, overflowX: "auto" }}>
            {JSON.stringify(lecturas, null, 2)}
          </pre>
        </div>
      )}

      {evaluacion.tipo_protocolo === "DIAGNOSTICO" && (
        <div style={{ marginBottom: 20 }}>
          <h3>Registros de Diagnóstico ({registros.length})</h3>
          <pre style={{ background: "#f4f4f5", padding: 12, borderRadius: 8, overflowX: "auto" }}>
            {JSON.stringify(registros, null, 2)}
          </pre>
        </div>
      )}

      {evaluacion.tipo_protocolo !== "ASEGURAMIENTO_ASPERSION" && (
        <form onSubmit={guardarSeguimiento} style={{ borderTop: "1px solid #e5e7eb", paddingTop: 16, marginBottom: 20 }}>
          <h3>Agregar Lectura / Registro de Seguimiento</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            <select value={nuevaLectura.producto_id} onChange={(e) => setNuevaLectura({ ...nuevaLectura, producto_id: e.target.value })}>
              <option value="">Producto</option>
              {catalogos.productos.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre_comercial}</option>
              ))}
            </select>

            {evaluacion.tipo_protocolo !== "DIAGNOSTICO" ? (
              <>
                <input type="text" placeholder="Variedad marcada *" required value={nuevaLectura.variedad_marcada} onChange={(e) => setNuevaLectura({ ...nuevaLectura, variedad_marcada: e.target.value })} />
                <input type="text" placeholder="Momento *" required value={nuevaLectura.momento} onChange={(e) => setNuevaLectura({ ...nuevaLectura, momento: e.target.value })} />
                <input type="number" placeholder="DDA" value={nuevaLectura.dias_despues_aplicacion} onChange={(e) => setNuevaLectura({ ...nuevaLectura, dias_despues_aplicacion: e.target.value })} />
                {evaluacion.tipo_protocolo === "PRUEBA_EFICACIA" ? (
                  <input type="text" placeholder="Calificación eficacia *" required value={nuevaLectura.calificacion_eficacia} onChange={(e) => setNuevaLectura({ ...nuevaLectura, calificacion_eficacia: e.target.value })} />
                ) : (
                  <input type="text" placeholder="Calificación fito *" required value={nuevaLectura.calificacion_fito} onChange={(e) => setNuevaLectura({ ...nuevaLectura, calificacion_fito: e.target.value })} />
                )}
              </>
            ) : (
              <>
                <input type="text" placeholder="Ítem revisado *" required value={nuevaLectura.item_revisado} onChange={(e) => setNuevaLectura({ ...nuevaLectura, item_revisado: e.target.value })} />
                <select value={nuevaLectura.momento} onChange={(e) => setNuevaLectura({ ...nuevaLectura, momento: e.target.value })}>
                  <option value="ANTES">ANTES</option>
                  <option value="DESPUES">DESPUES</option>
                </select>
                <input type="number" placeholder="Días seguimiento" value={nuevaLectura.dias_seguimiento} onChange={(e) => setNuevaLectura({ ...nuevaLectura, dias_seguimiento: e.target.value })} />
                <input type="text" placeholder="Detalle del hallazgo" value={nuevaLectura.hallazgo_detalle} onChange={(e) => setNuevaLectura({ ...nuevaLectura, hallazgo_detalle: e.target.value })} />
              </>
            )}

            <button type="submit">Guardar Seguimiento</button>
          </div>
        </form>
      )}

      <form onSubmit={guardarObservaciones} style={{ borderTop: "1px solid #e5e7eb", paddingTop: 16 }}>
        <h3>Observaciones Generales (Registro Histórico)</h3>
        <textarea rows="3" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} style={{ width: "100%", marginBottom: 8 }} />
        <button type="submit" disabled={guardandoObs}>
          {guardandoObs ? "Guardando..." : "Guardar Observaciones"}
        </button>
      </form>
    </section>
  );
}