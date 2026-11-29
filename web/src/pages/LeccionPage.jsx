import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ExternalLink,
  FileText,
  ListOrdered,
  Loader2,
  Lock,
  PlayCircle,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  completarLeccionRequest,
  getApiErrorMessage,
  getLeccionRequest,
  getProgresoCursoRequest,
  rendirCuestionarioRequest,
} from '../services/api';

const MAX_INTENTOS = 3;

// Convertir enlaces de YouTube a URL embebible
function obtenerYouTubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    let videoId = null;

    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0];
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2];
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2];
      }
    }

    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  } catch {
    return null;
  }
}

// Calcular si una lección está bloqueada según RN-01 (misma regla que aprendizaje.service.js)
function calcularBloqueoLecciones(lecciones = []) {
  const ordenadas = [...lecciones].sort(
    (a, b) => a.orden - b.orden || a.id - b.id
  );

  return ordenadas.map((leccion, index) => {
    if (index === 0) {
      return { ...leccion, bloqueada: false };
    }

    const anterior = ordenadas[index - 1];
    let bloqueada = !anterior.completada;

    if (!bloqueada && anterior.tipo === 'cuestionario') {
      const notaMinima = anterior.notaMinima ?? 0;
      if (anterior.mejorNota === null || anterior.mejorNota < notaMinima) {
        bloqueada = true;
      }
    }

    return { ...leccion, bloqueada };
  });
}

