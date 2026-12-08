const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  obtenerCatalogos: () => request("/catalogos"),
  crearFinca: (payload) =>
    request("/fincas", { method: "POST", body: JSON.stringify(payload) }),
  actualizarFinca: (id, payload) =>
    request(`/fincas/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  crearProducto: (payload) =>
    request("/productos", { method: "POST", body: JSON.stringify(payload) }),
  actualizarProducto: (id, payload) =>
    request(`/productos/${id}`, { method: "PUT", body: JSON.stringify(payload) }),

  obtenerResumenDashboard: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v != null)
    ).toString();
    return request(`/dashboard/resumen${query ? `?${query}` : ""}`);
  },

  listarEvaluaciones: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v != null)
    ).toString();
    return request(`/evaluaciones${query ? `?${query}` : ""}`);
  },

  obtenerEvaluacion: (id) => request(`/evaluaciones/${id}`),

  crearEvaluacion: (payload) =>
    request("/evaluaciones", { method: "POST", body: JSON.stringify(payload) }),

  agregarLecturas: (id, payload) =>
    request(`/evaluaciones/${id}/lecturas`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  actualizarObservaciones: (id, observaciones_generales) =>
    request(`/evaluaciones/${id}/observaciones`, {
      method: "PATCH",
      body: JSON.stringify({ observaciones_generales }),
    }),

  obtenerInforme: (id) => request(`/evaluaciones/${id}/informe`),
};