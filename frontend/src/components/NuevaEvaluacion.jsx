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

const LECTURA_FITO_INICIAL = {
  producto_id: "",
  variedad_marcada: "",
  identificador_unidad: "",
  momento: "DESPUES",
  dias_despues_aplicacion: 1,
  hallazgo_sintoma: "",
  calificacion_fito: "SIN_DANO",
  url_evidencia_foto: "",
  observacion: "",
};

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

export default function NuevaEvaluacion({ catalogos, onCreada, onCancelar }) {
  const [cabecera, setCabecera] = useState({
    finca_id: catalogos.fincas?.[0]?.id || "",
    representante_tecnico: "",
    bloque_invernadero: "",
    cultivo: "",
    blanco_biologico: "",
    tipo_protocolo: "ASEGURAMIENTO_ASPERSION",
    fecha_evaluacion: HOY,
    observaciones_generales: "",
  });

  const [aseguramiento, setAseguramiento] = useState({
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

  const [lecturasEficacia, setLecturasEficacia] = useState([{ ...LECTURA_EFICACIA_INICIAL }]);
  const [lecturasFito, setLecturasFito] = useState([{ ...LECTURA_FITO_INICIAL }]);
  const [registrosDiagnostico, setRegistrosDiagnostico] = useState([
    { ...REGISTRO_DIAGNOSTICO_INICIAL },
  ]);

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const pBombaNum = Number(aseguramiento.presion_bomba_psi);
  const pCampoNum = Number(aseguramiento.presion_campo_psi);
  const caidaCalculada =
    aseguramiento.presion_bomba_psi !== "" &&
    aseguramiento.presion_campo_psi !== "" &&
    !Number.isNaN(pBombaNum) &&
    !Number.isNaN(pCampoNum)
      ? (pBombaNum - pCampoNum).toFixed(2)
      : "—";

  function handleCabecera(e) {
    const { name, value } = e.target;
    setCabecera((prev) => ({ ...prev, [name]: value }));
  }

  function handleAseguramiento(e) {
    const { name, value, type, checked } = e.target;
    setAseguramiento((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function actualizarFila(setter, index, campo, valor) {
    setter((prev) =>
      prev.map((fila, idx) => (idx === index ? { ...fila, [campo]: valor } : fila))
    );
  }

  function agregarFila(setter, plantilla) {
    setter((prev) => [...prev, { ...plantilla }]);
  }

  function quitarFila(setter, index) {
    setter((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setGuardando(true);

    try {
      const payload = {
        ...cabecera,
        finca_id: Number(cabecera.finca_id),
      };

      if (cabecera.tipo_protocolo === "ASEGURAMIENTO_ASPERSION") {
        payload.aseguramiento = aseguramiento;
      } else if (cabecera.tipo_protocolo === "PRUEBA_EFICACIA") {
        payload.lecturas_eficacia = lecturasEficacia;
      } else if (cabecera.tipo_protocolo === "PRUEBA_FITO") {
        payload.lecturas_fito = lecturasFito;
      } else if (cabecera.tipo_protocolo === "DIAGNOSTICO") {
        payload.registros_diagnostico = registrosDiagnostico;
      }

      const resultado = await api.crearEvaluacion(payload);
      onCreada(resultado);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Registrar Nueva Evaluación</h2>
        <button type="button" onClick={onCancelar}>
          Cancelar
        </button>
      </div>

      {error && (
        <div style={{ background: "#fee2e2", color: "#991b1b", padding: 12, borderRadius: 8, marginBottom: 16 }}>
          {error}
        </div>
      )}

      <h3>1. Datos Generales</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 20 }}>
        <label>
          Finca *
          <select name="finca_id" value={cabecera.finca_id} onChange={handleCabecera} required style={{ width: "100%" }}>
            <option value="">Selecciona una finca</option>
            {catalogos.fincas.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </select>
        </label>

        <label>
          Protocolo *
          <select name="tipo_protocolo" value={cabecera.tipo_protocolo} onChange={handleCabecera} required style={{ width: "100%" }}>
            <option value="ASEGURAMIENTO_ASPERSION">Aseguramiento de Aspersión</option>
            <option value="PRUEBA_EFICACIA">Prueba de Eficacia</option>
            <option value="PRUEBA_FITO">Prueba de Fitotoxicidad</option>
            <option value="DIAGNOSTICO">Diagnóstico en Campo</option>
          </select>
        </label>

        <label>
          Fecha Evaluación *
          <input type="date" name="fecha_evaluacion" value={cabecera.fecha_evaluacion} onChange={handleCabecera} required style={{ width: "100%" }} />
        </label>

        <label>
          Representante Técnico *
          <input type="text" name="representante_tecnico" value={cabecera.representante_tecnico} onChange={handleCabecera} required style={{ width: "100%" }} />
        </label>

        <label>
          Bloque / Invernadero
          <input type="text" name="bloque_invernadero" value={cabecera.bloque_invernadero} onChange={handleCabecera} style={{ width: "100%" }} />
        </label>

        <label>
          Cultivo *
          <input type="text" name="cultivo" value={cabecera.cultivo} onChange={handleCabecera} required style={{ width: "100%" }} />
        </label>

        <label>
          Blanco Biológico *
          <input type="text" name="blanco_biologico" value={cabecera.blanco_biologico} onChange={handleCabecera} required style={{ width: "100%" }} />
        </label>
      </div>

      {cabecera.tipo_protocolo === "ASEGURAMIENTO_ASPERSION" && (
        <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: 16, marginBottom: 20 }}>
          <h3>2. Detalle Aseguramiento de Aspersión</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            <label>
              Producto
              <select name="producto_id" value={aseguramiento.producto_id} onChange={handleAseguramiento} style={{ width: "100%" }}>
                <option value="">Sin producto</option>
                {catalogos.productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre_comercial}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Dosis Recomendada
              <input type="text" name="dosis_recomendada" value={aseguramiento.dosis_recomendada} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Dosis Pesada
              <input type="text" name="dosis_pesada" value={aseguramiento.dosis_pesada} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Agua pH
              <input type="number" step="0.01" name="agua_ph" value={aseguramiento.agua_ph} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Agua Dureza (ppm)
              <input type="number" step="0.01" name="agua_dureza_ppm" value={aseguramiento.agua_dureza_ppm} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Caldo pH
              <input type="number" step="0.01" name="caldo_ph" value={aseguramiento.caldo_ph} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Caldo CE
              <input type="number" step="0.01" name="caldo_ce" value={aseguramiento.caldo_ce} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Presión Bomba (PSI)
              <input type="number" step="0.01" name="presion_bomba_psi" value={aseguramiento.presion_bomba_psi} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Presión Campo (PSI)
              <input type="number" step="0.01" name="presion_campo_psi" value={aseguramiento.presion_campo_psi} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <div>
              <div style={{ fontSize: 13 }}>Caída Presión Estimada (PSI)</div>
              <div style={{ fontWeight: 700, paddingTop: 6 }}>{caidaCalculada}</div>
            </div>

            <label>
              Implemento
              <input type="text" name="implemento" value={aseguramiento.implemento} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Tipo Boquilla
              <input type="text" name="tipo_boquilla" value={aseguramiento.tipo_boquilla} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Método Cobertura
              <input type="text" name="metodo_cobertura" value={aseguramiento.metodo_cobertura} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label>
              Calificación Cobertura
              <input type="text" name="calificacion_cobertura" value={aseguramiento.calificacion_cobertura} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 18 }}>
              <input type="checkbox" name="orden_mezcla_ok" checked={Boolean(aseguramiento.orden_mezcla_ok)} onChange={handleAseguramiento} />
              Orden de mezcla OK
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
            <label>
              Diagnóstico Técnico
              <textarea name="diagnostico_tecnico" rows="2" value={aseguramiento.diagnostico_tecnico} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>
            <label>
              Plan de Acción
              <textarea name="plan_accion" rows="2" value={aseguramiento.plan_accion} onChange={handleAseguramiento} style={{ width: "100%" }} />
            </label>
          </div>
        </div>
      )}

      {cabecera.tipo_protocolo === "PRUEBA_EFICACIA" && (
        <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: 16, marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>2. Lecturas de Eficacia</h3>
            <button type="button" onClick={() => agregarFila(setLecturasEficacia, LECTURA_EFICACIA_INICIAL)}>
              + Agregar lectura
            </button>
          </div>

          {lecturasEficacia.map((item, idx) => (
            <div key={idx} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, padding: 10, border: "1px solid #e5e7eb", borderRadius: 6, marginBottom: 8 }}>
              <select value={item.producto_id} onChange={(e) => actualizarFila(setLecturasEficacia, idx, "producto_id", e.target.value)}>
                <option value="">Producto</option>
                {catalogos.productos.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre_comercial}</option>
                ))}
              </select>
              <input type="text" placeholder="Variedad marcada *" value={item.variedad_marcada} required onChange={(e) => actualizarFila(setLecturasEficacia, idx, "variedad_marcada", e.target.value)} />
              <input type="text" placeholder="Unidad / planta" value={item.identificador_unidad} onChange={(e) => actualizarFila(setLecturasEficacia, idx, "identificador_unidad", e.target.value)} />
              <input type="text" placeholder="Momento (ANTES/DESPUES) *" value={item.momento} required onChange={(e) => actualizarFila(setLecturasEficacia, idx, "momento", e.target.value)} />
              <input type="number" placeholder="DDA" value={item.dias_despues_aplicacion} onChange={(e) => actualizarFila(setLecturasEficacia, idx, "dias_despues_aplicacion", e.target.value)} />
              <input type="text" placeholder="Valor evaluado" value={item.valor_evaluado} onChange={(e) => actualizarFila(setLecturasEficacia, idx, "valor_evaluado", e.target.value)} />
              <input type="text" placeholder="Calificación *" value={item.calificacion_eficacia} required onChange={(e) => actualizarFila(setLecturasEficacia, idx, "calificacion_eficacia", e.target.value)} />
              <input type="text" placeholder="Observación" value={item.observacion} onChange={(e) => actualizarFila(setLecturasEficacia, idx, "observacion", e.target.value)} />
              <button type="button" onClick={() => quitarFila(setLecturasEficacia, idx)}>Quitar</button>
            </div>
          ))}
        </div>
      )}

      {cabecera.tipo_protocolo === "PRUEBA_FITO" && (
        <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: 16, marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>2. Lecturas de Fitotoxicidad</h3>
            <button type="button" onClick={() => agregarFila(setLecturasFito, LECTURA_FITO_INICIAL)}>
              + Agregar lectura
            </button>
          </div>

          {lecturasFito.map((item, idx) => (
            <div key={idx} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, padding: 10, border: "1px solid #e5e7eb", borderRadius: 6, marginBottom: 8 }}>
              <select value={item.producto_id} onChange={(e) => actualizarFila(setLecturasFito, idx, "producto_id", e.target.value)}>
                <option value="">Producto</option>
                {catalogos.productos.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre_comercial}</option>
                ))}
              </select>
              <input type="text" placeholder="Variedad marcada *" value={item.variedad_marcada} required onChange={(e) => actualizarFila(setLecturasFito, idx, "variedad_marcada", e.target.value)} />
              <input type="text" placeholder="Unidad / planta" value={item.identificador_unidad} onChange={(e) => actualizarFila(setLecturasFito, idx, "identificador_unidad", e.target.value)} />
              <input type="text" placeholder="Momento *" value={item.momento} required onChange={(e) => actualizarFila(setLecturasFito, idx, "momento", e.target.value)} />
              <input type="number" placeholder="DDA" value={item.dias_despues_aplicacion} onChange={(e) => actualizarFila(setLecturasFito, idx, "dias_despues_aplicacion", e.target.value)} />
              <input type="text" placeholder="Síntoma / hallazgo" value={item.hallazgo_sintoma} onChange={(e) => actualizarFila(setLecturasFito, idx, "hallazgo_sintoma", e.target.value)} />
              <input type="text" placeholder="Calificación fito *" value={item.calificacion_fito} required onChange={(e) => actualizarFila(setLecturasFito, idx, "calificacion_fito", e.target.value)} />
              <input type="text" placeholder="URL foto evidencia" value={item.url_evidencia_foto} onChange={(e) => actualizarFila(setLecturasFito, idx, "url_evidencia_foto", e.target.value)} />
              <button type="button" onClick={() => quitarFila(setLecturasFito, idx)}>Quitar</button>
            </div>
          ))}
        </div>
      )}

      {cabecera.tipo_protocolo === "DIAGNOSTICO" && (
        <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: 16, marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>2. Registros de Diagnóstico en Campo</h3>
            <button type="button" onClick={() => agregarFila(setRegistrosDiagnostico, REGISTRO_DIAGNOSTICO_INICIAL)}>
              + Agregar registro
            </button>
          </div>

          {registrosDiagnostico.map((item, idx) => (
            <div key={idx} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8, padding: 10, border: "1px solid #e5e7eb", borderRadius: 6, marginBottom: 8 }}>
              <select value={item.producto_id} onChange={(e) => actualizarFila(setRegistrosDiagnostico, idx, "producto_id", e.target.value)}>
                <option value="">Producto</option>
                {catalogos.productos.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre_comercial}</option>
                ))}
              </select>
              <input type="text" placeholder="Ítem revisado *" value={item.item_revisado} required onChange={(e) => actualizarFila(setRegistrosDiagnostico, idx, "item_revisado", e.target.value)} />
              <select value={item.momento} onChange={(e) => actualizarFila(setRegistrosDiagnostico, idx, "momento", e.target.value)}>
                <option value="ANTES">ANTES</option>
                <option value="DESPUES">DESPUES</option>
              </select>
              <input type="number" placeholder="Días seguimiento" value={item.dias_seguimiento} onChange={(e) => actualizarFila(setRegistrosDiagnostico, idx, "dias_seguimiento", e.target.value)} />
              <input type="text" placeholder="Condición observada" value={item.condicion_observada} onChange={(e) => actualizarFila(setRegistrosDiagnostico, idx, "condicion_observada", e.target.value)} />
              <input type="text" placeholder="Detalle del hallazgo" value={item.hallazgo_detalle} onChange={(e) => actualizarFila(setRegistrosDiagnostico, idx, "hallazgo_detalle", e.target.value)} />
              <input type="text" placeholder="URL foto evidencia" value={item.url_foto_evidencia} onChange={(e) => actualizarFila(setRegistrosDiagnostico, idx, "url_foto_evidencia", e.target.value)} />
              <input type="text" placeholder="Recomendación / decisión" value={item.recomendacion_decision} onChange={(e) => actualizarFila(setRegistrosDiagnostico, idx, "recomendacion_decision", e.target.value)} />
              <button type="button" onClick={() => quitarFila(setRegistrosDiagnostico, idx)}>Quitar</button>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <label>
          Observaciones Generales
          <textarea name="observaciones_generales" rows="2" value={cabecera.observaciones_generales} onChange={handleCabecera} style={{ width: "100%" }} />
        </label>
      </div>

      <button type="submit" disabled={guardando}>
        {guardando ? "Guardando..." : "Guardar Evaluación"}
      </button>
    </form>
  );
}