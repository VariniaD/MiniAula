import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'miniaula_token';
export const USER_STORAGE_KEY = 'miniaula_user';
export const AUTH_UNAUTHORIZED_EVENT = 'miniaula:unauthorized';

// Rutas de autenticación pública: un 401 aquí significa credenciales inválidas, no sesión vencida
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register'];

// Única instancia configurada de Axios para toda la aplicación (RT-F03 / RT-F08)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Limpiar la sesión guardada en el navegador
export function clearStoredSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

// Interceptor de request: adjunta Authorization: Bearer <token> si existe sesión
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor de response: ante un 401 limpia la sesión y redirige a /login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    if (status === 401 && !isPublicAuthRequest) {
      clearStoredSession();
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));

      if (window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  }
);

// Obtener un mensaje legible a partir del formato { error: { code, message, details } }
export function getApiErrorMessage(error, fallback = 'Ocurrió un error inesperado') {
  if (error?.response?.data?.error?.message) {
    return error.response.data.error.message;
  }
  if (error?.request && !error?.response) {
    return 'No se pudo conectar con el servidor. Inténtalo nuevamente.';
  }
  return error?.message || fallback;
}

// Obtener los errores de validación por campo devueltos por la API
export function getApiErrorDetails(error) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};

  return details.reduce((acc, detail) => {
    const field = detail.field || detail.campo;
    const message = detail.message || detail.mensaje;
    if (field && message && !acc[field]) {
      acc[field] = message;
    }
    return acc;
  }, {});
}

// ---------- Servicios de autenticación (docs/contrato-api.md §3.2 y §3.3) ----------

