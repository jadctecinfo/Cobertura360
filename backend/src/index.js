require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: "15mb" }));

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "cobertura360",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

function toNullableNumber(val) {
  if (val === "" || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

function toNullableString(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

function normalizarMomentoEficacia(val) {
  const limpio = String(val || "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (limpio.includes("DESPUES")) {
    return "DESPUES_APLICACION";
  }
  return "ANTES_APLICACION";
}

// Salud del servidor y conexión MySQL
app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, servicio: "Cobertura360 API", db: "conectada" });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Catálogos (fincas y productos)
app.get("/api/catalogos", async (_req, res) => {
  try {
    const [fincas] = await pool.query(
      "SELECT id, nombre, ubicacion, activo FROM fincas WHERE activo = 1 ORDER BY nombre ASC"
    );
    const [productos] = await pool.query(
      "SELECT id, nombre_comercial, ingrediente_activo, categoria, activo FROM productos WHERE activo = 1 ORDER BY nombre_comercial ASC"
    );
    res.json({ fincas, productos });
  } catch (err) {
    res.status(500).json({ error: `Error cargando catálogos: ${err.message}` });
  }
});

app.post("/api/catalogos/fincas", async (req, res) => {
  try {
    const nombre = toNullableString(req.body.nombre);
    const ubicacion = toNullableString(req.body.ubicacion);
    if (!nombre) {
      return res.status(400).json({ error: "El nombre de la finca es obligatorio." });
    }
    const [result] = await pool.query(
      "INSERT INTO fincas (nombre, ubicacion, activo) VALUES (?, ?, 1)",
      [nombre, ubicacion]
    );
    res.status(201).json({ id: result.insertId, mensaje: "Finca registrada." });
  } catch (err) {
    res.status(500).json({ error: `Error creando finca: ${err.message}` });
  }
});

app.post("/api/catalogos/productos", async (req, res) => {
  try {
    const nombreComercial = toNullableString(req.body.nombre_comercial);
    const ingredienteActivo = toNullableString(req.body.ingrediente_activo);
    const categoria = toNullableString(req.body.categoria);
    if (!nombreComercial) {
      return res
        .status(400)
        .json({ error: "El nombre comercial del producto es obligatorio." });
    }
    const [result] = await pool.query(
      "INSERT INTO productos (nombre_comercial, ingrediente_activo, categoria, activo) VALUES (?, ?, ?, 1)",
      [nombreComercial, ingredienteActivo, categoria]
    );
    res.status(201).json({ id: result.insertId, mensaje: "Producto registrado." });
  } catch (err) {
    res.status(500).json({ error: `Error creando producto: ${err.message}` });
  }
});

// Resumen del dashboard
app.get("/api/dashboard", async (req, res) => {
  try {
    const fincaId = toNullableNumber(req.query.finca_id);
    const whereClause = fincaId ? "WHERE e.finca_id = ?" : "";
    const params = fincaId ? [fincaId] : [];

    const [[totales]] = await pool.query(
      `SELECT COUNT(*) AS total_evaluaciones FROM evaluaciones e ${whereClause}`,
      params
    );

    const aspWhere = fincaId
      ? "WHERE e.tipo_protocolo = 'ASEGURAMIENTO_ASPERSION' AND e.finca_id = ?"
      : "WHERE e.tipo_protocolo = 'ASEGURAMIENTO_ASPERSION'";

    const [[aspStats]] = await pool.query(
      `SELECT
         COUNT(*) AS total_aspersiones,
         ROUND(AVG(
           CASE
             WHEN ae.presion_bomba_psi IS NOT NULL AND ae.presion_campo_psi IS NOT NULL
             THEN (ae.presion_bomba_psi - ae.presion_campo_psi)
             ELSE NULL
           END
         ), 2) AS promedio_caida_presion_psi
       FROM aseguramiento_aspersion ae
       INNER JOIN evaluaciones e ON e.id = ae.evaluacion_id
       ${aspWhere}`,
      params
    );

    res.json({
      total_evaluaciones: Number(totales?.total_evaluaciones || 0),
      aspersion: {
        total_aspersiones: Number(aspStats?.total_aspersiones || 0),
        promedio_caida_presion_psi: aspStats?.promedio_caida_presion_psi ?? null,
      },
    });
  } catch (err) {
    res.status(500).json({ error: `Error obteniendo resumen: ${err.message}` });
  }
});

// Listar evaluaciones con filtros
app.get("/api/evaluaciones", async (req, res) => {
  try {
    const { tipo_protocolo, finca_id, q } = req.query;
    const conditions = [];
    const params = [];

    if (tipo_protocolo) {
      conditions.push("e.tipo_protocolo = ?");
      params.push(tipo_protocolo);
    }
    if (finca_id) {
      conditions.push("e.finca_id = ?");
      params.push(Number(finca_id));
    }
    if (q && String(q).trim()) {
      const like = `%${String(q).trim()}%`;
      conditions.push(
        "(e.cultivo LIKE ? OR e.blanco_biologico LIKE ? OR e.bloque_invernadero LIKE ? OR e.representante_tecnico LIKE ?)"
      );
      params.push(like, like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.query(
      `SELECT
         e.id,
         e.finca_id,
         f.nombre AS finca_nombre,
         e.representante_tecnico,
         e.bloque_invernadero,
         e.cultivo,
         e.blanco_biologico,
         e.tipo_protocolo,
         e.fecha_evaluacion,
         e.observaciones_generales,
         e.creado_en
       FROM evaluaciones e
       INNER JOIN fincas f ON f.id = e.finca_id
       ${whereSql}
       ORDER BY e.fecha_evaluacion DESC, e.id DESC`,
      params
    );

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: `Error listando evaluaciones: ${err.message}` });
  }
});

// Crear evaluación según protocolo (transaccional)
app.post("/api/evaluaciones", async (req, res) => {
  const conn = await pool.getConnection();
  try {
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
      lecturas_eficacia,
      lecturas_fito,
      registros_diagnostico,
    } = req.body;

    if (
      !finca_id ||
      !representante_tecnico ||
      !cultivo ||
      !blanco_biologico ||
      !tipo_protocolo ||
      !fecha_evaluacion
    ) {
      return res.status(400).json({
        error:
          "Faltan campos obligatorios de cabecera (finca, representante técnico, cultivo, blanco biológico, protocolo o fecha).",
      });
    }

    await conn.beginTransaction();

    const [evResult] = await conn.query(
      `INSERT INTO evaluaciones (
         finca_id,
         representante_tecnico,
         bloque_invernadero,
         cultivo,
         blanco_biologico,
         tipo_protocolo,
         fecha_evaluacion,
         observaciones_generales
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(finca_id),
        String(representante_tecnico).trim(),
        toNullableString(bloque_invernadero),
        String(cultivo).trim(),
        String(blanco_biologico).trim(),
        String(tipo_protocolo).trim(),
        String(fecha_evaluacion).slice(0, 10),
        toNullableString(observaciones_generales),
      ]
    );

    const evaluacionId = evResult.insertId;

    if (tipo_protocolo === "ASEGURAMIENTO_ASPERSION" && aseguramiento) {
      await conn.query(
        `INSERT INTO aseguramiento_aspersion (
           evaluacion_id,
           producto_id,
           dosis_recomendada,
           dosis_pesada,
           orden_mezcla_ok,
           agua_ph,
           agua_dureza_ppm,
           caldo_ph,
           caldo_ce,
           presion_bomba_psi,
           presion_campo_psi,
           implemento,
           tipo_boquilla,
           tecnica_aplicacion,
           metodo_cobertura,
           patron_referencia,
           calificacion_cobertura,
           url_evidencia_cobertura,
           diagnostico_tecnico,
           plan_accion
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          evaluacionId,
          toNullableNumber(aseguramiento.producto_id),
          toNullableString(aseguramiento.dosis_recomendada),
          toNullableString(aseguramiento.dosis_pesada),
          aseguramiento.orden_mezcla_ok ? 1 : 0,
          toNullableNumber(aseguramiento.agua_ph),
          toNullableNumber(aseguramiento.agua_dureza_ppm),
          toNullableNumber(aseguramiento.caldo_ph),
          toNullableNumber(aseguramiento.caldo_ce),
          toNullableNumber(aseguramiento.presion_bomba_psi),
          toNullableNumber(aseguramiento.presion_campo_psi),
          toNullableString(aseguramiento.implemento),
          toNullableString(aseguramiento.tipo_boquilla),
          toNullableString(aseguramiento.tecnica_aplicacion),
          toNullableString(aseguramiento.metodo_cobertura) || "PAPEL_HIDROSENSIBLE",
          toNullableString(aseguramiento.patron_referencia),
          toNullableString(aseguramiento.calificacion_cobertura) || "ALTA",
          toNullableString(aseguramiento.url_evidencia_cobertura),
          toNullableString(aseguramiento.diagnostico_tecnico),
          toNullableString(aseguramiento.plan_accion),
        ]
      );
    }

    if (tipo_protocolo === "PRUEBA_EFICACIA" && Array.isArray(lecturas_eficacia)) {
      for (const lec of lecturas_eficacia) {
        await conn.query(
          `INSERT INTO prueba_eficacia_lecturas (
             evaluacion_id,
             producto_id,
             variedad_marcada,
             identificador_unidad,
             momento,
             dias_despues_aplicacion,
             valor_evaluado,
             calificacion_eficacia,
             observacion
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            toNullableNumber(lec.producto_id),
            String(lec.variedad_marcada || "").trim(),
            toNullableString(lec.identificador_unidad),
            normalizarMomentoEficacia(lec.momento),
            Number(lec.dias_despues_aplicacion ?? 0),
            toNullableString(lec.valor_evaluado),
            lec.calificacion_eficacia || "ALTA",
            toNullableString(lec.observacion),
          ]
        );
      }
    }

    if (tipo_protocolo === "PRUEBA_FITO" && Array.isArray(lecturas_fito)) {
      for (const lec of lecturas_fito) {
        await conn.query(
          `INSERT INTO prueba_fitotoxicidad_lecturas (
             evaluacion_id,
             producto_id,
             variedad_marcada,
             identificador_unidad,
             momento,
             dias_despues_aplicacion,
             hallazgo_sintoma,
             calificacion_fito,
             url_evidencia_foto,
             observacion
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            toNullableNumber(lec.producto_id),
            String(lec.variedad_marcada || "").trim(),
            toNullableString(lec.identificador_unidad),
            lec.momento === "DESPUES" ? "DESPUES" : "ANTES",
            Number(lec.dias_despues_aplicacion ?? 0),
            toNullableString(lec.hallazgo_sintoma),
            lec.calificacion_fito || "SIN_DANO",
            toNullableString(lec.url_evidencia_foto),
            toNullableString(lec.observacion),
          ]
        );
      }
    }

    if (tipo_protocolo === "DIAGNOSTICO" && Array.isArray(registros_diagnostico)) {
      for (const reg of registros_diagnostico) {
        await conn.query(
          `INSERT INTO diagnostico_campo (
             evaluacion_id,
             producto_id,
             item_revisado,
             momento,
             fecha_registro,
             dias_seguimiento,
             condicion_observada,
             hallazgo_detalle,
             url_foto_evidencia,
             retroalimentacion_equipo,
             recomendacion_decision
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluacionId,
            toNullableNumber(reg.producto_id),
            String(reg.item_revisado || "").trim(),
            reg.momento === "DESPUES" ? "DESPUES" : "ANTES",
            String(reg.fecha_registro || fecha_evaluacion).slice(0, 10),
            Number(reg.dias_seguimiento ?? 0),
            toNullableString(reg.condicion_observada),
            toNullableString(reg.hallazgo_detalle),
            toNullableString(reg.url_foto_evidencia),
            toNullableString(reg.retroalimentacion_equipo),
            toNullableString(reg.recomendacion_decision),
          ]
        );
      }
    }

    await conn.commit();
    res.status(201).json({
      id: evaluacionId,
      mensaje: `Evaluación #${evaluacionId} guardada correctamente.`,
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: `Error guardando evaluación: ${err.message}` });
  } finally {
    conn.release();
  }
});

