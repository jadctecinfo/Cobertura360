const pool = require("../config/db");

const PROTOCOLOS_VALIDOS = new Set([
  "ASEGURAMIENTO_ASPERSION",
  "PRUEBA_EFICACIA",
  "PRUEBA_FITO",
  "DIAGNOSTICO",
]);

function toNumberOrNull(val) {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
}

function crearError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function validarIdEntero(idParam, etiqueta = "ID") {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    throw crearError(400, `${etiqueta} no válido`);
  }
  return id;
}

async function obtenerCatalogos() {
  const [fincas] = await pool.query("SELECT * FROM fincas ORDER BY nombre ASC");
  const [productos] = await pool.query(
    "SELECT * FROM productos_catalogo ORDER BY nombre_comercial ASC"
  );
  return { fincas, productos };
}

async function crearFinca(payload) {
  const { nombre, ubicacion, contacto_tecnico } = payload || {};

  if (!nombre || !String(nombre).trim()) {
    throw crearError(400, "El nombre de la finca es obligatorio.");
  }

  const nombreLimpio = String(nombre).trim();
  const ubicacionLimpia = ubicacion ? String(ubicacion).trim() : null;
  const contactoLimpio = contacto_tecnico ? String(contacto_tecnico).trim() : null;

  const [result] = await pool.query(
    `INSERT INTO fincas (nombre, ubicacion, contacto_tecnico)
     VALUES (?, ?, ?)`,
    [nombreLimpio, ubicacionLimpia, contactoLimpio]
  );

  return {
    id: result.insertId,
    nombre: nombreLimpio,
    ubicacion: ubicacionLimpia,
    contacto_tecnico: contactoLimpio,
    mensaje: "Finca registrada correctamente",
  };
}

async function actualizarFinca(idParam, payload) {
  const id = validarIdEntero(idParam, "ID de finca");
  const { nombre, ubicacion, contacto_tecnico } = payload || {};

  if (!nombre || !String(nombre).trim()) {
    throw crearError(400, "El nombre de la finca es obligatorio.");
  }

  const nombreLimpio = String(nombre).trim();
  const ubicacionLimpia = ubicacion ? String(ubicacion).trim() : null;
  const contactoLimpio = contacto_tecnico ? String(contacto_tecnico).trim() : null;

  const [result] = await pool.query(
    `UPDATE fincas
     SET nombre = ?, ubicacion = ?, contacto_tecnico = ?
     WHERE id = ?`,
    [nombreLimpio, ubicacionLimpia, contactoLimpio, id]
  );

  if (result.affectedRows === 0) {
    throw crearError(404, "Finca no encontrada");
  }

  return {
    id,
    nombre: nombreLimpio,
    ubicacion: ubicacionLimpia,
    contacto_tecnico: contactoLimpio,
    mensaje: "Finca actualizada correctamente",
  };
}

async function listarEvaluaciones({
  tipo_protocolo,
  finca_id,
  cultivo,
  desde,
  hasta,
  q,
} = {}) {
  const condiciones = [];
  const params = [];

  if (tipo_protocolo) {
    condiciones.push("e.tipo_protocolo = ?");
    params.push(tipo_protocolo);
  }
  if (finca_id) {
    condiciones.push("e.finca_id = ?");
    params.push(Number(finca_id));
  }
  if (cultivo) {
    condiciones.push("e.cultivo LIKE ?");
    params.push(`%${String(cultivo).trim()}%`);
  }
  if (desde) {
    condiciones.push("e.fecha_evaluacion >= ?");
    params.push(desde);
  }
  if (hasta) {
    condiciones.push("e.fecha_evaluacion <= ?");
    params.push(hasta);
  }
  if (q && String(q).trim()) {
    const termino = `%${String(q).trim()}%`;
    condiciones.push(
      "(e.cultivo LIKE ? OR e.blanco_biologico LIKE ? OR e.bloque_invernadero LIKE ? OR e.representante_tecnico LIKE ? OR f.nombre LIKE ?)"
    );
    params.push(termino, termino, termino, termino, termino);
  }

  const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : "";

  const [rows] = await pool.query(
    `SELECT e.*, f.nombre AS finca_nombre
     FROM evaluaciones e
     JOIN fincas f ON e.finca_id = f.id
     ${whereClause}
     ORDER BY e.fecha_evaluacion DESC, e.id DESC`,
    params
  );

  return rows;
}

