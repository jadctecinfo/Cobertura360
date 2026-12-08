const evaluacionesService = require("../services/evaluacionesService");

exports.obtenerCatalogos = async (req, res, next) => {
  try {
    const data = await evaluacionesService.obtenerCatalogos();
    res.json(data);
  } catch (err) {
    next(err);
  }
};

exports.crearFinca = async (req, res, next) => {
  try {
    const data = await evaluacionesService.crearFinca(req.body);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
};

exports.actualizarFinca = async (req, res, next) => {
  try {
    const data = await evaluacionesService.actualizarFinca(req.params.id, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

exports.crearProducto = async (req, res, next) => {
  try {
    const data = await evaluacionesService.crearProducto(req.body);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
};

exports.actualizarProducto = async (req, res, next) => {
  try {
    const data = await evaluacionesService.actualizarProducto(req.params.id, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

exports.listarEvaluaciones = async (req, res, next) => {
  try {
    const rows = await evaluacionesService.listarEvaluaciones(req.query);
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

exports.obtenerEvaluacionPorId = async (req, res, next) => {
  try {
    const evaluacion = await evaluacionesService.obtenerEvaluacionPorId(req.params.id);
    res.json(evaluacion);
  } catch (err) {
    next(err);
  }
};

exports.crearEvaluacion = async (req, res, next) => {
  try {
    const result = await evaluacionesService.crearEvaluacion(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

exports.agregarLecturasSeguimiento = async (req, res, next) => {
  try {
    const result = await evaluacionesService.agregarLecturasSeguimiento(
      req.params.id,
      req.body
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

exports.actualizarObservaciones = async (req, res, next) => {
  try {
    const result = await evaluacionesService.actualizarObservaciones(
      req.params.id,
      req.body
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.obtenerInforme = async (req, res, next) => {
  try {
    const informe = await evaluacionesService.obtenerInforme(req.params.id, req.appInfo);
    res.json(informe);
  } catch (err) {
    next(err);
  }
};

exports.obtenerResumenDashboard = async (req, res, next) => {
  try {
    const resumen = await evaluacionesService.obtenerResumenDashboard(req.query);
    res.json(resumen);
  } catch (err) {
    next(err);
  }
};