export function LeccionPage() {
  const { id, leccionId } = useParams();
  const navigate = useNavigate();

  const leccionIdNum = Number(leccionId);

  // Estado del progreso del curso y de la lección actual
  const [progresoCurso, setProgresoCurso] = useState(null);
  const [leccion, setLeccion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorAcceso, setErrorAcceso] = useState({ status: null, mensaje: '' });
  const [temarioAbiertoMovil, setTemarioAbiertoMovil] = useState(false);

  // Estado para lección de contenido (MA-38)
  const [completando, setCompletando] = useState(false);
  const [feedbackContenido, setFeedbackContenido] = useState({
    tipo: '',
    mensaje: '',
  });

  // Estado para cuestionario (MA-39)
  const [respuestas, setRespuestas] = useState({});
  const [enviandoIntento, setEnviandoIntento] = useState(false);
  const [errorQuiz, setErrorQuiz] = useState('');
  const [resultadoIntento, setResultadoIntento] = useState(null);

  // Cargar progreso del curso y contenido de la lección en paralelo
  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setErrorAcceso({ status: null, mensaje: '' });
    setFeedbackContenido({ tipo: '', mensaje: '' });
    setErrorQuiz('');
    setRespuestas({});
    setResultadoIntento(null);

    try {
      const [progresoRes, leccionRes] = await Promise.allSettled([
        getProgresoCursoRequest(id),
        getLeccionRequest(leccionId),
      ]);

      if (progresoRes.status === 'fulfilled') {
        setProgresoCurso(progresoRes.value);
      } else {
        setProgresoCurso(null);
      }

      if (leccionRes.status === 'fulfilled') {
        setLeccion(leccionRes.value);
      } else {
        setLeccion(null);
        const err = leccionRes.reason;
        setErrorAcceso({
          status: err?.response?.status || null,
          mensaje: getApiErrorMessage(err, 'No se pudo cargar la lección'),
        });
      }
    } finally {
      setCargando(false);
    }
  }, [id, leccionId]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Temario con estado de bloqueo calculado
  const leccionesConEstado = useMemo(
    () => calcularBloqueoLecciones(progresoCurso?.lecciones || []),
    [progresoCurso]
  );

  const indiceActual = leccionesConEstado.findIndex(
    (item) => Number(item.id) === leccionIdNum
  );
  const metaLeccionActual =
    indiceActual >= 0 ? leccionesConEstado[indiceActual] : null;
  const leccionAnterior =
    indiceActual > 0 ? leccionesConEstado[indiceActual - 1] : null;
  const leccionSiguiente =
    indiceActual >= 0 && indiceActual < leccionesConEstado.length - 1
      ? leccionesConEstado[indiceActual + 1]
      : null;

  // Primera lección desbloqueada sin completar (útil para volver cuando hay 403)
  const leccionDesbloqueadaSugerida = useMemo(() => {
    return (
      leccionesConEstado.find((item) => !item.bloqueada && !item.completada) ||
      leccionesConEstado.find((item) => !item.bloqueada) ||
      null
    );
  }, [leccionesConEstado]);

  const refrescarProgreso = async () => {
    try {
      const actualizado = await getProgresoCursoRequest(id);
      setProgresoCurso(actualizado);
    } catch {
      // Mantener el estado previo si falla el refresco silencioso
    }
  };

  // ---------- MA-38: Marcar lección de contenido como completada ----------
  const handleCompletarLeccion = async () => {
    setCompletando(true);
    setFeedbackContenido({ tipo: '', mensaje: '' });

    try {
      const res = await completarLeccionRequest(leccionId);
      await refrescarProgreso();
      setFeedbackContenido({
        tipo: 'exito',
        mensaje: res?.cursoCompletado
          ? '¡Lección completada! Has finalizado todas las lecciones del curso.'
          : 'Lección marcada como completada. Ya puedes avanzar a la siguiente.',
      });
    } catch (err) {
      setFeedbackContenido({
        tipo: 'error',
        mensaje: getApiErrorMessage(err, 'No se pudo completar la lección'),
      });
    } finally {
      setCompletando(false);
    }
  };

  // ---------- MA-39: Seleccionar opciones y enviar intento de cuestionario ----------
  const handleSeleccionarOpcion = (preguntaId, indiceOpcion) => {
    setRespuestas((prev) => ({ ...prev, [preguntaId]: indiceOpcion }));
    setErrorQuiz('');
  };

  const handleEnviarCuestionario = async (event) => {
    event.preventDefault();
    if (!leccion?.preguntas?.length) return;

    setErrorQuiz('');

    const faltantes = leccion.preguntas.filter(
      (pregunta) => respuestas[pregunta.id] === undefined
    );
    if (faltantes.length > 0) {
      setErrorQuiz(
        'Debes seleccionar una opción en todas las preguntas antes de enviar.'
      );
      return;
    }

    const payload = leccion.preguntas.map((pregunta) => ({
      preguntaId: pregunta.id,
      indiceOpcion: Number(respuestas[pregunta.id]),
    }));

    setEnviandoIntento(true);
    try {
      const resultado = await rendirCuestionarioRequest(leccionId, payload);
      setResultadoIntento(resultado);
      await refrescarProgreso();
    } catch (err) {
      setErrorQuiz(
        getApiErrorMessage(err, 'No se pudieron enviar las respuestas')
      );
    } finally {
      setEnviandoIntento(false);
    }
  };

  const handleReintentarQuiz = () => {
    setResultadoIntento(null);
    setRespuestas({});
    setErrorQuiz('');
  };

  // Valores de progreso general del curso
  const totalLecciones = progresoCurso?.progreso?.totalLecciones ?? 0;
  const leccionesCompletadas =
    progresoCurso?.progreso?.leccionesCompletadas ?? 0;
  const porcentajeAvance = progresoCurso?.progreso?.porcentajeAvance ?? 0;
  const cursoCompletado =
    progresoCurso?.inscripcion?.completado || porcentajeAvance === 100;

  // Datos de intentos para cuestionario
  const intentosPrevios =
    resultadoIntento?.intentos ?? metaLeccionActual?.intentos ?? 0;
  const intentosRestantes =
    resultadoIntento?.intentosRestantes ??
    Math.max(0, MAX_INTENTOS - intentosPrevios);
  const mejorNotaActual =
    resultadoIntento?.mejorNota ?? metaLeccionActual?.mejorNota ?? null;
  const quizCompletado = Boolean(
    resultadoIntento?.completada || metaLeccionActual?.completada
  );
  const intentoEnCurso = Math.min(MAX_INTENTOS, intentosPrevios + 1);
  const notaMinimaQuiz =
    leccion?.notaMinima ?? metaLeccionActual?.notaMinima ?? 0;

  const embedUrl = obtenerYouTubeEmbedUrl(leccion?.videoUrl);

  return (
    <section className="space-y-6">
      {/* Navegación superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/mis-cursos"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a mis cursos</span>
        </Link>

        {progresoCurso && (
          <button
            type="button"
            onClick={() => setTemarioAbiertoMovil((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            <ListOrdered className="h-4 w-4 text-indigo-600" />
            <span>
              Temario ({leccionesCompletadas}/{totalLecciones})
            </span>
            {temarioAbiertoMovil ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Carga inicial */}
      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Cargando lección...</span>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* Barra lateral con progreso y temario */}
          {progresoCurso && (
            <aside
              className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:sticky lg:top-20 lg:col-span-4 lg:block ${temarioAbiertoMovil ? 'block' : 'hidden'
                }`}
            >
              <div className="space-y-3 border-b border-slate-100 pb-4">
                <h2 className="text-base font-bold text-slate-900">
                  {progresoCurso.curso?.titulo || `Curso #${id}`}
                </h2>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>
                      {leccionesCompletadas} de {totalLecciones}{' '}
                      {totalLecciones === 1 ? 'lección' : 'lecciones'} ·{' '}
                      {porcentajeAvance}%
                    </span>
                    {cursoCompletado && (
                      <span className="font-semibold text-emerald-700">
                        Completado
                      </span>
                    )}
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={porcentajeAvance}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                  >
                    <div
                      className={`h-full rounded-full transition-all ${cursoCompletado ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                      style={{ width: `${porcentajeAvance}%` }}
                    />
                  </div>
                </div>
              </div>

              <ol className="mt-4 space-y-1.5">
                {leccionesConEstado.map((item) => {
                  const esActual = Number(item.id) === leccionIdNum;
                  const estaCompletada = Boolean(item.completada);
                  const estaBloqueada = Boolean(item.bloqueada);

                  const contenidoItem = (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${estaCompletada
                              ? 'bg-emerald-100 text-emerald-700'
                              : esActual
                                ? 'bg-indigo-600 text-white'
                                : estaBloqueada
                                  ? 'bg-slate-100 text-slate-400'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                        >
                          {estaCompletada ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : estaBloqueada ? (
                            <Lock className="h-3 w-3" />
                          ) : (
                            item.orden
                          )}
                        </span>

                        <span
                          className={`truncate text-sm ${esActual
                              ? 'font-semibold text-indigo-800'
                              : estaBloqueada
                                ? 'text-slate-400'
                                : 'font-medium text-slate-700'
                            }`}
                        >
                          {item.orden}. {item.titulo}
                        </span>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${estaCompletada
                            ? 'bg-emerald-50 text-emerald-700'
                            : esActual
                              ? 'bg-indigo-100 text-indigo-700'
                              : estaBloqueada
                                ? 'bg-slate-100 text-slate-500'
                                : 'bg-sky-50 text-sky-700'
                          }`}
                      >
                        {estaCompletada
                          ? 'Hecha'
                          : esActual
                            ? 'Actual'
                            : estaBloqueada
                              ? 'Bloqueada'
                              : 'Disponible'}
                      </span>
                    </div>
                  );

                  if (estaBloqueada) {
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          className="w-full cursor-not-allowed rounded-xl border border-transparent bg-slate-50/70 px-3 py-2.5 text-left opacity-75"
                        >
                          {contenidoItem}
                        </button>
                      </li>
                    );
                  }

                  return (
                    <li key={item.id}>
                      <Link
                        to={`/cursos/${id}/leccion/${item.id}`}
                        onClick={() => setTemarioAbiertoMovil(false)}
                        className={`block rounded-xl border px-3 py-2.5 transition-colors ${esActual
                            ? 'border-indigo-200 bg-indigo-50/70'
                            : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                          }`}
                      >
                        {contenidoItem}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </aside>
          )}

          {/* Panel principal de la lección o aviso 403/error */}
          <div
            className={
              progresoCurso
                ? 'min-w-0 space-y-6 lg:col-span-8'
                : 'min-w-0 space-y-6 lg:col-span-12'
            }
          >
            {/* Error 403 (lección bloqueada o no inscrito) u otro error */}
            {errorAcceso.mensaje && (
              <div className="rounded-2xl border border-dashed border-amber-300 bg-white p-8 text-center shadow-2xs sm:p-12">
                <div
                  className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${errorAcceso.status === 403
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-red-50 text-red-600'
                    }`}
                >
                  {errorAcceso.status === 403 ? (
                    <Lock className="h-6 w-6" />
                  ) : (
                    <AlertCircle className="h-6 w-6" />
                  )}
                </div>

                <h1 className="mt-4 text-xl font-bold text-slate-900">
                  {errorAcceso.status === 403
                    ? 'Lección bloqueada'
                    : 'No se pudo cargar la lección'}
                </h1>

                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                  {errorAcceso.mensaje}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {errorAcceso.status !== 403 && (
                    <button
                      type="button"
                      onClick={cargarDatos}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Reintentar</span>
                    </button>
                  )}

                  {leccionDesbloqueadaSugerida &&
                    Number(leccionDesbloqueadaSugerida.id) !== leccionIdNum && (
                      <Link
                        to={`/cursos/${id}/leccion/${leccionDesbloqueadaSugerida.id}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                      >
                        <PlayCircle className="h-4 w-4" />
                        <span>
                          Ir a: {leccionDesbloqueadaSugerida.orden}.{' '}
                          {leccionDesbloqueadaSugerida.titulo}
                        </span>
                      </Link>
                    )}

                  <Link
                    to={`/cursos/${id}`}
                    className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Ver detalle del curso
                  </Link>

                  <Link
                    to="/mis-cursos"
                    className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Mis cursos
                  </Link>
                </div>
              </div>
            )}

            {/* ---------- VISTA 1: LECCIÓN DE CONTENIDO (MA-38) ---------- */}
            {!errorAcceso.mensaje && leccion?.tipo === 'contenido' && (
              <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
                      <FileText className="h-3.5 w-3.5" />
                      Lección {leccion.orden} · Contenido
                    </span>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      {leccion.orden}. {leccion.titulo}
                    </h1>
                  </div>

                  {metaLeccionActual?.completada && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Completada
                    </span>
                  )}
                </div>

                {/* Video embebido (YouTube) o enlace externo */}
                {leccion.videoUrl &&
                  (embedUrl ? (
                    <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                      <iframe
                        src={embedUrl}
                        title={leccion.titulo}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="h-full w-full"
                      />
                    </div>
                  ) : (
                    <a
                      href={leccion.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
                    >
                      <span className="inline-flex items-center gap-2">
                        <PlayCircle className="h-5 w-5 shrink-0" />
                        <span>Abrir video de la lección en una nueva pestaña</span>
                      </span>
                      <ExternalLink className="h-4 w-4 shrink-0" />
                    </a>
                  ))}

                {/* Contenido de texto */}
                <div className="break-words whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
                  {leccion.contenido}
                </div>

                {/* Feedback al completar */}
                {feedbackContenido.mensaje && (
                  <div
                    role={feedbackContenido.tipo === 'error' ? 'alert' : 'status'}
                    className={`flex items-start gap-2 rounded-xl border p-3.5 text-sm ${feedbackContenido.tipo === 'error'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      }`}
                  >
                    {feedbackContenido.tipo === 'error' ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{feedbackContenido.mensaje}</span>
                  </div>
                )}

                {/* Controles inferiores: Anterior / Completar / Siguiente */}
                <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    {leccionAnterior && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/cursos/${id}/leccion/${leccionAnterior.id}`)
                        }
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:w-auto"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Anterior</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    {!metaLeccionActual?.completada && (
                      <button
                        type="button"
                        disabled={completando}
                        onClick={handleCompletarLeccion}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {completando ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        <span>
                          {completando
                            ? 'Guardando...'
                            : 'Marcar como completada'}
                        </span>
                      </button>
                    )}

                    {metaLeccionActual?.completada && leccionSiguiente && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/cursos/${id}/leccion/${leccionSiguiente.id}`)
                        }
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                      >
                        <span>Siguiente lección</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}

                    {metaLeccionActual?.completada && !leccionSiguiente && (
                      <Link
                        to="/mis-cursos"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700"
                      >
                        <Award className="h-4 w-4" />
                        <span>Finalizar y ver mis cursos</span>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            )}

            {/* ---------- VISTA 2: CUESTIONARIO (MA-39) ---------- */}
            {!errorAcceso.mensaje && leccion?.tipo === 'cuestionario' && (
              <div className="space-y-6">
                {/* Cabecera del cuestionario */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Lección {leccion.orden} · Cuestionario
                      </span>
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {leccion.titulo}
                      </h1>
                      <p className="text-sm text-slate-600">
                        {intentosRestantes > 0
                          ? `Intento ${intentoEnCurso} de ${MAX_INTENTOS}`
                          : `Intentos utilizados: ${intentosPrevios} de ${MAX_INTENTOS}`}{' '}
                        · {leccion.preguntas?.length || 0}{' '}
                        {(leccion.preguntas?.length || 0) === 1
                          ? 'pregunta'
                          : 'preguntas'}{' '}
                        · Nota mínima: <strong>{notaMinimaQuiz}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {mejorNotaActual !== null && (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          Mejor nota previa: {mejorNotaActual}/100
                        </span>
                      )}
                      {quizCompletado && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Aprobado
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Preguntas + Tarjeta de Resultado */}
                <div className="grid items-start gap-6 xl:grid-cols-12">
                  {/* Formulario de preguntas */}
                  <form
                    onSubmit={handleEnviarCuestionario}
                    className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs xl:col-span-7"
                  >
                    {!leccion.preguntas || leccion.preguntas.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                        Este cuestionario todavía no tiene preguntas configuradas.
                      </p>
                    ) : (
                      <>
                        {leccion.preguntas.map((pregunta, idx) => (
                          <fieldset
                            key={pregunta.id}
                            disabled={
                              enviandoIntento ||
                              Boolean(resultadoIntento) ||
                              intentosRestantes <= 0
                            }
                            className="space-y-2.5 rounded-xl border border-slate-200 p-4 disabled:opacity-75"
                          >
                            <legend className="px-1 text-sm font-semibold text-slate-900">
                              {idx + 1}. {pregunta.enunciado}
                            </legend>

                            <div className="space-y-2">
                              {(pregunta.opciones || []).map(
                                (opcion, opIdx) => {
                                  const seleccionada =
                                    respuestas[pregunta.id] === opIdx;
                                  return (
                                    <label
                                      key={opIdx}
                                      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${seleccionada
                                          ? 'border-indigo-500 bg-indigo-50/70 font-medium text-indigo-900'
                                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                      <input
                                        type="radio"
                                        name={`pregunta-${pregunta.id}`}
                                        value={opIdx}
                                        checked={seleccionada}
                                        onChange={() =>
                                          handleSeleccionarOpcion(
                                            pregunta.id,
                                            opIdx
                                          )
                                        }
                                        className="h-4 w-4 accent-indigo-600"
                                      />
                                      <span>{opcion}</span>
                                    </label>
                                  );
                                }
                              )}
                            </div>
                          </fieldset>
                        ))}

                        {errorQuiz && (
                          <div
                            role="alert"
                            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                          >
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{errorQuiz}</span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          {leccionAnterior ? (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/cursos/${id}/leccion/${leccionAnterior.id}`
                                )
                              }
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <ArrowLeft className="h-4 w-4" />
                              <span>Anterior</span>
                            </button>
                          ) : (
                            <span />
                          )}

                          {!resultadoIntento && intentosRestantes > 0 && (
                            <button
                              type="submit"
                              disabled={enviandoIntento}
                              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                              {enviandoIntento ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Send className="h-4 w-4" />
                              )}
                              <span>
                                {enviandoIntento
                                  ? 'Calificando...'
                                  : 'Enviar respuestas'}
                              </span>
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </form>

                  {/* Tarjeta de Resultado */}
                  <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs xl:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Resultado
                    </h2>

                    {resultadoIntento ? (
                      <div className="mt-4 space-y-4 text-center">
                        <p className="text-4xl font-extrabold tracking-tight text-slate-900">
                          {resultadoIntento.nota}{' '}
                          <span className="text-lg font-semibold text-slate-400">
                            / 100
                          </span>
                        </p>

                        <div>
                          {resultadoIntento.aprobado ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-sm font-semibold text-emerald-800">
                              <CheckCircle2 className="h-4 w-4" />
                              Aprobado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3.5 py-1 text-sm font-semibold text-red-700">
                              <XCircle className="h-4 w-4" />
                              Reprobado
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                          <p>
                            Mejor nota histórica:{' '}
                            <strong className="text-slate-900">
                              {resultadoIntento.mejorNota} / 100
                            </strong>
                          </p>
                          <p>
                            {resultadoIntento.intentosRestantes === 0
                              ? 'Ya no te quedan intentos disponibles'
                              : resultadoIntento.intentosRestantes === 1
                                ? 'Te queda 1 intento'
                                : `Te quedan ${resultadoIntento.intentosRestantes} intentos`}
                          </p>
                        </div>

                        <div className="flex flex-col gap-2 pt-2">
                          {!resultadoIntento.aprobado &&
                            resultadoIntento.intentosRestantes > 0 && (
                              <button
                                type="button"
                                onClick={handleReintentarQuiz}
                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
                              >
                                <RotateCcw className="h-4 w-4" />
                                <span>Reintentar cuestionario</span>
                              </button>
                            )}

                          {quizCompletado && leccionSiguiente && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/cursos/${id}/leccion/${leccionSiguiente.id}`
                                )
                              }
                              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                            >
                              <span>Siguiente lección</span>
                              <ArrowRight className="h-4 w-4" />
                            </button>
                          )}

                          {quizCompletado && !leccionSiguiente && (
                            <Link
                              to="/mis-cursos"
                              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700"
                            >
                              <Award className="h-4 w-4" />
                              <span>Finalizar y ver mis cursos</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {mejorNotaActual !== null ? (
                          <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-center">
                            <p className="text-xs font-medium text-slate-500">
                              Mejor nota registrada
                            </p>
                            <p className="text-3xl font-bold text-slate-900">
                              {mejorNotaActual} / 100
                            </p>
                            <p className="text-xs text-slate-600">
                              Intentos realizados: {intentosPrevios} de{' '}
                              {MAX_INTENTOS} ({intentosRestantes} restantes)
                            </p>
                          </div>
                        ) : (
                          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600">
                            Selecciona tus respuestas y envíalas para conocer tu
                            calificación al instante.
                          </p>
                        )}

                        {quizCompletado && leccionSiguiente && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/cursos/${id}/leccion/${leccionSiguiente.id}`
                              )
                            }
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                          >
                            <span>Siguiente lección</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </aside>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default LeccionPage;