async function obtenerEvaluacionPorId(idParam) {
  const id = validarIdEntero(idParam, "ID de evaluación");

  const [[evaluacion]] = await pool.query(
    `SELECT e.*, f.nombre AS finca_nombre, f.ubicacion, f.contacto_tecnico
     FROM evaluaciones e
     JOIN fincas f ON e.finca_id = f.id
     WHERE e.id = ?`,
    [id]
  );

  if (!evaluacion) {
    throw crearError(404, "Evaluación no encontrada");
  }

  return evaluacion;
}

async function crearEvaluacion(payload) {
  const {
    finca_id,
    representante_tecnico,
    bloque_invernadero,
    cultivo,
    blanco_biologico,
    tipo_protocolo,
    fecha_evaluacion,
    observaciones_generales,
    aseguramiento,
    lecturas_eficacia = [],
    lecturas_fito = [],
    registros_diagnostico = [],
  } = payload || {};

  if (
    !finca_id ||
    !representante_tecnico ||
    !cultivo ||
    !blanco_biologico ||
    !tipo_protocolo ||
    !fecha_evaluacion
  ) {
    throw crearError(400, "Faltan campos obligatorios en la evaluación.");
  }

  if (!PROTOCOLOS_VALIDOS.has(tipo_protocolo)) {
    throw crearError(400, `Tipo de protocolo no válido: ${tipo_protocolo}`);
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [evalResult] = await conn.query(
      `INSERT INTO evaluaciones
       (finca_id, representante_tecnico, bloque_invernadero, cultivo, blanco_biologico, tipo_protocolo, estado, fecha_evaluacion, observaciones_generales)
       VALUES (?, ?, ?, ?, ?, ?, 'COMPLETADA', ?, ?)`,
      [
        Number(finca_id),
        String(representante_tecnico).trim(),
        bloque_invernadero || null,
        String(cultivo).trim(),
        String(blanco_biologico).trim(),
        tipo_protocolo,
        fecha_evaluacion,
        observaciones_generales || null,
      ]
    );

    const evaluacionId = evalResult.insertId;

    if (tipo_protocolo === "ASEGURAMIENTO_ASPERSION" && aseguramiento) {
      const pBomba = toNumberOrNull(aseguramiento.presion_bomba_psi);
      const pCampo = toNumberOrNull(aseguramiento.presion_campo_psi);
      const caidaPresion =
        pBomba !== null && pCampo !== null
          ? Number((pBomba - pCampo).toFixed(2))
          : null;

      await conn.query(
        `INSERT INTO aseguramiento_aspersion
         (evaluacion_id, producto_id, dosis_recomendada, dosis_pesada, orden_mezcla_ok,
          agua_ph, agua_dureza_ppm, caldo_ph, caldo_ce, presion_bomba_psi, presion_campo_psi,
          caida_presion_psi, implemento, tipo_boquilla, tecnica_aplicacion, metodo_cobertura,
          patron_referencia, calificacion_cobertura, url_evidencia_cobertura, diagnostico_tecnico, plan_accion)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          evaluacionId,
          aseguramiento.producto_id ? Number(aseguramiento.producto_id) : null,
          aseguramiento.dosis_recomendada || null,
          aseguramiento.dosis_pesada || null,
          aseguramiento.orden_mezcla_ok ?? true,
          toNumberOrNull(aseguramiento.agua_ph),
          toNumberOrNull(aseguramiento.agua_dureza_ppm),
          toNumberOrNull(aseguramiento.caldo_ph),
          toNumberOrNull(aseguramiento.caldo_ce),
          pBomba,
          pCampo,
          caidaPresion,
          aseguramiento.implemento || null,
          aseguramiento.tipo_boquilla || null,
          aseguramiento.tecnica_aplicacion || null,
          aseguramiento.metodo_cobertura || "NINGUNO",
          aseguramiento.patron_referencia || null,
          aseguramiento.calificacion_cobertura || null,
          aseguramiento.url_evidencia_cobertura || null,
          aseguramiento.diagnostico_tecnico || null,
          aseguramiento.plan_accion || null,
        ]
      );
    }

    if (tipo_protocolo === "PRUEBA_EFICACIA" && Array.isArray(lecturas_eficacia)) {
      for (const item of lecturas_eficacia) {
        await conn.query(
          `INSERT INTO prueba_eficacia_lecturas
           (evaluacion_id, producto_id, variedad_marcada, identificador_unidad, momento,
            dias_despues_aplicacion, valor_evaluado, calificacion_eficacia, observacion)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            item.producto_id ? Number(item.producto_id) : null,
            item.variedad_marcada,
            item.identificador_unidad || null,
            item.momento,
            toNumberOrNull(item.dias_despues_aplicacion) ?? 0,
            item.valor_evaluado || null,
            item.calificacion_eficacia,
            item.observacion || null,
          ]
        );
      }
    }

    if (tipo_protocolo === "PRUEBA_FITO" && Array.isArray(lecturas_fito)) {
      for (const item of lecturas_fito) {
        await conn.query(
          `INSERT INTO prueba_fitotoxicidad_lecturas
           (evaluacion_id, producto_id, variedad_marcada, identificador_unidad, momento,
            dias_despues_aplicacion, hallazgo_sintoma, calificacion_fito, url_evidencia_foto, observacion)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            item.producto_id ? Number(item.producto_id) : null,
            item.variedad_marcada,
            item.identificador_unidad || null,
            item.momento,
            toNumberOrNull(item.dias_despues_aplicacion) ?? 0,
            item.hallazgo_sintoma || null,
            item.calificacion_fito,
            item.url_evidencia_foto || null,
            item.observacion || null,
          ]
        );
      }
    }

    if (tipo_protocolo === "DIAGNOSTICO" && Array.isArray(registros_diagnostico)) {
      for (const item of registros_diagnostico) {
        await conn.query(
          `INSERT INTO diagnostico_campo
           (evaluacion_id, producto_id, item_revisado, momento, fecha_registro, dias_seguimiento,
            condicion_observada, hallazgo_detalle, url_foto_evidencia, retroalimentacion_equipo, recomendacion_decision)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            item.producto_id ? Number(item.producto_id) : null,
            item.item_revisado,
            item.momento,
            item.fecha_registro || fecha_evaluacion,
            toNumberOrNull(item.dias_seguimiento) ?? 0,
            item.condicion_observada || null,
            item.hallazgo_detalle || null,
            item.url_foto_evidencia || null,
            item.retroalimentacion_equipo || null,
            item.recomendacion_decision || null,
          ]
        );
      }
    }

    await conn.commit();
    return {
      id: evaluacionId,
      tipo_protocolo,
      mensaje: "Evaluación guardada correctamente en Cobertura360",
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function agregarLecturasSeguimiento(idParam, payload) {
  const evaluacion = await obtenerEvaluacionPorId(idParam);
  const { tipo_protocolo, id: evaluacionId, fecha_evaluacion } = evaluacion;

  if (tipo_protocolo === "ASEGURAMIENTO_ASPERSION") {
    throw crearError(
      400,
      "El protocolo ASEGURAMIENTO_ASPERSION no admite lecturas de seguimiento; registra una nueva evaluación."
    );
  }

  const body = payload || {};
  const items = Array.isArray(body.lecturas)
    ? body.lecturas
    : Array.isArray(body.lecturas_eficacia)
      ? body.lecturas_eficacia
      : Array.isArray(body.lecturas_fito)
        ? body.lecturas_fito
        : Array.isArray(body.registros_diagnostico)
          ? body.registros_diagnostico
          : [];

  if (items.length === 0) {
    throw crearError(400, "Debes enviar al menos una lectura o registro de seguimiento.");
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (tipo_protocolo === "PRUEBA_EFICACIA") {
      for (const item of items) {
        await conn.query(
          `INSERT INTO prueba_eficacia_lecturas
           (evaluacion_id, producto_id, variedad_marcada, identificador_unidad, momento,
            dias_despues_aplicacion, valor_evaluado, calificacion_eficacia, observacion)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            item.producto_id ? Number(item.producto_id) : null,
            item.variedad_marcada,
            item.identificador_unidad || null,
            item.momento,
            toNumberOrNull(item.dias_despues_aplicacion) ?? 0,
            item.valor_evaluado || null,
            item.calificacion_eficacia,
            item.observacion || null,
          ]
        );
      }
    } else if (tipo_protocolo === "PRUEBA_FITO") {
      for (const item of items) {
        await conn.query(
          `INSERT INTO prueba_fitotoxicidad_lecturas
           (evaluacion_id, producto_id, variedad_marcada, identificador_unidad, momento,
            dias_despues_aplicacion, hallazgo_sintoma, calificacion_fito, url_evidencia_foto, observacion)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            item.producto_id ? Number(item.producto_id) : null,
            item.variedad_marcada,
            item.identificador_unidad || null,
            item.momento,
            toNumberOrNull(item.dias_despues_aplicacion) ?? 0,
            item.hallazgo_sintoma || null,
            item.calificacion_fito,
            item.url_evidencia_foto || null,
            item.observacion || null,
          ]
        );
      }
    } else if (tipo_protocolo === "DIAGNOSTICO") {
      for (const item of items) {
        await conn.query(
          `INSERT INTO diagnostico_campo
           (evaluacion_id, producto_id, item_revisado, momento, fecha_registro, dias_seguimiento,
            condicion_observada, hallazgo_detalle, url_foto_evidencia, retroalimentacion_equipo, recomendacion_decision)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            item.producto_id ? Number(item.producto_id) : null,
            item.item_revisado,
            item.momento,
            item.fecha_registro || fecha_evaluacion,
            toNumberOrNull(item.dias_seguimiento) ?? 0,
            item.condicion_observada || null,
            item.hallazgo_detalle || null,
            item.url_foto_evidencia || null,
            item.retroalimentacion_equipo || null,
            item.recomendacion_decision || null,
          ]
        );
      }
    }

    await conn.commit();
    return {
      evaluacion_id: evaluacionId,
      tipo_protocolo,
      registros_agregados: items.length,
      mensaje: "Lecturas de seguimiento agregadas correctamente",
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function actualizarObservaciones(idParam, payload) {
  const id = validarIdEntero(idParam, "ID de evaluación");
  const { observaciones_generales } = payload || {};

  if (observaciones_generales === undefined) {
    throw crearError(400, "Debes enviar el campo observaciones_generales.");
  }

  const texto = observaciones_generales ? String(observaciones_generales).trim() : null;

  const [result] = await pool.query(
    `UPDATE evaluaciones
     SET observaciones_generales = ?
     WHERE id = ?`,
    [texto, id]
  );

  if (result.affectedRows === 0) {
    throw crearError(404, "Evaluación no encontrada");
  }

  return obtenerEvaluacionPorId(id);
}

async function obtenerInforme(idParam, appInfo) {
  const evaluacion = await obtenerEvaluacionPorId(idParam);
  const id = evaluacion.id;

  if (evaluacion.tipo_protocolo === "ASEGURAMIENTO_ASPERSION") {
    const [[detalle]] = await pool.query(
      `SELECT a.*, p.nombre_comercial AS producto_nombre
       FROM aseguramiento_aspersion a
       LEFT JOIN productos_catalogo p ON a.producto_id = p.id
       WHERE a.evaluacion_id = ?`,
      [id]
    );
    return { app: appInfo, evaluacion, detalle: detalle || null };
  }

  if (evaluacion.tipo_protocolo === "PRUEBA_EFICACIA") {
    const [lecturas] = await pool.query(
      `SELECT l.*, p.nombre_comercial AS producto_nombre
       FROM prueba_eficacia_lecturas l
       LEFT JOIN productos_catalogo p ON l.producto_id = p.id
       WHERE l.evaluacion_id = ?
       ORDER BY l.variedad_marcada ASC, l.dias_despues_aplicacion ASC`,
      [id]
    );
    return { app: appInfo, evaluacion, lecturas };
  }

  if (evaluacion.tipo_protocolo === "PRUEBA_FITO") {
    const [lecturas] = await pool.query(
      `SELECT l.*, p.nombre_comercial AS producto_nombre
       FROM prueba_fitotoxicidad_lecturas l
       LEFT JOIN productos_catalogo p ON l.producto_id = p.id
       WHERE l.evaluacion_id = ?
       ORDER BY l.variedad_marcada ASC, l.dias_despues_aplicacion ASC`,
      [id]
    );
    return { app: appInfo, evaluacion, lecturas };
  }

  if (evaluacion.tipo_protocolo === "DIAGNOSTICO") {
    const [registros] = await pool.query(
      `SELECT d.*, p.nombre_comercial AS producto_nombre
       FROM diagnostico_campo d
       LEFT JOIN productos_catalogo p ON d.producto_id = p.id
       WHERE d.evaluacion_id = ?
       ORDER BY d.item_revisado ASC, FIELD(d.momento, 'ANTES', 'DESPUES'), d.dias_seguimiento ASC`,
      [id]
    );
    return { app: appInfo, evaluacion, registros };
  }

  throw crearError(400, `Protocolo no soportado en el informe: ${evaluacion.tipo_protocolo}`);
}

async function obtenerResumenDashboard({ finca_id, desde, hasta } = {}) {
  const condiciones = [];
  const params = [];

  if (finca_id) {
    condiciones.push("e.finca_id = ?");
    params.push(Number(finca_id));
  }
  if (desde) {
    condiciones.push("e.fecha_evaluacion >= ?");
    params.push(desde);
  }
  if (hasta) {
    condiciones.push("e.fecha_evaluacion <= ?");
    params.push(hasta);
  }

  const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : "";

  const [[totales]] = await pool.query(
    `SELECT COUNT(*) AS total_evaluaciones
     FROM evaluaciones e
     ${whereClause}`,
    params
  );

  const [porProtocolo] = await pool.query(
    `SELECT e.tipo_protocolo, COUNT(*) AS total
     FROM evaluaciones e
     ${whereClause}
     GROUP BY e.tipo_protocolo
     ORDER BY total DESC`,
    params
  );

  const [porFinca] = await pool.query(
    `SELECT f.id AS finca_id, f.nombre AS finca_nombre, COUNT(*) AS total
     FROM evaluaciones e
     JOIN fincas f ON e.finca_id = f.id
     ${whereClause}
     GROUP BY f.id, f.nombre
     ORDER BY total DESC
     LIMIT 10`,
    params
  );

  const [[metricasAspersion]] = await pool.query(
    `SELECT
       COUNT(*) AS total_aspersiones,
       ROUND(AVG(a.caida_presion_psi), 2) AS promedio_caida_presion_psi
     FROM aseguramiento_aspersion a
     JOIN evaluaciones e ON a.evaluacion_id = e.id
     ${whereClause}`,
    params
  );

  const [coberturaDistribucion] = await pool.query(
    `SELECT COALESCE(a.calificacion_cobertura, 'SIN_CALIFICAR') AS calificacion_cobertura, COUNT(*) AS total
     FROM aseguramiento_aspersion a
     JOIN evaluaciones e ON a.evaluacion_id = e.id
     ${whereClause}
     GROUP BY calificacion_cobertura
     ORDER BY total DESC`,
    params
  );

  const [ultimasEvaluaciones] = await pool.query(
    `SELECT e.id, e.fecha_evaluacion, e.tipo_protocolo, e.cultivo, e.blanco_biologico,
            e.representante_tecnico, e.estado, f.nombre AS finca_nombre
     FROM evaluaciones e
     JOIN fincas f ON e.finca_id = f.id
     ${whereClause}
     ORDER BY e.fecha_evaluacion DESC, e.id DESC
     LIMIT 5`,
    params
  );

  return {
    total_evaluaciones: totales.total_evaluaciones,
    por_protocolo: porProtocolo,
    por_finca: porFinca,
    aspersion: {
      total_aspersiones: metricasAspersion.total_aspersiones,
      promedio_caida_presion_psi: metricasAspersion.promedio_caida_presion_psi,
      cobertura_distribucion: coberturaDistribucion,
    },
    ultimas_evaluaciones: ultimasEvaluaciones,
  };
}

module.exports = {
  obtenerCatalogos,
  crearFinca,
  actualizarFinca,
  listarEvaluaciones,
  obtenerEvaluacionPorId,
  crearEvaluacion,
  agregarLecturasSeguimiento,
  actualizarObservaciones,
  obtenerInforme,
  obtenerResumenDashboard,
};