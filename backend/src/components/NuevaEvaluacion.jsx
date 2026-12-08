import { useState } from "react";
import { api } from "../services/api";

const HOY = new Date().toISOString().slice(0, 10);

const INFO_PROTOCOLO = {
  ASEGURAMIENTO_ASPERSION: {
    titulo: "Protocolo: Aseguramiento de Aspersión (aseguramiento_aspersion)",
    detalle:
      "Evalúa producto, dosis recomendada vs pesada, orden de mezcla, parámetros de agua y caldo, presiones y caída de presión, implemento, boquilla, técnica, método/patrón/calificación de cobertura, evidencia, diagnóstico y plan de acción.",
  },
  PRUEBA_EFICACIA: {
    titulo: "Protocolo: Prueba de Eficacia (prueba_eficacia_lecturas)",
    detalle:
      "Registra lecturas por variedad marcada, identificador de unidad, momento, días después de aplicación (DDA), valor evaluado, calificación de eficacia y observación.",
  },
  PRUEBA_FITO: {
    titulo: "Protocolo: Prueba de Fitotoxicidad (prueba_fitotoxicidad_lecturas)",
    detalle:
      "Registra lecturas por variedad marcada, identificador de unidad, momento, días después de aplicación (DDA), hallazgo/síntoma, calificación de fitotoxicidad, URL de evidencia fotográfica y observación.",
  },
  DIAGNOSTICO: {
    titulo: "Protocolo: Diagnóstico en Campo (diagnostico_campo)",
    detalle:
      "Registra hallazgos por ítem revisado, momento (ANTES / DESPUES), fecha de registro, días de seguimiento, condición observada, detalle del hallazgo, URL de foto, retroalimentación al equipo y recomendación/decisión.",
  },
};

const FILA_EFICACIA = {
  producto_id: "",
  variedad_marcada: "",
  identificador_unidad: "",
  momento: "ANTES",
  dias_despues_aplicacion: 0,
  valor_evaluado: "",
  calificacion_eficacia: "",
  observacion: "",
};

const FILA_FITO = {
  producto_id: "",
  variedad_marcada: "",
  identificador_unidad: "",
  momento: "DESPUES",
  dias_despues_aplicacion: 1,
  hallazgo_sintoma: "",
  calificacion_fito: "",
  url_evidencia_foto: "",
  observacion: "",
};

