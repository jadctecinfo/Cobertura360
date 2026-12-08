import { useEffect, useState } from "react";
import { api } from "./services/api";
import AspersionPage from "./components/AspersionPage";
import EficaciaPage from "./components/EficaciaPage";
import FitotoxicidadPage from "./components/FitotoxicidadPage";
import DiagnosticoPage from "./components/DiagnosticoPage";
import InformeEvaluacion from "./components/InformeEvaluacion";
import CatalogosView from "./components/CatalogosView";

const ETIQUETA_PROTOCOLO = {
  ASEGURAMIENTO_ASPERSION: "Aspersión",
  PRUEBA_EFICACIA: "Eficacia",
  PRUEBA_FITO: "Fitotoxicidad",
  DIAGNOSTICO: "Diagnóstico",
};

const CLASE_TAG_PROTOCOLO = {
  ASEGURAMIENTO_ASPERSION: "eng-tag--asp",
  PRUEBA_EFICACIA: "eng-tag--efi",
  PRUEBA_FITO: "eng-tag--fit",
  DIAGNOSTICO: "eng-tag--dia",
};

export default function App() {
  // "panel" | "aspersion" | "eficacia" | "fitotoxicidad" | "diagnostico" | "informes" | "catalogos"
  const [vista, setVista] = useState("panel");
  const [catalogos, setCatalogos] = useState({ fincas: [], productos: [] });
  const [resumen, setResumen] = useState(null);
  const [evaluaciones, setEvaluaciones] = useState([]);
  const [filtros, setFiltros] = useState({ tipo_protocolo: "", finca_id: "", q: "" });
  const [informeActivo, setInformeActivo] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  async function cargarDatos(filtrosActuales = filtros) {
    setCargando(true);
    setError("");
    try {
      const [cat, dash, lista] = await Promise.all([
        api.obtenerCatalogos(),
        api.obtenerResumenDashboard({ finca_id: filtrosActuales.finca_id }),
        api.listarEvaluaciones(filtrosActuales),
      ]);
      setCatalogos(cat);
      setResumen(dash);
      setEvaluaciones(lista);
      return lista;
    } catch (err) {
      setError(err.message);
      return [];
    } finally {
      setCargando(false);
    }
  }

  async function abrirInforme(id) {
    setCargando(true);
    setError("");
    try {
      const data = await api.obtenerInforme(id);
      setInformeActivo(data);
      setVista("informes");
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  async function abrirAreaInformes() {
    const lista = evaluaciones.length > 0 ? evaluaciones : await cargarDatos();
    if (lista.length > 0) {
      const idObjetivo = informeActivo?.evaluacion?.id || lista[0].id;
      await abrirInforme(idObjetivo);
    } else {
      setInformeActivo(null);
      setVista("informes");
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  function onFiltroChange(e) {
    const { name, value } = e.target;
    const siguiente = { ...filtros, [name]: value };
    setFiltros(siguiente);
    cargarDatos(siguiente);
  }

  async function alGuardarEvaluacion(res, opciones = {}) {
    setAviso(res.mensaje || "Evaluación registrada correctamente.");
    if (!opciones.mantenerseEnPagina) {
      setVista("panel");
    }
    await cargarDatos();
  }

  const totalEvaluaciones = resumen?.total_evaluaciones ?? 0;
  const totalAspersiones = resumen?.aspersion?.total_aspersiones ?? 0;
  const caidaPromedio = resumen?.aspersion?.promedio_caida_presion_psi;

  const conteoPorProtocolo = [
    {
      label: "Aspersión",
      count: evaluaciones.filter((e) => e.tipo_protocolo === "ASEGURAMIENTO_ASPERSION").length,
      color: "#0369a1",
    },
    {
      label: "Eficacia",
      count: evaluaciones.filter((e) => e.tipo_protocolo === "PRUEBA_EFICACIA").length,
      color: "#15803d",
    },
    {
      label: "Fitotoxicidad",
      count: evaluaciones.filter((e) => e.tipo_protocolo === "PRUEBA_FITO").length,
      color: "#b45309",
    },
    {
      label: "Diagnóstico",
      count: evaluaciones.filter((e) => e.tipo_protocolo === "DIAGNOSTICO").length,
      color: "#6d28d9",
    },
  ];

  const maxBarra = Math.max(1, ...conteoPorProtocolo.map((c) => c.count));
  const porcentajeCobertura =
    totalEvaluaciones > 0
      ? Math.min(100, Math.round((totalAspersiones / totalEvaluaciones) * 100))
      : 0;

  const menuGeneral = [{ id: "panel", label: "Panel" }];

  const menuProtocolos = [
    { id: "aspersion", label: "Aspersión" },
    { id: "eficacia", label: "Eficacia" },
    { id: "fitotoxicidad", label: "Fitotoxicidad" },
    { id: "diagnostico", label: "Diagnóstico" },
  ];

  const menuGestion = [
    { id: "informes", label: "Informes" },
    { id: "catalogos", label: "Catálogos" },
  ];

  return (
    <div className="dash-backdrop">
      <div className="dash-window">
        <aside className="dash-sidebar" aria-label="Navegación vertical">
          <div>
            <div className="dash-brand">
              <div className="dash-brand__icon">C360</div>
              <div>
                <div className="dash-brand__name">Cobertura360</div>
                <div className="dash-brand__role">Control Técnico Agrícola</div>
              </div>
            </div>

            <div className="dash-sidebar-label">Principal</div>
            <nav className="dash-menu" style={{ marginBottom: 14 }}>
              {menuGeneral.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`dash-menu__btn ${vista === item.id ? "is-active" : ""}`}
                  onClick={() => {
                    setAviso("");
                    setVista(item.id);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="dash-sidebar-label">Protocolos</div>
            <nav className="dash-menu" style={{ marginBottom: 14 }}>
              {menuProtocolos.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`dash-menu__btn ${vista === item.id ? "is-active" : ""}`}
                  onClick={() => {
                    setAviso("");
                    setVista(item.id);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="dash-sidebar-label">Gestión</div>
            <nav className="dash-menu">
              {menuGestion.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`dash-menu__btn ${vista === item.id ? "is-active" : ""}`}
                  onClick={() => {
                    setAviso("");
                    if (item.id === "informes") {
                      abrirAreaInformes();
                    } else {
                      setVista(item.id);
                    }
                  }}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="dash-sidebar__foot">
            <div>
              Fincas: {catalogos.fincas.length} · Productos: {catalogos.productos.length}
            </div>
            <div style={{ marginTop: 4, opacity: 0.75 }}>Historial íntegro sin borrados</div>
          </div>
        </aside>

        <div className="dash-main">
          <header className="dash-header">
            <div className="dash-header__left">
              <input
                type="text"
                name="q"
                className="dash-search"
                placeholder="Buscar cultivo, blanco, técnico..."
                value={filtros.q}
                onChange={onFiltroChange}
              />
            </div>

            <div className="dash-header__right">
              <span className="eng-subtitle">
                {cargando ? "Sincronizando..." : "En línea"}
              </span>
              <div className="dash-user">
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.84rem" }}>Jaime Andrés</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                    Soporte Técnico
                  </div>
                </div>
                <div className="dash-avatar">JA</div>
              </div>
            </div>
          </header>

          <main className="dash-content">
            {aviso && vista !== "aspersion" && (
              <div className="eng-msg eng-msg--ok">{aviso}</div>
            )}
            {error && vista !== "aspersion" && (
              <div className="eng-msg eng-msg--error">{error}</div>
            )}

            {vista === "panel" && (
              <>
                <div className="dash-title-bar">
                  <div>
                    <h1 className="dash-title">Panel de control</h1>
                    <p className="dash-subtitle">
                      Control técnico de aplicación, eficacia, fitotoxicidad y diagnóstico
                    </p>
                  </div>
                </div>

                <div className="dash-grid-main">
                  <div className="dash-col-stack">
                    <section className="dash-card">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 14,
                        }}
                      >
                        <h2 style={{ fontSize: "1rem", fontWeight: 700 }}>
                          Distribución por protocolo
                        </h2>
                        <span className="eng-mono">Total: {totalEvaluaciones}</span>
                      </div>

                      <div className="dash-kpi-strip" style={{ marginBottom: 18 }}>
                        <div className="dash-kpi-mini">
                          <div className="dash-kpi-mini__label">Evaluaciones</div>
                          <div className="dash-kpi-mini__val">{totalEvaluaciones}</div>
                        </div>
                        <div className="dash-kpi-mini">
                          <div className="dash-kpi-mini__label">Aspersiones</div>
                          <div className="dash-kpi-mini__val">{totalAspersiones}</div>
                        </div>
                        <div className="dash-kpi-mini">
                          <div className="dash-kpi-mini__label">Caída PSI prom.</div>
                          <div className="dash-kpi-mini__val">
                            {caidaPromedio ?? "—"}
                          </div>
                        </div>
                      </div>

                      <svg
                        viewBox="0 0 420 145"
                        width="100%"
                        height="145"
                        role="img"
                        aria-label="Gráfico de evaluaciones por protocolo"
                      >
                        <line
                          x1="36"
                          y1="115"
                          x2="405"
                          y2="115"
                          stroke="#e2e8f0"
                          strokeWidth="1"
                        />
                        {conteoPorProtocolo.map((item, idx) => {
                          const barWidth = 42;
                          const gap = 52;
                          const x = 65 + idx * gap * 1.65;
                          const h = Math.round((item.count / maxBarra) * 82);
                          const y = 115 - h;
                          return (
                            <g key={item.label}>
                              <rect
                                x={x}
                                y={y}
                                width={barWidth}
                                height={Math.max(h, 4)}
                                rx="7"
                                fill={item.color}
                                opacity={item.count > 0 ? 0.9 : 0.25}
                              />
                              <text
                                x={x + barWidth / 2}
                                y={Math.max(y - 6, 14)}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="700"
                                fill="#14201a"
                              >
                                {item.count}
                              </text>
                              <text
                                x={x + barWidth / 2}
                                y="132"
                                textAnchor="middle"
                                fontSize="10"
                                fill="#64748b"
                              >
                                {item.label}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </section>

                    <section className="dash-card">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                          flexWrap: "wrap",
                          marginBottom: 12,
                        }}
                      >
                        <h2 style={{ fontSize: "1rem", fontWeight: 700 }}>
                          Evaluaciones recientes
                        </h2>
                        <div className="dash-filters-inline" style={{ marginBottom: 0 }}>
                          <select
                            name="tipo_protocolo"
                            value={filtros.tipo_protocolo}
                            onChange={onFiltroChange}
                          >
                            <option value="">Todos los protocolos</option>
                            <option value="ASEGURAMIENTO_ASPERSION">
                              Aseguramiento Aspersión
                            </option>
                            <option value="PRUEBA_EFICACIA">Prueba Eficacia</option>
                            <option value="PRUEBA_FITO">Prueba Fitotoxicidad</option>
                            <option value="DIAGNOSTICO">Diagnóstico Campo</option>
                          </select>

                          <select
                            name="finca_id"
                            value={filtros.finca_id}
                            onChange={onFiltroChange}
                          >
                            <option value="">Todas las fincas</option>
                            {catalogos.fincas.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.nombre}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="dash-table-wrap">
                        <table className="dash-table">
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>Fecha</th>
                              <th>Finca</th>
                              <th>Protocolo</th>
                              <th>Cultivo</th>
                              <th>Blanco</th>
                            </tr>
                          </thead>
                          <tbody>
                            {evaluaciones.length === 0 ? (
                              <tr>
                                <td
                                  colSpan="6"
                                  style={{
                                    textAlign: "center",
                                    padding: 24,
                                    color: "var(--ink-muted)",
                                  }}
                                >
                                  No hay evaluaciones registradas con los filtros actuales.
                                </td>
                              </tr>
                            ) : (
                              evaluaciones.map((ev) => (
                                <tr key={ev.id}>
                                  <td className="eng-mono">#{ev.id}</td>
                                  <td className="eng-mono">
                                    {String(ev.fecha_evaluacion).slice(0, 10)}
                                  </td>
                                  <td>{ev.finca_nombre}</td>
                                  <td>
                                    <span
                                      className={`eng-tag ${
                                        CLASE_TAG_PROTOCOLO[ev.tipo_protocolo] || ""
                                      }`}
                                    >
                                      {ETIQUETA_PROTOCOLO[ev.tipo_protocolo] ||
                                        ev.tipo_protocolo}
                                    </span>
                                  </td>
                                  <td>{ev.cultivo}</td>
                                  <td>{ev.blanco_biologico}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>

                  <div className="dash-col-stack">
                    <section className="dash-card">
                      <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 10 }}>
                        Acceso directo a protocolos
                      </h2>
                      <p className="eng-subtitle" style={{ marginBottom: 14 }}>
                        Selecciona un protocolo para abrir su formulario dedicado
                      </p>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ justifyContent: "space-between" }}
                          onClick={() => setVista("aspersion")}
                        >
                          <span>Aseguramiento de Aspersión</span>
                          <span className="eng-mono">→</span>
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ justifyContent: "space-between" }}
                          onClick={() => setVista("eficacia")}
                        >
                          <span>Prueba de Eficacia</span>
                          <span className="eng-mono">→</span>
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ justifyContent: "space-between" }}
                          onClick={() => setVista("fitotoxicidad")}
                        >
                          <span>Prueba de Fitotoxicidad</span>
                          <span className="eng-mono">→</span>
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ justifyContent: "space-between" }}
                          onClick={() => setVista("diagnostico")}
                        >
                          <span>Diagnóstico en Campo</span>
                          <span className="eng-mono">→</span>
                        </button>
                      </div>
                    </section>

                    <section className="dash-card">
                      <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 4 }}>
                        Participación de aspersión
                      </h2>
                      <p className="eng-subtitle" style={{ marginBottom: 14 }}>
                        Proporción sobre el total de evaluaciones
                      </p>

                      <div style={{ display: "grid", placeItems: "center", padding: "6px 0" }}>
                        <svg width="136" height="136" viewBox="0 0 136 136">
                          <circle
                            cx="68"
                            cy="68"
                            r="52"
                            fill="none"
                            stroke="#e2e8f0"
                            strokeWidth="12"
                          />
                          <circle
                            cx="68"
                            cy="68"
                            r="52"
                            fill="none"
                            stroke="#145336"
                            strokeWidth="12"
                            strokeDasharray={`${(porcentajeCobertura / 100) * 326.7} 326.7`}
                            strokeLinecap="round"
                            transform="rotate(-90 68 68)"
                          />
                          <text
                            x="68"
                            y="65"
                            textAnchor="middle"
                            fontSize="20"
                            fontWeight="700"
                            fill="#14201a"
                          >
                            {porcentajeCobertura}%
                          </text>
                          <text
                            x="68"
                            y="83"
                            textAnchor="middle"
                            fontSize="10"
                            fill="#76877e"
                          >
                            Aspersión
                          </text>
                        </svg>
                      </div>
                    </section>
                  </div>
                </div>
              </>
            )}

            {vista === "aspersion" && (
              <AspersionPage
                catalogos={catalogos}
                onGuardada={alGuardarEvaluacion}
                onVolver={() => setVista("panel")}
              />
            )}

            {vista === "eficacia" && (
              <EficaciaPage
                catalogos={catalogos}
                onGuardada={alGuardarEvaluacion}
                onVolver={() => setVista("panel")}
              />
            )}

            {vista === "fitotoxicidad" && (
              <FitotoxicidadPage
                catalogos={catalogos}
                onGuardada={alGuardarEvaluacion}
                onVolver={() => setVista("panel")}
              />
            )}

            {vista === "diagnostico" && (
              <DiagnosticoPage
                catalogos={catalogos}
                onGuardada={alGuardarEvaluacion}
                onVolver={() => setVista("panel")}
              />
            )}

            {vista === "informes" && informeActivo && (
              <InformeEvaluacion
                informe={informeActivo}
                catalogos={catalogos}
                modoInformes={true}
                evaluacionesLista={evaluaciones}
                onSeleccionar={(idSel) => abrirInforme(idSel)}
                onVolver={() => setVista("panel")}
                onRefrescarInforme={(idRef) => abrirInforme(idRef)}
              />
            )}

            {vista === "informes" && !informeActivo && (
              <section className="eng-card">
                <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 6 }}>
                  Área de Informes
                </h2>
                <p className="eng-subtitle">
                  Aún no hay evaluaciones registradas para mostrar informes técnicos.
                </p>
              </section>
            )}

            {vista === "catalogos" && (
              <CatalogosView
                catalogos={catalogos}
                onActualizado={() => cargarDatos()}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}