// Obtener informe completo por evaluación
app.get("/api/evaluaciones/:id/informe", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [[evaluacion]] = await pool.query(
      `SELECT
         e.*,
         f.nombre AS finca_nombre,
         f.ubicacion AS finca_ubicacion
       FROM evaluaciones e
       INNER JOIN fincas f ON f.id = e.finca_id
       WHERE e.id = ?`,
      [id]
    );

    if (!evaluacion) {
      return res.status(404).json({ error: "Evaluación no encontrada." });
    }

    const [[aseguramiento]] = await pool.query(
      `SELECT ae.*, p.nombre_comercial AS producto_nombre
       FROM aseguramiento_aspersion ae
       LEFT JOIN productos p ON p.id = ae.producto_id
       WHERE ae.evaluacion_id = ?`,
      [id]
    );

    const [lecturas_eficacia] = await pool.query(
      `SELECT pel.*, p.nombre_comercial AS producto_nombre
       FROM prueba_eficacia_lecturas pel
       LEFT JOIN productos p ON p.id = pel.producto_id
       WHERE pel.evaluacion_id = ?
       ORDER BY pel.dias_despues_aplicacion ASC, pel.id ASC`,
      [id]
    );

    const [lecturas_fito] = await pool.query(
      `SELECT pfl.*, p.nombre_comercial AS producto_nombre
       FROM prueba_fitotoxicidad_lecturas pfl
       LEFT JOIN productos p ON p.id = pfl.producto_id
       WHERE pfl.evaluacion_id = ?
       ORDER BY pfl.dias_despues_aplicacion ASC, pfl.id ASC`,
      [id]
    );

    const [registros_diagnostico] = await pool.query(
      `SELECT dc.*, p.nombre_comercial AS producto_nombre
       FROM diagnostico_campo dc
       LEFT JOIN productos p ON p.id = dc.producto_id
       WHERE dc.evaluacion_id = ?
       ORDER BY dc.fecha_registro ASC, dc.id ASC`,
      [id]
    );

    res.json({
      evaluacion,
      aseguramiento: aseguramiento || null,
      lecturas_eficacia,
      lecturas_fito,
      registros_diagnostico,
    });
  } catch (err) {
    res.status(500).json({ error: `Error cargando informe: ${err.message}` });
  }
});