// POST /auth/login -> { token, usuario }
export async function loginRequest({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
}

// POST /auth/register -> { id, nombre, email, rol, creadoEn }
export async function registerRequest({ nombre, email, password, rol }) {
  const { data } = await api.post('/auth/register', {
    nombre,
    email,
    password,
    rol,
  });
  return data;
}

// GET /users/me -> datos del perfil autenticado
export async function getPerfilRequest() {
  const { data } = await api.get('/users/me');
  return data;
}

// PUT /users/me -> actualizar nombre y/o email del perfil autenticado
export async function actualizarPerfilRequest({ nombre, email }) {
  const { data } = await api.put('/users/me', { nombre, email });
  return data;
}

// ---------- Servicios de cursos e inscripciones (docs/contrato-api.md §3.4 - §3.7) ----------

// GET /cursos?q=&categoria=&page=&limit= -> { datos, paginacion }
export async function getCursosRequest({ q, categoria, page = 1, limit = 9 } = {}) {
  const params = { page, limit };
  if (q) params.q = q;
  if (categoria) params.categoria = categoria;

  const { data } = await api.get('/cursos', { params });
  return data;
}

// GET /cursos/:id -> detalle del curso publicado y su temario ordenado sin contenido
export async function getCursoDetalleRequest(id) {
  const { data } = await api.get(`/cursos/${id}`);
  return data;
}

// ---------- Servicios del instructor: cursos (MA-19, MA-22, MA-23, MA-31) ----------

// GET /instructor/cursos/:id
// Consultar curso propio con todas sus lecciones
export async function getCursoInstructorDetalleRequest(id) {

  const { data } = await api.get(`/instructor/cursos/${id}`);

  return data;

}

// GET /instructor/cursos?page=&limit=&estado= -> { datos, paginacion }
export async function getInstructorCursosRequest({ page = 1, limit = 10, estado } = {}) {
  const params = { page, limit };
  if (estado) params.estado = estado;

  const { data } = await api.get('/instructor/cursos', { params });
  return data;
}

// POST /cursos -> crear curso en borrador
export async function crearCursoRequest({ titulo, descripcion, categoria, nivel }) {
  const { data } = await api.post('/cursos', {
    titulo,
    descripcion,
    categoria,
    nivel,
  });
  return data;
}

// PUT /cursos/:id -> editar curso propio
export async function editarCursoRequest(id, datos) {
  const { data } = await api.put(`/cursos/${id}`, datos);
  return data;
}

// PATCH /cursos/:id/estado -> publicar o archivar curso propio
export async function cambiarEstadoCursoRequest(id, estado) {
  const { data } = await api.patch(`/cursos/${id}/estado`, { estado });
  return data;
}

// DELETE /cursos/:id -> eliminar curso sin estudiantes inscritos
export async function eliminarCursoRequest(id) {
  const { data } = await api.delete(`/cursos/${id}`);
  return data;
}

// GET /instructor/cursos/:id/resumen -> métricas del curso para el instructor
export async function getResumenCursoRequest(id) {
  const { data } = await api.get(`/instructor/cursos/${id}/resumen`);
  return data;
}

// ---------- Servicios del instructor: lecciones (MA-24, MA-25, MA-32) ----------

// POST /cursos/:id/lecciones -> crear lección de contenido
export async function crearLeccionRequest(cursoId, { titulo, contenido, videoUrl }) {
  const payload = { titulo, contenido };
  if (videoUrl !== undefined) payload.videoUrl = videoUrl;

  const { data } = await api.post(`/cursos/${cursoId}/lecciones`, payload);
  return data;
}

// PUT /lecciones/:id -> editar lección de contenido
export async function editarLeccionRequest(leccionId, datos) {
  const { data } = await api.put(`/lecciones/${leccionId}`, datos);
  return data;
}

// DELETE /lecciones/:id -> eliminar lección de contenido
export async function eliminarLeccionRequest(leccionId) {
  const { data } = await api.delete(`/lecciones/${leccionId}`);
  return data;
}

// PATCH /cursos/:id/lecciones/orden -> reordenar lecciones
export async function reordenarLeccionesRequest(cursoId, lecciones) {
  const { data } = await api.patch(`/cursos/${cursoId}/lecciones/orden`, {
    lecciones,
  });

  return data;
}

// ---------- Servicios del instructor: cuestionarios y preguntas (MA-26, MA-32) ----------

// POST /cursos/:id/cuestionarios -> crear lección de tipo cuestionario
export async function crearCuestionarioRequest(cursoId, { titulo, notaMinima }) {
  const { data } = await api.post(`/cursos/${cursoId}/cuestionarios`, {
    titulo,
    notaMinima,
  });
  return data;
}

// GET /cuestionarios/:id/preguntas -> listar preguntas de un cuestionario
export async function getPreguntasCuestionarioRequest(cuestionarioId) {
  const { data } = await api.get(`/cuestionarios/${cuestionarioId}/preguntas`);
  return data;
}

// POST /cuestionarios/:id/preguntas -> crear pregunta en un cuestionario
export async function crearPreguntaRequest(
  cuestionarioId,
  { enunciado, opciones, indiceCorrecto }
) {
  const { data } = await api.post(`/cuestionarios/${cuestionarioId}/preguntas`, {
    enunciado,
    opciones,
    indiceCorrecto,
  });
  return data;
}

// PUT /preguntas/:id -> editar una pregunta existente
export async function editarPreguntaRequest(preguntaId, datos) {
  const { data } = await api.put(`/preguntas/${preguntaId}`, datos);
  return data;
}

// DELETE /preguntas/:id -> eliminar una pregunta
export async function eliminarPreguntaRequest(preguntaId) {
  const { data } = await api.delete(`/preguntas/${preguntaId}`);
  return data;
}

// ---------- Servicios de inscripciones y aprendizaje del estudiante (MA-27, MA-28, MA-34 - MA-36, MA-38, MA-39) ----------

// POST /cursos/:id/inscripcion -> inscripción del estudiante en un curso publicado
export async function inscribirCursoRequest(id) {
  const { data } = await api.post(`/cursos/${id}/inscripcion`);
  return data;
}

// GET /inscripciones/mias -> inscripciones del estudiante autenticado con avance
export async function getMisInscripcionesRequest() {
  const { data } = await api.get('/inscripciones/mias');
  return data;
}

// GET /cursos/:id/progreso -> progreso individual del estudiante y estado de cada lección
export async function getProgresoCursoRequest(cursoId) {
  const { data } = await api.get(`/cursos/${cursoId}/progreso`);
  return data;
}

// GET /lecciones/:id -> contenido de una lección desbloqueada o preguntas públicas de un cuestionario
export async function getLeccionRequest(leccionId) {
  const { data } = await api.get(`/lecciones/${leccionId}`);
  return data;
}

// POST /lecciones/:id/completar -> marcar lección de contenido como completada
export async function completarLeccionRequest(leccionId) {
  const { data } = await api.post(`/lecciones/${leccionId}/completar`);
  return data;
}

// POST /lecciones/:id/intentos -> enviar respuestas de un cuestionario y recibir calificación
export async function rendirCuestionarioRequest(leccionId, respuestas) {
  const { data } = await api.post(`/lecciones/${leccionId}/intentos`, {
    respuestas,
  });
  return data;
}

export default api;
