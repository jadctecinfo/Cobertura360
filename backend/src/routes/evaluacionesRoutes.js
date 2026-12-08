const express = require("express");
const router = express.Router();
const controller = require("../controllers/evaluacionesController");

// Catálogos, fincas y productos
router.get("/catalogos", controller.obtenerCatalogos);
router.post("/fincas", controller.crearFinca);
router.put("/fincas/:id", controller.actualizarFinca);
router.post("/productos", controller.crearProducto);
router.put("/productos/:id", controller.actualizarProducto);

// Dashboard KPIs
router.get("/dashboard/resumen", controller.obtenerResumenDashboard);

// Evaluaciones (sin DELETE para garantizar trazabilidad histórica)
router.get("/evaluaciones", controller.listarEvaluaciones);
router.get("/evaluaciones/:id", controller.obtenerEvaluacionPorId);
router.post("/evaluaciones", controller.crearEvaluacion);
router.post("/evaluaciones/:id/lecturas", controller.agregarLecturasSeguimiento);
router.patch("/evaluaciones/:id/observaciones", controller.actualizarObservaciones);
router.get("/evaluaciones/:id/informe", controller.obtenerInforme);

module.exports = router;