// Agregar lectura de seguimiento a una evaluación existente
app.post("/api/evaluaciones/:id/seguimiento", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [[evaluacion]] = await pool.query("SELECT * FROM evaluaciones WHERE id = ?", [id]);
    if (!evaluacion) {
      return res.status(404).json({ error: "Evaluación no encontrada." });
    }

    if (evaluacion.tipo_protocolo === "PRUEBA_EFICACIA") {
      const lec = req.body;
      await pool.query(
        `INSERT INTO prueba_eficacia_lecturas (
           evaluacion_id, producto_id, variedad_marcada, identificador_unidad,
           momento, dias_despues_aplicacion, valor_evaluado, calificacion_eficacia, observacion
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          toNullableNumber(lec.producto_id),
          String(lec.variedad_marcada || "").trim(),
          toNullableString(lec.identificador_unidad),
          normalizarMomentoEficacia(lec.momento),
          Number(lec.dias_despues_aplicacion ?? 0),
          toNullableString(lec.valor_evaluado),
          lec.calificacion_eficacia || "ALTA",
          toNullableString(lec.observacion),
        ]
      );
    } else if (evaluacion.tipo_protocolo === "PRUEBA_FITO") {
      const lec = req.body;
      await pool.query(
        `INSERT INTO prueba_fitotoxicidad_lecturas (
           evaluacion_id, producto_id, variedad_marcada, identificador_unidad,
           momento, dias_despues_aplicacion, hallazgo_sintoma, calificacion_fito,
           url_evidencia_foto, observacion
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          toNullableNumber(lec.producto_id),
          String(lec.variedad_marcada || "").trim(),
          toNullableString(lec.identificador_unidad),
          lec.momento === "ANTES" ? "ANTES" : "DESPUES",
          Number(lec.dias_despues_aplicacion ?? 0),
          toNullableString(lec.hallazgo_sintoma),
          lec.calificacion_fito || "SIN_DANO",
          toNullableString(lec.url_evidencia_foto),
          toNullableString(lec.observacion),
        ]
      );
    } else if (evaluacion.tipo_protocolo === "DIAGNOSTICO") {
      const reg = req.body;
      await pool.query(
        `INSERT INTO diagnostico_campo (
           evaluacion_id, producto_id, item_revisado, momento, fecha_registro,
           dias_seguimiento, condicion_observada, hallazgo_detalle, url_foto_evidencia,
           retroalimentacion_equipo, recomendacion_decision
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          toNullableNumber(reg.producto_id),
          String(reg.item_revisado || "").trim(),
          reg.momento === "ANTES" ? "ANTES" : "DESPUES",
          String(reg.fecha_registro || new Date().toISOString().slice(0, 10)).slice(0, 10),
          Number(reg.dias_seguimiento ?? 0),
          toNullableString(reg.condicion_observada),
          toNullableString(reg.hallazgo_detalle),
          toNullableString(reg.url_foto_evidencia),
          toNullableString(reg.retroalimentacion_equipo),
          toNullableString(reg.recomendacion_decision),
        ]
      );
    } else {
      return res
        .status(400)
        .json({ error: "Este protocolo no admite lecturas de seguimiento adicionales." });
    }

    res.status(201).json({ mensaje: "Seguimiento agregado al historial." });
  } catch (err) {
    res.status(500).json({ error: `Error agregando seguimiento: ${err.message}` });
  }
});

// Actualizar observaciones generales (trazabilidad sin borrar)
app.put("/api/evaluaciones/:id/observaciones", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const obs = toNullableString(req.body.observaciones_generales);
    await pool.query("UPDATE evaluaciones SET observaciones_generales = ? WHERE id = ?", [
      obs,
      id,
    ]);
    res.json({ mensaje: "Observaciones actualizadas." });
  } catch (err) {
    res.status(500).json({ error: `Error actualizando observaciones: ${err.message}` });
  }
});

app.listen(PORT, () => {
  console.log(`Cobertura360 backend escuchando en http://localhost:${PORT}`);
});