const FILA_DIAGNOSTICO = {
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
    metodo_cobertura: "NINGUNO",
    patron_referencia: "",
    calificacion_cobertura: "",
    url_evidencia_cobertura: "",
    diagnostico_tecnico: "",
    plan_accion: "",
  });

  const [lecturasEficacia, setLecturasEficacia] = useState([{ ...FILA_EFICACIA }]);
  const [lecturasFito, setLecturasFito] = useState([{ ...FILA_FITO }]);
  const [registrosDiagnostico, setRegistrosDiagnostico] = useState([{ ...FILA_DIAGNOSTICO }]);

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const pBomba = Number(aseguramiento.presion_bomba_psi);
  const pCampo = Number(aseguramiento.presion_campo_psi);
  const caidaCalculada =
    aseguramiento.presion_bomba_psi !== "" &&
    aseguramiento.presion_campo_psi !== "" &&
    !Number.isNaN(pBomba) &&
    !Number.isNaN(pCampo)
      ? `${(pBomba - pCampo).toFixed(2)} PSI`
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

  function actualizarFila(setter, idx, campo, valor) {
    setter((prev) => prev.map((f, i) => (i === idx ? { ...f, [campo]: valor } : f)));
  }

  function agregarFila(setter, plantilla) {
    setter((prev) => [...prev, { ...plantilla }]);
  }

  function quitarFila(setter, idx) {
    setter((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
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

      const res = await api.crearEvaluacion(payload);
      onCreada(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  const infoActual = INFO_PROTOCOLO[cabecera.tipo_protocolo];

  return (
    <form onSubmit={handleSubmit} className="panel">
      <div className="panel-head">
        <h2 style={{ margin: 0 }}>Nueva Evaluación</h2>
        <button type="button" className="btn-outline" onClick={onCancelar}>
          Cancelar
        </button>
      </div>

      {error && <div className="banner-msg error">{error}</div>}

      <h3>1. Cabecera de Evaluación (evaluaciones)</h3>
      <div className="grid-cols">
        <label>
          Protocolo *
          <select
            name="tipo_protocolo"
            value={cabecera.tipo_protocolo}
            onChange={handleCabecera}
            required
          >
            <option value="ASEGURAMIENTO_ASPERSION">Aseguramiento de Aspersión</option>
            <option value="PRUEBA_EFICACIA">Prueba de Eficacia</option>
            <option value="PRUEBA_FITO">Prueba de Fitotoxicidad</option>
            <option value="DIAGNOSTICO">Diagnóstico en Campo</option>
          </select>
        </label>

        <label>
          Finca *
          <select name="finca_id" value={cabecera.finca_id} onChange={handleCabecera} required>
            <option value="">Selecciona una finca</option>
            {catalogos.fincas.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </select>
        </label>

        <label>
          Fecha Evaluación *
          <input
            type="date"
            name="fecha_evaluacion"
            value={cabecera.fecha_evaluacion}
            onChange={handleCabecera}
            required
          />
        </label>

        <label>
          Representante Técnico *
          <input
            type="text"
            name="representante_tecnico"
            value={cabecera.representante_tecnico}
            onChange={handleCabecera}
            required
          />
        </label>

        <label>
          Bloque / Invernadero
          <input
            type="text"
            name="bloque_invernadero"
            value={cabecera.bloque_invernadero}
            onChange={handleCabecera}
          />
        </label>

        <label>
          Cultivo *
          <input
            type="text"
            name="cultivo"
            value={cabecera.cultivo}
            onChange={handleCabecera}
            required
          />
        </label>

        <label>
          Blanco Biológico *
          <input
            type="text"
            name="blanco_biologico"
            value={cabecera.blanco_biologico}
            onChange={handleCabecera}
            required
          />
        </label>
      </div>

      {infoActual && (
        <div className="protocol-box" style={{ marginTop: 14 }}>
          <strong>{infoActual.titulo}</strong>
          <span>{infoActual.detalle}</span>
        </div>
      )}

      {cabecera.tipo_protocolo === "ASEGURAMIENTO_ASPERSION" && (
        <div className="section-block">
          <h3>2. Procedimiento de Aseguramiento de Aspersión</h3>
          <div className="grid-cols">
            <label>
              Producto
              <select
                name="producto_id"
                value={aseguramiento.producto_id}
                onChange={handleAseguramiento}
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
              Dosis Recomendada
              <input
                type="text"
                name="dosis_recomendada"
                value={aseguramiento.dosis_recomendada}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Dosis Pesada
              <input
                type="text"
                name="dosis_pesada"
                value={aseguramiento.dosis_pesada}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Agua pH
              <input
                type="number"
                step="0.01"
                name="agua_ph"
                value={aseguramiento.agua_ph}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Agua Dureza (ppm)
              <input
                type="number"
                step="0.01"
                name="agua_dureza_ppm"
                value={aseguramiento.agua_dureza_ppm}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Caldo pH
              <input
                type="number"
                step="0.01"
                name="caldo_ph"
                value={aseguramiento.caldo_ph}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Caldo CE
              <input
                type="number"
                step="0.01"
                name="caldo_ce"
                value={aseguramiento.caldo_ce}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Presión Bomba (PSI)
              <input
                type="number"
                step="0.01"
                name="presion_bomba_psi"
                value={aseguramiento.presion_bomba_psi}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Presión Campo (PSI)
              <input
                type="number"
                step="0.01"
                name="presion_campo_psi"
                value={aseguramiento.presion_campo_psi}
                onChange={handleAseguramiento}
              />
            </label>

            <div>
              <span className="kpi-title">Caída de Presión (PSI)</span>
              <div className="calc-pill" style={{ marginTop: 5 }}>
                {caidaCalculada}
              </div>
            </div>

            <label>
              Implemento
              <input
                type="text"
                name="implemento"
                value={aseguramiento.implemento}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Tipo Boquilla
              <input
                type="text"
                name="tipo_boquilla"
                value={aseguramiento.tipo_boquilla}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Técnica Aplicación
              <input
                type="text"
                name="tecnica_aplicacion"
                value={aseguramiento.tecnica_aplicacion}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Método Cobertura
              <input
                type="text"
                name="metodo_cobertura"
                value={aseguramiento.metodo_cobertura}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Patrón Referencia
              <input
                type="text"
                name="patron_referencia"
                value={aseguramiento.patron_referencia}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              Calificación Cobertura
              <input
                type="text"
                name="calificacion_cobertura"
                value={aseguramiento.calificacion_cobertura}
                onChange={handleAseguramiento}
              />
            </label>

            <label>
              URL Evidencia Cobertura
              <input
                type="text"
                name="url_evidencia_cobertura"
                value={aseguramiento.url_evidencia_cobertura}
                onChange={handleAseguramiento}
              />
            </label>

            <label className="check-row">
              <input
                type="checkbox"
                name="orden_mezcla_ok"
                checked={Boolean(aseguramiento.orden_mezcla_ok)}
                onChange={handleAseguramiento}
              />
              Orden de mezcla OK
            </label>
          </div>

          <div className="grid-two" style={{ marginTop: 12 }}>
            <label>
              Diagnóstico Técnico
              <textarea
                name="diagnostico_tecnico"
                rows="2"
                value={aseguramiento.diagnostico_tecnico}
                onChange={handleAseguramiento}
              />
            </label>
            <label>
              Plan de Acción
              <textarea
                name="plan_accion"
                rows="2"
                value={aseguramiento.plan_accion}
                onChange={handleAseguramiento}
              />
            </label>
          </div>
        </div>
      )}

      {cabecera.tipo_protocolo === "PRUEBA_EFICACIA" && (
        <div className="section-block">
          <div className="panel-head">
            <h3 style={{ margin: 0 }}>2. Lecturas de Eficacia</h3>
            <button
              type="button"
              onClick={() => agregarFila(setLecturasEficacia, FILA_EFICACIA)}
            >
              + Agregar lectura
            </button>
          </div>

          {lecturasEficacia.map((item, idx) => (
            <div key={idx} className="reading-card">
              <label>
                Producto
                <select
                  value={item.producto_id}
                  onChange={(e) =>
                    actualizarFila(setLecturasEficacia, idx, "producto_id", e.target.value)
                  }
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
                  value={item.variedad_marcada}
                  required
                  onChange={(e) =>
                    actualizarFila(setLecturasEficacia, idx, "variedad_marcada", e.target.value)
                  }
                />
              </label>

              <label>
                Identificador unidad
                <input
                  type="text"
                  value={item.identificador_unidad}
                  onChange={(e) =>
                    actualizarFila(
                      setLecturasEficacia,
                      idx,
                      "identificador_unidad",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Momento *
                <input
                  type="text"
                  value={item.momento}
                  required
                  onChange={(e) =>
                    actualizarFila(setLecturasEficacia, idx, "momento", e.target.value)
                  }
                />
              </label>

              <label>
                Días después aplicación
                <input
                  type="number"
                  value={item.dias_despues_aplicacion}
                  onChange={(e) =>
                    actualizarFila(
                      setLecturasEficacia,
                      idx,
                      "dias_despues_aplicacion",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Valor evaluado
                <input
                  type="text"
                  value={item.valor_evaluado}
                  onChange={(e) =>
                    actualizarFila(setLecturasEficacia, idx, "valor_evaluado", e.target.value)
                  }
                />
              </label>

              <label>
                Calificación eficacia *
                <input
                  type="text"
                  value={item.calificacion_eficacia}
                  required
                  onChange={(e) =>
                    actualizarFila(
                      setLecturasEficacia,
                      idx,
                      "calificacion_eficacia",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Observación
                <input
                  type="text"
                  value={item.observacion}
                  onChange={(e) =>
                    actualizarFila(setLecturasEficacia, idx, "observacion", e.target.value)
                  }
                />
              </label>

              <button
                type="button"
                className="btn-outline"
                onClick={() => quitarFila(setLecturasEficacia, idx)}
              >
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      {cabecera.tipo_protocolo === "PRUEBA_FITO" && (
        <div className="section-block">
          <div className="panel-head">
            <h3 style={{ margin: 0 }}>2. Lecturas de Fitotoxicidad</h3>
            <button type="button" onClick={() => agregarFila(setLecturasFito, FILA_FITO)}>
              + Agregar lectura
            </button>
          </div>

          {lecturasFito.map((item, idx) => (
            <div key={idx} className="reading-card">
              <label>
                Producto
                <select
                  value={item.producto_id}
                  onChange={(e) =>
                    actualizarFila(setLecturasFito, idx, "producto_id", e.target.value)
                  }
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
                  value={item.variedad_marcada}
                  required
                  onChange={(e) =>
                    actualizarFila(setLecturasFito, idx, "variedad_marcada", e.target.value)
                  }
                />
              </label>

              <label>
                Identificador unidad
                <input
                  type="text"
                  value={item.identificador_unidad}
                  onChange={(e) =>
                    actualizarFila(setLecturasFito, idx, "identificador_unidad", e.target.value)
                  }
                />
              </label>

              <label>
                Momento *
                <input
                  type="text"
                  value={item.momento}
                  required
                  onChange={(e) =>
                    actualizarFila(setLecturasFito, idx, "momento", e.target.value)
                  }
                />
              </label>

              <label>
                Días después aplicación
                <input
                  type="number"
                  value={item.dias_despues_aplicacion}
                  onChange={(e) =>
                    actualizarFila(
                      setLecturasFito,
                      idx,
                      "dias_despues_aplicacion",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Hallazgo / síntoma
                <input
                  type="text"
                  value={item.hallazgo_sintoma}
                  onChange={(e) =>
                    actualizarFila(setLecturasFito, idx, "hallazgo_sintoma", e.target.value)
                  }
                />
              </label>

              <label>
                Calificación fito *
                <input
                  type="text"
                  value={item.calificacion_fito}
                  required
                  onChange={(e) =>
                    actualizarFila(setLecturasFito, idx, "calificacion_fito", e.target.value)
                  }
                />
              </label>

              <label>
                URL evidencia foto
                <input
                  type="text"
                  value={item.url_evidencia_foto}
                  onChange={(e) =>
                    actualizarFila(setLecturasFito, idx, "url_evidencia_foto", e.target.value)
                  }
                />
              </label>

              <label>
                Observación
                <input
                  type="text"
                  value={item.observacion}
                  onChange={(e) =>
                    actualizarFila(setLecturasFito, idx, "observacion", e.target.value)
                  }
                />
              </label>

              <button
                type="button"
                className="btn-outline"
                onClick={() => quitarFila(setLecturasFito, idx)}
              >
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      {cabecera.tipo_protocolo === "DIAGNOSTICO" && (
        <div className="section-block">
          <div className="panel-head">
            <h3 style={{ margin: 0 }}>2. Registros de Diagnóstico en Campo</h3>
            <button
              type="button"
              onClick={() => agregarFila(setRegistrosDiagnostico, FILA_DIAGNOSTICO)}
            >
              + Agregar registro
            </button>
          </div>

          {registrosDiagnostico.map((item, idx) => (
            <div key={idx} className="reading-card">
              <label>
                Producto
                <select
                  value={item.producto_id}
                  onChange={(e) =>
                    actualizarFila(setRegistrosDiagnostico, idx, "producto_id", e.target.value)
                  }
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
                Ítem revisado *
                <input
                  type="text"
                  value={item.item_revisado}
                  required
                  onChange={(e) =>
                    actualizarFila(setRegistrosDiagnostico, idx, "item_revisado", e.target.value)
                  }
                />
              </label>

              <label>
                Momento *
                <select
                  value={item.momento}
                  onChange={(e) =>
                    actualizarFila(setRegistrosDiagnostico, idx, "momento", e.target.value)
                  }
                >
                  <option value="ANTES">ANTES</option>
                  <option value="DESPUES">DESPUES</option>
                </select>
              </label>

              <label>
                Fecha registro
                <input
                  type="date"
                  value={item.fecha_registro}
                  onChange={(e) =>
                    actualizarFila(setRegistrosDiagnostico, idx, "fecha_registro", e.target.value)
                  }
                />
              </label>

              <label>
                Días seguimiento
                <input
                  type="number"
                  value={item.dias_seguimiento}
                  onChange={(e) =>
                    actualizarFila(
                      setRegistrosDiagnostico,
                      idx,
                      "dias_seguimiento",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Condición observada
                <input
                  type="text"
                  value={item.condicion_observada}
                  onChange={(e) =>
                    actualizarFila(
                      setRegistrosDiagnostico,
                      idx,
                      "condicion_observada",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Hallazgo detalle
                <input
                  type="text"
                  value={item.hallazgo_detalle}
                  onChange={(e) =>
                    actualizarFila(
                      setRegistrosDiagnostico,
                      idx,
                      "hallazgo_detalle",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                URL foto evidencia
                <input
                  type="text"
                  value={item.url_foto_evidencia}
                  onChange={(e) =>
                    actualizarFila(
                      setRegistrosDiagnostico,
                      idx,
                      "url_foto_evidencia",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Retroalimentación equipo
                <input
                  type="text"
                  value={item.retroalimentacion_equipo}
                  onChange={(e) =>
                    actualizarFila(
                      setRegistrosDiagnostico,
                      idx,
                      "retroalimentacion_equipo",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Recomendación / decisión
                <input
                  type="text"
                  value={item.recomendacion_decision}
                  onChange={(e) =>
                    actualizarFila(
                      setRegistrosDiagnostico,
                      idx,
                      "recomendacion_decision",
                      e.target.value
                    )
                  }
                />
              </label>

              <button
                type="button"
                className="btn-outline"
                onClick={() => quitarFila(setRegistrosDiagnostico, idx)}
              >
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="section-block">
        <label>
          Observaciones Generales
          <textarea
            name="observaciones_generales"
            rows="2"
            value={cabecera.observaciones_generales}
            onChange={handleCabecera}
          />
        </label>

        <div style={{ marginTop: 14 }}>
          <button type="submit" disabled={guardando}>
            {guardando ? "Guardando..." : "Guardar Evaluación"}
          </button>
        </div>
      </div>
    </form>
  );
}