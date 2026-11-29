import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Layers,
  ListOrdered,
  Loader2,
  LogIn,
  PlayCircle,
  RotateCcw,
  User,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import {
  getApiErrorMessage,
  getCursoDetalleRequest,
  getMisInscripcionesRequest,
  inscribirCursoRequest,
} from '../services/api';

export function DetalleCursoPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const isEstudiante = isAuthenticated && user?.rol === 'estudiante';
  const isInstructor = isAuthenticated && user?.rol === 'instructor';

  const [inscribiendo, setInscribiendo] = useState(false);
  const [errorInscripcion, setErrorInscripcion] = useState('');
  const [recienInscrito, setRecienInscrito] = useState(false);

  const {
    data: curso,
    loading,
    error,
    refetch,
  } = useFetch(() => getCursoDetalleRequest(id), [id]);

  // Detectar si el estudiante autenticado ya está inscrito en este curso
  const { data: misInscripciones, loading: loadingInscripciones } = useFetch(
    () => getMisInscripcionesRequest(),
    [id, isEstudiante],
    { enabled: isEstudiante }
  );

  const lecciones = Array.isArray(curso?.lecciones)
    ? [...curso.lecciones].sort((a, b) => a.orden - b.orden)
    : [];
  const primeraLeccion = lecciones[0] || null;
  const rutaContinuar = primeraLeccion
    ? `/cursos/${id}/leccion/${primeraLeccion.id}`
    : '/mis-cursos';

  const yaInscrito =
    recienInscrito ||
    (Array.isArray(misInscripciones) &&
      misInscripciones.some((item) => Number(item.curso?.id) === Number(id)));

  const handleInscribirse = async () => {
    setErrorInscripcion('');
    setInscribiendo(true);

    try {
      await inscribirCursoRequest(id);
      setRecienInscrito(true);
      navigate(rutaContinuar);
    } catch (err) {
      const status = err?.response?.status;
      setErrorInscripcion(
        getApiErrorMessage(err, 'No se pudo completar la inscripción')
      );
      if (status === 409) {
        setRecienInscrito(true);
      }
    } finally {
      setInscribiendo(false);
    }
  };

  return (
    <section className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Volver al catálogo</span>
      </Link>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Cargando detalle del curso...</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-dashed border-red-200 bg-white p-8 text-center shadow-2xs sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-slate-900">
            No se pudo cargar el curso
          </h1>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{error}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={refetch}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reintentar
            </button>
            <Link
              to="/"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
            >
              Ir al catálogo
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && curso && (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {curso.categoria && (
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                      {curso.categoria}
                    </span>
                  )}
                  {curso.nivel && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
                      {curso.nivel}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {curso.titulo}
                </h1>

                <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  {curso.descripcion}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-4 w-4 text-slate-400" />
                    <span>
                      Instructor:{' '}
                      <strong className="font-semibold text-slate-800">
                        {curso.instructor?.nombre || 'Sin asignar'}
                      </strong>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-indigo-500" />
                    <span>
                      {lecciones.length}{' '}
                      {lecciones.length === 1 ? 'lección' : 'lecciones'}
                    </span>
                  </span>
                </div>
              </div>

              {/* Botón de acción inteligente */}
              <div className="w-full shrink-0 space-y-3 lg:w-64">
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Inicia sesión para inscribirte</span>
                  </Link>
                )}

                {isEstudiante && loadingInscripciones && (
                  <div className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verificando inscripción...</span>
                  </div>
                )}

                {isEstudiante && !loadingInscripciones && yaInscrito && (
                  <div className="space-y-2">
                    <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Ya estás inscrito en este curso</span>
                    </div>
                    <Link
                      to={rutaContinuar}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>Ir al curso / Continuar</span>
                    </Link>
                  </div>
                )}

                {isEstudiante && !loadingInscripciones && !yaInscrito && (
                  <button
                    type="button"
                    onClick={handleInscribirse}
                    disabled={inscribiendo}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {inscribiendo ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <BookOpenCheck className="h-4 w-4" />
                    )}
                    <span>{inscribiendo ? 'Inscribiendo...' : 'Inscribirme'}</span>
                  </button>
                )}

                {isInstructor && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-600">
                    Las inscripciones están disponibles únicamente para cuentas de
                    estudiante.
                  </div>
                )}

                {errorInscripcion && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorInscripcion}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Temario ordenado sin exponer contenido oculto */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
            <div className="flex items-center gap-2 text-slate-900">
              <ListOrdered className="h-5 w-5 text-indigo-600" />
              <h2 className="text-lg font-semibold">Temario del curso</h2>
            </div>

            {lecciones.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                Este curso aún no tiene lecciones registradas.
              </p>
            ) : (
              <ol className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
                {lecciones.map((leccion) => {
                  const esCuestionario = leccion.tipo === 'cuestionario';
                  return (
                    <li
                      key={leccion.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
                          {leccion.orden}
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          {esCuestionario ? (
                            <ClipboardCheck className="h-4 w-4" />
                          ) : (
                            <FileText className="h-4 w-4" />
                          )}
                        </span>
                        <span className="truncate text-sm font-medium text-slate-800">
                          {leccion.titulo}
                        </span>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          esCuestionario
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {esCuestionario ? 'Cuestionario' : 'Contenido'}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default DetalleCursoPage;
