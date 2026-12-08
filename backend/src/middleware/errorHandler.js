function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  console.error("Error en Cobertura360 backend:", err);

  if (err && err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({
      error: "Referencia inválida en base de datos (verifica finca_id o producto_id).",
    });
  }

  if (err && err.code === "ER_BAD_FIELD_ERROR") {
    return res.status(400).json({
      error: `Columna no válida en consulta SQL: ${err.message}`,
    });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Error interno del servidor",
  });
}

module.exports = { notFoundHandler, errorHandler };