const express = require("express");
const cors = require("cors");
require("dotenv").config();

const evaluacionesRoutes = require("./routes/evaluacionesRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();
app.use(cors());
app.use(express.json());

const APP_INFO = {
  nombre: "Cobertura360",
  subtitulo: "Aseguramiento de aplicación, eficacia, fitotoxicidad y diagnóstico en campo",
  version: "1.0.0",
};

app.get("/api/health", (req, res) => {
  res.json({ ok: true, ...APP_INFO });
});

app.use(
  "/api",
  (req, res, next) => {
    req.appInfo = APP_INFO;
    next();
  },
  evaluacionesRoutes
);

app.use(notFoundHandler);
app.use(errorHandler);

process.on("uncaughtException", (err) => {
  console.error("Error no capturado:", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("Promesa rechazada sin manejar:", reason);
});

const PORT = Number(process.env.PORT) || 4000;

if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`${APP_INFO.nombre} backend corriendo en http://localhost:${PORT}`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`El puerto ${PORT} ya está en uso. Detén procesos anteriores de Node.`);
    } else {
      console.error("Error en el servidor HTTP:", err);
    }
  });
}

module.exports = app;